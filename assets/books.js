// Use the same posting rules in the isolated demo and the private server.
(function buildBooks(starting){
'use strict';
const kinds = ['opening','buy','sale','refund','loss','expense','fund','withdraw'];
const check = (ok, message) => {if(!ok) throw Object.assign(new Error(message), {status:422})};
const clean = (v,limit=120) => String(v??'').trim().slice(0,limit);
function integer(v,max=1e12,min=1){
  check(Number.isSafeInteger(v)&&v>=min&&v<=max,'Проверьте сумму и количество');
  return v;
}
const fields=['id','name','sku','brand','category','gender','sizes','stock','price','compare','featured','description','color','material','video','image','images','badge'];
function publicProduct(p){return Object.fromEntries(fields.map(k=>[k,p[k]]))}
function snapshot(db,owner){
  const changes=db.changes.map(publicProduct);
  const out={changes,settings:db.settings,coupons:db.coupons};
  if(owner)Object.assign(out,{journal:db.journal,values:db.values});
  return out;
}
function fresh(){return {changes:[],journal:[],values:{},coupons:[{code:'WELCOME10',discount:10,active:true}],settings:{}}}
const catalog = new Map(starting.map(p=>[p.id,p]));
function update(db,b){
 if(b.op==='batch'){
  check(Array.isArray(b.rows)&&b.rows.length>0&&b.rows.length<=2000,'Ожидается от 1 до 2 000 строк');
  const staged=structuredClone(db);
  for(const row of b.rows){
   update(staged,{op:'post',kind:'opening',date:b.date,id:row.id,amount:row.amount,note:'Начальные остатки из CSV'});
  }
  Object.assign(db,staged);
  return;
 }
 const previous=db.changes.find(p=>p.id===b.id)||catalog.get(b.id);
 const put=p=>{db.changes=[p,...db.changes.filter(x=>x.id!==p.id)]};
 if(b.op==='product'){
  const p=publicProduct(b.product);
  check(/^[\w-]{1,80}$/.test(b.id)&&!Object.hasOwn(Object.prototype,b.id),'Некорректный код');
  p.id=b.id;
  for(const key of ['name','sku','brand','category','gender','description','color','material','badge'])p[key]=clean(p[key],key==='description'?2000:120);
  check(p.name&&p.category&&Array.isArray(p.sizes)&&p.sizes.length,'Заполните название, категорию и размеры');
  p.sizes=p.sizes.slice(0,30).map(s=>clean(s,25));
  p.stock=previous?.stock??integer(p.stock,1000000,0);
  p.price=integer(p.price,100000000,0);
  p.compare=integer(p.compare,100000000,0);
  p.featured=Boolean(p.featured);
  check(Array.isArray(p.images)&&p.images.length<=6&&[p.image,...p.images,p.video].every(src=>!src||typeof src==='string'&&/^(https:\/\/|docs\/|assets\/|data:image\/(jpeg|png|webp);base64,)/i.test(src)),'Проверьте адреса файлов');
  put(p);return;
 }
 if(b.op==='settings'){
  db.settings=Object.fromEntries(['season','heroTitle','heroSubtitle','heroVideo','announcement'].map(k=>[k,clean(b.settings[k],500)]));return;
 }
 if(b.op==='coupons'){
  check(Array.isArray(b.coupons),'Неверный список');
  db.coupons=b.coupons.map(c=>({code:clean(c.code,40),discount:integer(c.discount,90),active:!!c.active}));return;
 }
 check(b.op==='post'&&kinds.includes(b.kind),'Выберите операцию');
 const {kind,date}=b;
 const iso=new Date(date+'T00:00:00Z');
 check(/^\d{4}-\d\d-\d\d$/.test(date)&&Number.isFinite(+iso)&&iso.toISOString().slice(0,10)===date&&date<=new Date(Date.now()+14*3600000).toISOString().slice(0,10),'Проверьте дату');
 const entry={no:db.journal.length+1,kind,date,note:clean(b.note,260),created:new Date().toISOString(),lines:[]};
 const line=(debit,credit,sum)=>{if(sum)entry.lines.push({debit,credit,sum:integer(sum,1e14)})};
 if(['fund','withdraw','expense'].includes(kind)){
  const amount=integer(b.amount);
  check(entry.note,'Укажите основание операции');
  if(kind==='fund')line('cash','capital',amount);
  else line(kind==='expense'?'expenses':'capital','cash',amount);
  entry.amount=amount;
 }else{
  const p=previous;
  check(p,'Выберите товар');
  const last=db.journal.find(d=>d.id===p.id);
  check(!last||last.date<=date,'Дата раньше последнего движения этого товара');
  let qty=kind==='opening'?p.stock:integer(b.qty,1000000);
  check(qty>0,'Нулевой остаток. Оформите поступление');
  let value=db.values[p.id]??0,delta=0,amount=0,cost=0;
  if(kind==='opening'){
   check(db.values[p.id]==null,'Остаток уже оценён');
   amount=integer(b.amount,1e12,0)*qty;
   line('goods','capital',amount);value=amount;
  }else{
   check(!p.stock||db.values[p.id]!=null,'Сначала укажите себестоимость начального остатка');
   if(kind==='buy'){
    amount=integer(b.amount)*qty;
    delta=qty;value+=amount;line('goods','cash',amount);
   }else if(kind==='refund'){
    const sale=db.journal.find(d=>d.no===b.sale&&d.id===p.id&&d.kind==='sale');
    check(sale,'Выберите продажу');
    const returns=db.journal.filter(d=>d.sale===sale.no);
    const left=sale.qty-returns.reduce((a,v)=>a+v.qty,0);
    check(qty<=left,'Количество больше доступного к возврату');
    cost=Math.round((sale.cost-returns.reduce((a,v)=>a+v.cost,0))*qty/left);
    amount=sale.amount/sale.qty*qty;
    entry.sale=sale.no;
    line('sales','cash',amount);line('goods','cogs',cost);
    delta=qty;value+=cost;
   }else{
    check(qty<=p.stock,'Недостаточно товара на складе');
    delta=-qty;cost=Math.round(value*qty/p.stock);value-=cost;
    if(kind==='sale'){
      amount=integer(b.amount)*qty;line('cash','sales',amount);line('cogs','goods',cost);
    }else{
      check(entry.note,'Укажите причину списания');amount=cost;line('expenses','goods',cost);
    }
   }
  }
  integer(value,1e14,0);
  db.values[p.id]=value;
  put({...p,stock:integer(p.stock+delta,1000000,0)});
  Object.assign(entry,{id:p.id,name:p.name,sku:p.sku,qty,delta,cost,amount});
 }
 db.journal.unshift(entry);
}
if(typeof module!=='undefined')module.exports={fresh,update,snapshot};
else window.demoBooks={fresh,update,snapshot};
})(typeof module!=='undefined'?[...require('./base'),...require('./imported-catalog')]:[...baseProducts,...window.edelneraInventory]);
