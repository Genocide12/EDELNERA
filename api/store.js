const {createHmac,timingSafeEqual}=require('node:crypto');
const {fresh,update,snapshot}=require('../lib/books');
const path='accounting/v1.json';
const sign=(v,key)=>createHmac('sha256',key).update(v).digest('hex');
const same=(a,b)=>a.length===b.length&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
function authorized(req,key){
 const token=(req.headers.cookie||'').match(/(?:^|; *)__Host-edowner=(\d+)\.([a-f0-9]{64})(?:;|$)/);
 return token&&Number(token[1])>Date.now()&&same(token[2],sign(token[1],key));
}
function handler(storage){
 return async function(req,res){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  const fail=(status,error)=>res.status(status).json({error});
  const key=process.env.EDELNERA_OWNER_KEY;
  if(!key||key.length<32)return fail(503,'Вход пока не настроен');
  try{
   const write=req.method==='POST';
   const b=req.body||{};
   if(!write&&req.method!=='GET')return fail(405,'Метод не поддерживается');
   if(write&&(!req.headers['content-type']?.startsWith('application/json')||req.headers['x-edelnera']!=='1'||(req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)))return fail(403,'Недопустимый запрос');
   const cookie=(v,age)=>res.setHeader('Set-Cookie','__Host-edowner='+v+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+age);
   if(write&&b.op==='logout'){cookie('',0);return res.json({ok:true})}
   const login=write&&b.op==='login';
   if(login){
    if(!same(sign(String(b.key),key),sign(key,key)))return fail(401,'Неверный ключ доступа');
    const until=String(Date.now()+3600000);
    cookie(until+'.'+sign(until,key),3600);
   }
   const owner=write||req.query.owner==='1';
   if(owner&&!login&&!authorized(req,key))return fail(401,'Войдите в кабинет владельца');
   const current=await storage.get(path,{access:'private',useCache:false});
   const state=current?await new Response(current.stream).json():fresh();
   let revision=current?.blob.etag||'new';
   if(write&&!login){
    if(b.revision!==revision)return fail(409,'Данные изменились. Обновите страницу');
    update(state,b);
    const data=JSON.stringify(state);
    if(Buffer.byteLength(data)>4000000)return fail(413,'Превышен размер базы. Используйте ссылки для фото');
    const result=await storage.put(path,data,{access:'private',contentType:'application/json',addRandomSuffix:false,...(current?{ifMatch:revision}:{allowOverwrite:false})});
    revision=result.etag;
   }
   res.json({...snapshot(state,owner),...(owner?{revision}:{})});
  }catch(e){
   if(e.status===422)return fail(422,e.message);
   if(/Precondition|AlreadyExists/.test(e.name))return fail(409,'Конфликт изменений. Обновите страницу');
   console.error('Storage error',e.name);
   fail(503,'Хранилище временно недоступно. Проверьте журнал перед повтором.');
  }
 };
}
module.exports=handler(require('@vercel/blob'));
module.exports.handlerForTest=handler;
