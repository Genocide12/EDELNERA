(function edelneraApp(){
'use strict';
const STORAGE='edelnera:atelier-v3', PHOTO_MAX=8*1024*1024;
const money=n=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:2}).format(Number(n)||0)+' ₽';
const x=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const asURL=v=>{let u=String(v||'').trim();return /^(https:\/\/|docs\/|assets\/|data:image\/(png|jpeg|webp);base64,|blob:)/i.test(u)?u:'';};
const image=p=>asURL(p?.image)||asURL(p?.images?.[0])||'';
const inventory=Array.isArray(window.edelneraInventory)?window.edelneraInventory:[];
const seed=()=>({products:[...JSON.parse(JSON.stringify(baseProducts)),...inventory],cart:[],favorites:[],orders:[],coupons:[{code:'WELCOME10',discount:10,active:true}],settings:{season:'AUTUMN / WINTER 2026—27',heroTitle:'Искусство\nбыть собой.',heroSubtitle:'Современная элегантность, созданная вокруг вашей индивидуальности.',heroVideo:'',announcement:'THE EDELNERA EDITION',inventoryImported:true},theme:'atelier'});

function load(){
 const out=seed();
 try{
  const a=JSON.parse(localStorage.getItem(STORAGE));
  if(a){
   if(a.profile){delete a.profile;localStorage.setItem(STORAGE,JSON.stringify(a))}
   for(const k of ['cart','favorites','orders'])if(Array.isArray(a[k]))out[k]=a[k];
   if(['atelier','noir','malachite'].includes(a.theme))out.theme=a.theme;
  }
 }catch{}
 return out;
}
// Retire the demo shots in saved catalogues too, keeping user uploads.
function clearSamples(products){
 const sample=src=>/^docs\/atelier-(coat|bag|dress|suit)\.jpg$/.test(src);
 for(const p of products){
  if(sample(p.image))p.image='';
  if(Array.isArray(p.images))p.images=p.images.filter(src=>src&&!sample(src));
 }
}
clearSamples(inventory);
// Keep the workspace fixed for the full lifetime of this document.
const demo=new URLSearchParams(location.search).get('demo')==='1';
let db=demo?seed():load();
clearSamples(db.products);
const facets={};
const resetFacets=()=>Object.assign(facets,{brand:'',size:'',min:'',max:'',stock:false,sale:false});
resetFacets();
const view={route:'home',filter:'Все',sort:'featured',search:'',selectedSize:'M',adminTab:'dashboard',editId:null,uploadedImages:[],quickIndex:0,quickId:null,catalogPage:0,adminPage:0,appliedPromo:'',orderDone:null,adminSearch:'',videoPreview:null};
const el=id=>document.getElementById(id);
const product=id=>db.products.find(p=>p.id===id);
const categories=()=>['Все',...new Set(db.products.map(p=>p.category).filter(Boolean))];
const save=()=>{if(demo)return true;try{localStorage.setItem(STORAGE,JSON.stringify({cart:db.cart,favorites:db.favorites,orders:db.orders,theme:db.theme}));return true}catch(e){notice('Мало места в хранилище браузера. Экспортируйте данные.');return false}};
let toastTimer;
function notice(text){const t=el('toast');t.textContent=text;t.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('visible'),3400)}
const rand=()=>Math.random().toString(36).slice(2,9).toUpperCase();
const productsLive=()=>db.products.filter(p=>p.stock>0);
const priceTotal=()=>db.cart.reduce((n,line)=>n+(product(line.id)?.price||0)*line.qty,0);
const discounted=()=>{const p=db.coupons.find(c=>c.active&&c.code===view.appliedPromo);return p?Math.round(priceTotal()*(1-Number(p.discount)/100)):priceTotal()};
const orderTotal=o=>o.items.reduce((s,it)=>s+(Number(it.price)||0)*(Number(it.qty)||0),0)-(Number(o.discount)||0);
const path=(slug='')=>'#/'+slug.replace(/^\//,'');
const nav=(slug)=>{location.hash=path(slug);if(!slug)render()};
const pageHeader=(k,title,description='')=>`<section class="container page-intro"><div class="kicker">${x(k)}</div><h1>${x(title)}</h1>${description?`<p class="muted">${x(description)}</p>`:''}</section>`;
const btn=(label,action,extra='')=>`<button type="button" class="btn ${extra}" data-action="${action}">${label}</button>`;
const imgTag=(p,cl='')=>!image(p)?`<span class="swatch ${cl}"><small>${x(p.category)}</small><b>${x(p.brand||'EDELNERA')}</b><small>${x((p.sizes||[]).join(' · '))}</small></span>`:`<img src="${x(image(p))}" alt="${x(p.name)}" class="${cl}" loading="lazy">`;
const iconHeart=on=>on?'♥':'♡';
function savedTheme(){document.body.dataset.theme=db.theme;document.querySelectorAll('[data-theme-pick]').forEach(b=>b.classList.toggle('active',b.dataset.themePick===db.theme));}
function promoDiscount(code){return db.coupons.find(c=>c.active&&c.code.toUpperCase()===String(code).toUpperCase())||null}
function card(p){
const fav=db.favorites.includes(p.id);
const video=asURL(p.video);
return `<article class="product-card" data-id="${x(p.id)}">
 <div class="product-media" tabindex="0" role="button" data-action="media" data-id="${x(p.id)}" aria-label="Открыть товар: ${x(p.name)}">
 ${imgTag(p)}${video?`<video playsinline muted loop preload="none" src="${x(video)}" aria-label="Видео товара"></video>`:''}
 <button class="product-zoom" type="button" data-action="quick-view" data-id="${x(p.id)}" aria-label="Подробнее: ${x(p.name)}">${image(p)?'УВЕЛИЧИТЬ ФОТО':'ПОДРОБНЕЕ'} ↗</button>
 <span class="media-shimmer"></span><span class="media-progress"></span><span class="media-prompt">${video?'▶ WATCH MOTION':'✦ TOUCH TO ANIMATE'}</span>
 ${p.badge?`<span class="product-badge">${x(p.badge)}</span>`:''}
 </div>${gallery(p).length>1?`<div class="product-thumbnails" aria-label="Фотографии товара">${gallery(p).map((src,i)=>`<button type="button" class="product-thumb ${i===0?'active':''}" data-action="card-photo" data-index="${i}" data-id="${x(p.id)}" aria-label="Показать фото ${i+1}"><img src="${x(src)}" alt=""></button>`).join('')}</div>`:''}<button class="wish ${fav?'active':''}" type="button" aria-label="${fav?'Убрать из избранного':'В избранное'}" data-action="favorite" data-id="${x(p.id)}">${iconHeart(fav)}</button>
 <div class="product-info"><span class="kicker muted">${x(p.sku||p.category)}</span><h3><a href="${path('product/'+p.id)}">${x(p.name)}</a></h3><div class="product-price">${money(p.price)} ${p.compare>p.price?`<span class="strike">${money(p.compare)}</span>`:''}</div>
 <div class="product-foot"><a href="${path('product/'+p.id)}">Подробнее ↗</a><button data-action="quick-add" data-id="${x(p.id)}" type="button">${p.stock?'+ В корзину':'Нет в наличии'}</button></div></div>
 </article>`;
}
function cards(arr){return arr.length?`<div class="grid-products" id="catalog-grid">${arr.map(card).join('')}</div>`:empty('Ничего не найдено','Попробуйте другую категорию или запрос.','catalog','Открыть каталог');}
function catalogArea(arr){if(!arr.length)return cards(arr);const perPage=24,total=Math.ceil(arr.length/perPage);view.catalogPage=Math.min(view.catalogPage,total-1);const start=view.catalogPage*perPage;return `${cards(arr.slice(start,start+perPage))}<div class="catalog-pagination"><button class="btn outline small" data-action="catalog-page" data-delta="-1" ${view.catalogPage===0?'disabled':''}>← НАЗАД</button><span class="muted small">${start+1}–${Math.min(start+perPage,arr.length)} из ${arr.length}</span><button class="btn outline small" data-action="catalog-page" data-delta="1" ${view.catalogPage===total-1?'disabled':''}>ЕЩЁ →</button></div>`;}
function empty(title,description,go='catalog',label='В каталог') {return `<div class="empty"><div class="kicker">EDELNERA / NO RESULTS</div><h2>${x(title)}</h2><p class="muted">${x(description)}</p><a class="btn" href="${path(go)}">${x(label)}</a></div>`;}
function home(){
const panels=[
 ['women','Женское',['Платья','Трикотаж','Юбки','Брюки','Аксессуары']],
 ['men','Мужское',['Верхняя одежда','Трикотаж','Брюки','Аксессуары']]
];
const film=asURL(db.settings.heroVideo);
return `<section class="hero edition">
<h1 class="visually-hidden">EDELNERA — женская и мужская одежда</h1>
${panels.map(([key,title,groups])=>`<div class="department-panel">
<a class="cover" href="#/catalog?gender=${key}">
<img src="assets/${key}.svg" alt="" fetchpriority="high">
<span class="cover-title">${title}<svg aria-hidden="true" width=".72em" height=".72em" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 29L29 3M5 3H29V27"/></svg></span></a>
<nav aria-label="${title}">${groups.map(group=>`<a href="#/catalog?gender=${key}&category=${encodeURIComponent(group)}">${group}</a>`).join('')}</nav>
</div>`).join('')}
</section>
<section class="container selection">
<div class="spread"><h2>Выбор EDELNERA</h2><a href="#/catalog">Все товары</a></div>
${cards(db.products.filter(p=>p.featured).slice(0,4))}
</section>
<section class="editor-note container">
<div><small>${x(db.settings.season)}</small><h2>${x(db.settings.heroTitle)}</h2></div>
<div><p>${x(db.settings.heroSubtitle)}</p></div>
${film?`<video controls muted playsinline preload="none" src="${x(film)}"></video>`:''}
</section>`;
}
const departments={women:'Женский',men:'Мужской'};
function collection(){
 return db.products.filter(p=>!view.department||p.gender===departments[view.department]);
}
function filteredProducts(){
let arr=collection();if(view.filter!=='Все')arr=arr.filter(p=>p.category===view.filter);
const normalize=v=>String(v||'').toLowerCase().replaceAll('ё','е');
const words=normalize(view.search).trim().split(/\s+/);
arr=arr.filter(p=>{
 if(facets.brand&&p.brand!==facets.brand)return false;
 if(facets.size&&!(p.sizes||[]).map(String).includes(facets.size))return false;
 if(facets.stock&&p.stock<=0||facets.sale&&!(p.compare>p.price))return false;
 if(facets.min&&p.price<Number(facets.min)||facets.max&&p.price>Number(facets.max))return false;
 const text=normalize([p.name,p.category,p.color,p.description,p.sku,p.brand,p.material].join(' '));
 return words.every(word=>text.includes(word));
});
if(view.sort==='price-asc')arr.sort((a,b)=>a.price-b.price);
if(view.sort==='price-desc')arr.sort((a,b)=>b.price-a.price);
if(view.sort==='name')arr.sort((a,b)=>a.name.localeCompare(b.name,'ru'));
if(view.sort==='featured')arr.sort((a,b)=>Number(b.featured)-Number(a.featured));
return arr;
}
function facetSelect(key,label,values){
 const options=[...new Set(values.filter(Boolean).map(String))].sort(new Intl.Collator('ru',{numeric:true}).compare);
 return `<label>${label}<select class="field" data-facet="${key}"><option value="">Все</option>${options.map(v=>`<option ${facets[key]===v?'selected':''} value="${x(v)}">${x(v)}</option>`).join('')}</select></label>`;
}
function catalog(){
const arr=filteredProducts();
const items=collection();
const groups=['Все',...new Set(items.map(p=>p.category).filter(Boolean))];
return `<section class="container collection">
<nav class="departments" aria-label="Коллекции">
${[['women','Женское'],['men','Мужское'],['','Все товары']].map(([key,title])=>`<a href="#/catalog${key?'?gender='+key:''}" ${key===view.department?'aria-current="page"':''}>${title}</a>`).join('')}
</nav>
<div class="strip"><div class="filters">${groups.map(c=>`<button class="filter-pill ${c===view.filter?'active':''}" data-action="filter" data-value="${x(c)}">${x(c)}</button>`).join('')}</div><span class="muted tiny" id="item-count" aria-live="polite">Найдено · ${arr.length}</span></div>
<div class="catalog-controls"><input id="catalog-search" class="field site-input" type="search" placeholder="Бренд, название или артикул" value="${x(view.search)}" aria-label="Поиск по каталогу">
<label class="small">Сортировка <select class="field" id="catalog-sort" style="margin-left:9px;width:auto;min-width:180px"><option value="featured" ${view.sort==='featured'?'selected':''}>Рекомендованные</option><option value="price-asc" ${view.sort==='price-asc'?'selected':''}>Сначала дешевле</option><option value="price-desc" ${view.sort==='price-desc'?'selected':''}>Сначала дороже</option><option value="name" ${view.sort==='name'?'selected':''}>По названию</option></select></label></div>
<details class="refine" ${view.filtersOpen?'open':''}><summary>Фильтры <span>Размер, бренд, цена, наличие и скидки</span></summary><div class="facets">
${facetSelect('brand','Бренд',items.map(p=>p.brand))}
${facetSelect('size','Размер',items.flatMap(p=>p.sizes||[]))}
${['min','max'].map((key,i)=>`<label>Цена ${i?'до':'от'}, ₽<input class="field" type="number" min="0" data-facet="${key}" value="${x(facets[key])}"></label>`).join('')}
<label><input type="checkbox" data-facet="stock" ${facets.stock?'checked':''}> В наличии</label>
<label><input type="checkbox" data-facet="sale" ${facets.sale?'checked':''}> Со скидкой</label>
<button class="btn outline small" data-action="reset-filters">Сбросить</button></div>
</details><div id="catalog-area">${catalogArea(arr)}</div></section>`;
}
function detail(id){
const p=product(id);if(!p)return empty('Товар не найден','Эта модель отсутствует в текущем каталоге.');
const sizes=Array.isArray(p.sizes)&&p.sizes.length?p.sizes:['ONE SIZE'];
if(!sizes.includes(view.selectedSize))view.selectedSize=sizes[0];
return `<div class="container"><div class="breadcrumb"><a href="#/">Главная</a> / <a href="#/catalog">Коллекция</a> / ${x(p.category)}</div>
<div class="detail-grid"><div class="detail-photo" data-action="quick-view" data-id="${x(p.id)}" role="button" tabindex="0" aria-label="Карточка товара">${imgTag(p)}${asURL(p.video)?`<button class="btn small" type="button" data-action="product-video" data-id="${x(p.id)}" style="position:relative;bottom:56px;left:20px">▶ Посмотреть видео модели</button>`:''}<span class="detail-zoom-hint">${image(p)?'ОТКРЫТЬ ФОТОГАЛЕРЕЮ ↗':'ФОТО СКОРО'}</span></div>
<div class="detail-side"><div class="kicker">${x(p.brand||p.category)}${p.sku?` / ${x(p.sku)}`:' / EDELNERA EDITION'}</div><h1>${x(p.name)}</h1><div class="detail-price">${money(p.price)} ${p.compare>p.price?`<span class="strike">${money(p.compare)}</span>`:''}</div>
<p class="muted">${x(p.description)}</p><div class="info-table"><div><span>Материал</span><strong>${x(p.material)}</strong></div><div><span>Цвет</span><strong>${x(p.color)}</strong></div><div><span>На складе</span><strong>${Math.max(0,Number(p.stock)||0)} шт. (демо)</strong></div></div>
<div class="spread"><strong class="small">ВЫБЕРИТЕ РАЗМЕР</strong></div><div class="size-row">${sizes.map(size=>`<button class="size-pill ${view.selectedSize===size?'selected':''}" data-action="size" data-value="${x(size)}">${x(size)}</button>`).join('')}</div>
<div class="detail-actions"><button class="btn" data-action="add" data-id="${x(p.id)}" ${p.stock<=0?'disabled':''}>ДОБАВИТЬ В КОРЗИНУ ↗</button><button class="btn outline" data-action="favorite" data-id="${x(p.id)}">${iconHeart(db.favorites.includes(p.id))} Сохранить</button></div>
<div class="spread"><button class="btn ghost small" data-action="share-product" data-id="${x(p.id)}">Поделиться ↗</button></div>
<div class="notice">Это демонстрационная коллекция. Характеристики, наличие, цены и изображения — примеры. Реальные покупки отключены.</div>
</div></div>
<div class="section"><div class="spread" style="margin-bottom:27px"><h2>Возможно, вам понравится.</h2><a class="link-under" href="#/catalog">Каталог ↗</a></div>${cards(db.products.filter(q=>q.id!==p.id).slice(0,4))}</div></div>`;
}
function favorites(){
const arr=db.products.filter(p=>db.favorites.includes(p.id));
return pageHeader('YOUR SELECTION','Избранное.','Сохраняйте вещи, которые хочется увидеть снова.')+`<section class="container">${cards(arr)}</section>`;
}
function cart(){
const lines=db.cart.filter(l=>product(l.id));
const discount=priceTotal()-discounted();
return pageHeader('THE EDIT / YOUR BAG','Ваша корзина.','Соберите образ. Оформление заказа работает в демонстрационном режиме.')+
`<section class="container">${!lines.length?empty('Пока ничего нет','Сделайте первый выбор для своей коллекции.'):
`<div class="layout-aside"><div>${lines.map(l=>{const p=product(l.id);return `<div class="line-item">${imgTag(p)}<div class="grow"><div class="kicker muted">${x(p.category)}</div><h3><a href="${path('product/'+p.id)}">${x(p.name)}</a></h3><div class="muted tiny">Размер: ${x(l.size)}</div><div class="qty-controls" style="margin-top:13px"><button data-action="cart-qty" data-id="${x(p.id)}" data-size="${x(l.size)}" data-delta="-1" aria-label="Уменьшить количество">−</button><span>${l.qty}</span><button data-action="cart-qty" data-id="${x(p.id)}" data-size="${x(l.size)}" data-delta="1" aria-label="Увеличить количество">+</button></div></div><div style="text-align:right"><strong class="small">${money(p.price*l.qty)}</strong><br><button class="btn ghost small" data-action="cart-remove" data-id="${x(p.id)}" data-size="${x(l.size)}">Удалить</button></div></div>`}).join('')}</div>
<div class="panel cart-summary"><div class="kicker">ORDER SUMMARY</div><h3 class="serif" style="margin:17px 0 25px;font-size:1.8rem">Ваш выбор</h3>
<div class="summary-row"><span>Товары</span><strong>${money(priceTotal())}</strong></div><div class="summary-row"><span>Доставка</span><span>Определяется в заказе</span></div>
${discount?`<div class="summary-row"><span>Скидка</span><span>−${money(discount)}</span></div>`:''}
<div class="summary-row" style="font-size:1.2rem;border-top:1px solid var(--line);padding-top:19px"><span>Итого</span><strong>${money(discounted())}</strong></div>
<form id="coupon-form" class="field-group" style="margin:21px 0 10px"><label class="field-label" for="coupon">Промокод</label><div style="display:flex;gap:6px"><input class="field" id="coupon" name="code" placeholder="WELCOME10" value="${x(view.appliedPromo)}"><button class="btn small" type="submit">OK</button></div></form>
<a href="#/checkout" class="btn" style="width:100%">ДЕМО-ОФОРМЛЕНИЕ ↗</a><p class="file-note" style="margin:15px 0 0">Оплата и отправка заказа продавцу не выполняются. Данные останутся на этом устройстве.</p></div></div>`}</section>`;
}
function checkout(){
if(!db.cart.length)return empty('Корзина пуста','Добавьте товары перед оформлением.');
return pageHeader('CHECKOUT / DEMO','Оформление.','Вы увидите, как устроен заказ. Платёж, доставка и отправка данных в магазин отключены.')+
`<section class="container"><div class="layout-aside"><form id="checkout-form" class="panel"><h3 class="serif" style="font-size:2rem">Контактные данные</h3><div class="notice">Демо-режим. Используйте вымышленные данные: информация сохраняется только в этом браузере и не отправляется продавцу.</div>
<div class="grid-two"><div class="field-group"><label class="field-label">Имя для заказа<input class="field" name="customer" required maxlength="80" placeholder="Алексей"></label></div><div class="field-group"><label class="field-label">Email (необязательно)<input class="field" type="email" name="email" maxlength="110" placeholder="example@example.com"></label></div></div>
<div class="field-group"><label class="field-label">Получение</label><select class="field" name="delivery"><option>Курьер (демо)</option><option>Самовывоз (демо)</option></select></div>
<div class="field-group"><label class="field-label">Комментарий (необязательно)</label><textarea class="field" name="note" rows="3" maxlength="250" placeholder="Комментарий к демо-заказу"></textarea></div>
<label class="small"><input type="checkbox" name="agree" required> Я понимаю, что это демонстрация без оплаты и доставки.</label><br><button class="btn" type="submit" style="margin-top:24px">СОЗДАТЬ ДЕМО-ЗАКАЗ →</button></form>
<div class="panel cart-summary"><div class="kicker">ORDER PREVIEW</div><h3 class="serif" style="font-size:2rem">Ваш заказ</h3>${db.cart.map(l=>`<div class="summary-row"><span>${x(product(l.id)?.name||'Товар')} · ${l.qty} шт.</span><strong>${money((product(l.id)?.price||0)*l.qty)}</strong></div>`).join('')}<div class="summary-row" style="border-top:1px solid var(--line);padding-top:18px;font-size:1.15rem"><span>Итого</span><strong>${money(discounted())}</strong></div><p class="file-note">После подтверждения заказ появится в истории демо-заказов этого браузера.</p></div></div></section>`;
}
function ordersMarkup(orders,admin=false){
if(!orders.length)return `<div class="notice">Пока нет демонстрационных заказов. Добавьте товар в корзину и оформите тестовый заказ.</div>`;
return orders.map(o=>`<div class="order"><div class="order-meta"><div><div class="kicker">${x(o.id)}</div><div class="muted tiny" style="margin-top:7px">${x(new Date(o.date).toLocaleString('ru-RU'))}</div></div><span class="status">● ${x(o.status)}</span><strong>${money(o.total)}</strong></div>
<div class="order-items">${o.items.map(it=>`${x(it.name)} · ${x(it.size)} · ${x(it.qty)} шт.`).join('<br>')}</div>
${admin?`<div class="spread" style="margin-top:16px"><span class="tiny muted">${x(o.customer)} · ${x(o.delivery)}</span><label class="tiny">СТАТУС <select class="field" data-order-status="${x(o.id)}" style="margin-left:9px;width:auto"><option ${o.status==='Новый'?'selected':''}>Новый</option><option ${o.status==='Собирается'?'selected':''}>Собирается</option><option ${o.status==='Отправлен'?'selected':''}>Отправлен</option><option ${o.status==='Завершён'?'selected':''}>Завершён</option><option ${o.status==='Отменён'?'selected':''}>Отменён</option></select></label></div>`:''}
</div>`).join('');
}
let books=null,busy=false,expiry;
const githubPages=location.hostname.endsWith('github.io');
const today=()=>new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);
const report={from:'',to:'',filter:'all'};
const rub=cents=>money(cents/100);
const types={opening:'Оценка остатка',buy:'Поступление',sale:'Продажа',refund:'Возврат',loss:'Списание',expense:'Расход',fund:'Взнос',withdraw:'Изъятие'};
const accounts={goods:'Товары',cash:'Деньги',sales:'Выручка',cogs:'Себестоимость',expenses:'Расходы',capital:'Капитал'};
const period=()=>books.journal.filter(d=>(!report.from||d.date>=report.from)&&(!report.to||d.date<=report.to));
function balances(entries){
 const sums=Object.fromEntries(Object.keys(accounts).map(k=>[k,0]));
 for(const d of entries)for(const l of d.lines){sums[l.debit]+=l.sum;sums[l.credit]-=l.sum}
 return sums;
}
function applyCatalog(data){
 const changed=new Set(data.changes.map(p=>p.id));
 const source=seed();
 db.products=[...data.changes,...source.products.filter(p=>!changed.has(p.id))];
 db.settings={...source.settings,...data.settings};
 db.coupons=data.coupons;
}
// The demo never reads the owner session, including in an authenticated browser.
const sandbox=demo?window.demoBooks.fresh():null;
function startDemo(){
 const date=today();
 const post=(kind,amount,qty,id,note)=>window.demoBooks.update(sandbox,{op:'post',kind,date,amount,qty,id,note});
 post('fund',2500000,0,'','Пример взноса');
 post('opening',1100000,0,'coat-atelier','Начальный остаток');
 post('sale',2490000,1,'coat-atelier','Пример продажи');
 post('expense',125000,0,'','Упаковка');
 el('demo-notice').hidden=false;
 document.querySelectorAll('[data-demo-entry]').forEach(a=>{a.href='#/admin';a.textContent='Демо-панель'});
 document.querySelectorAll('[data-owner-entry]').forEach(a=>{a.href=location.pathname+'#/admin'});
 // A back/forward cache restore must not resurrect discarded edits.
 window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()});
 accept(window.demoBooks.snapshot(sandbox,true));
}
async function request(payload,owner=false){
 if(demo)throw Error('Доступ к серверу в демо отключён');
 const r=await fetch('/api/store'+(owner?'?owner=1':''),payload?{method:'POST',headers:{'Content-Type':'application/json','X-Edelnera':'1'},body:JSON.stringify(payload)}:{cache:'no-store'});
 if(r.status===413)throw Error('База или файл слишком велики. Используйте ссылки на фото.');
 const data=await r.json();
 if(!r.ok){
  if(r.status===401&&books)lock();
  throw Error(data.error||'Ошибка сервера');
 }
 return data;
}
function lock(){
 books=null;clearTimeout(expiry);closeModal();view.adminTab='dashboard';view.adminSearch='';view.adminPage=0;
 if(view.route==='admin')render();
}
function accept(data){
 applyCatalog(data);
 books={journal:data.journal,revision:data.revision,values:data.values};
 closeModal();render();
}
async function send(payload){
 if(busy)return;
 busy=true;document.body.classList.add('saving');
 try{
  if(demo){
   if(payload.op==='logout'){location.replace('./');return}
   window.demoBooks.update(sandbox,payload);
   accept(window.demoBooks.snapshot(sandbox,true));
   notice('Изменения применены только в демо');
   return;
  }
  const data=await request({...payload,revision:books?.revision});
  if(payload.op==='logout'){lock();return}
  if(payload.op==='login'){
   clearTimeout(expiry);expiry=setTimeout(lock,3600000);
  }
  accept(data);notice(payload.op==='login'?'Вход выполнен':'Сохранено в Vercel');
 }catch(e){notice(e.message)}
 finally{busy=false;document.body.classList.remove('saving')}
}
function login(){
 return `<section class="owner-box panel"><div class="kicker">EDELNERA</div><h1>Админ-панель</h1>
 <a class="btn" href="?demo=1#/admin">Войти в демо без кода</a>
 <p class="small muted">В демо можно менять товары и проводить операции. После закрытия страницы изменения сбросятся.</p>
 <strong>Вход владельца</strong>
 ${githubPages?'<a class="btn" href="https://edelnera.vercel.app/#/admin">Открыть кабинет на Vercel</a>':`<form id="owner-login">
 <label>Ключ владельца<input class="field" name="key" type="password" autocomplete="current-password"></label>
 <button class="btn">Войти</button></form><p class="muted small">Сеанс действует один час.</p>`}</section>`;
}
const table=(heads,rows)=>`<div class="table-wrap"><table class="admin-table"><thead><tr>${heads.map(v=>`<th>${v}</th>`).join('')}</tr></thead><tbody>${rows||`<tr><td colspan="${heads.length}">За этот период операций нет</td></tr>`}</tbody></table></div>`;
const stats=list=>`<div class="metrics">${list.map(([name,value])=>`<div><span>${name}</span><b>${value}</b></div>`).join('')}</div>`;
function dates(){
 return `<form id="period" class="tools"><label>С <input type="date" name="from" class="field" value="${report.from}"></label>
 <label>По <input type="date" name="to" class="field" value="${report.to}"></label><button class="btn small">Применить</button><button type="button" class="btn small outline" data-action="all-time">За всё время</button></form>`;
}
function journal(entries){
 return table(['№ / Дата','Операция','Товар / основание','Шт.','Сумма',''],entries.map(d=>`<tr>
 <td>№ ${d.no}<br>${x(d.date)}</td><td>${types[d.kind]}${d.sale?' № '+d.sale:''}</td>
 <td>${x([d.sku,d.name,d.note].filter(Boolean).join(' · '))}</td><td>${d.qty??'—'}</td><td>${rub(d.amount)}</td>
 <td>${d.kind==='sale'?`<button class="btn outline small" data-action="refund" data-value="${d.no}">Вернуть</button>`:''}</td></tr>`).join(''));
}
function overview(){
 const entries=period(),s=balances(entries),now=balances(books.journal);
 const units=db.products.reduce((n,p)=>n+p.stock,0);
 const missing=db.products.filter(p=>p.stock&&books.values[p.id]==null).length;
 return dates()+stats([['Выручка с учётом возвратов',rub(-s.sales)],['Себестоимость продаж',rub(s.cogs)],['Расходы и списания',rub(s.expenses)],['Прибыль до налогов',rub(-s.sales-s.cogs-s.expenses)]])+
 `<h2>Остатки на сегодня</h2>`+stats([['Деньги',rub(now.cash)],['Стоимость оценённых товаров',rub(now.goods)],['На складе, шт.',units],['Без себестоимости, позиций',missing]])+
 `${missing?`<button class="attention" data-action="missing">Укажите начальную себестоимость для ${missing} позиций →</button>`:''}
 ${now.cash<0?'<p class="notice">Отрицательный остаток денег. Проверьте начальный взнос и платежи.</p>':''}
 <div class="spread"><h2>Последние операции</h2><button class="btn small outline" data-admin-tab="journal">Весь журнал</button></div>`+journal(entries.slice(0,6));
}
function finance(){
 const entries=period(),s=balances(entries);
 const turn=key=>entries.flatMap(d=>d.lines).filter(l=>l[key]==='cash').reduce((n,l)=>n+l.sum,0);
 const before=balances(books.journal.filter(d=>report.from&&d.date<report.from));
 const amount=n=>n===0?'—':rub(n);
 return dates()+stats([['Поступления денег',rub(turn('debit'))],['Выплаты',rub(turn('credit'))],['Денежный поток',rub(s.cash)],['Валовая прибыль',rub(-s.sales-s.cogs)]])+
 '<h2>Обороты по счетам</h2><p class="small muted">Сальдо со знаком минус означает кредитовый остаток. Суммы в рублях.</p>'+
 table(['Счёт','Начало','Дебет','Кредит','Конец'],Object.entries(accounts).map(([k,title])=>{
  const sum=side=>entries.flatMap(d=>d.lines).reduce((n,l)=>n+(l[side]===k?l.sum:0),0);
  return `<tr><td>${title}</td><td>${amount(before[k])}</td><td>${amount(sum('debit'))}</td><td>${amount(sum('credit'))}</td><td>${amount(before[k]+s[k])}</td></tr>`;
 }).join(''))+'<h2>Проводки</h2>'+table(['Документ','Дебет','Кредит','Сумма'],entries.map(d=>d.lines.map(l=>`<tr><td>№ ${d.no} · ${x(d.date)}</td><td>${accounts[l.debit]}</td><td>${accounts[l.credit]}</td><td>${rub(l.sum)}</td></tr>`).join('')).join(''));
}
function operation(id,kind,sale){
 const p=product(id),unknown=p?.stock&&books.values[id]==null;
 const options=sale?['refund']:!p?['expense','fund','withdraw']:unknown?['opening']:p.stock?['buy','sale','loss']:['buy'];
 if(!options.includes(kind))kind=options[0];
 modal(`<div class="kicker">УЧЁТ · RUB</div><h2>${x(p?.name||'Деньги')}</h2>
 <form id="operation" class="op" data-id="${x(id||'')}" data-sale="${sale?.no||0}">
 ${p?`<p>${x(p.sku||p.id)} · Остаток ${p.stock} шт.${sale?' · Продажа № '+sale.no:''}</p>`:''}
 <label>Операция<select class="field" name="kind" id="op-kind">${options.map(k=>`<option value="${k}" ${k===kind?'selected':''}>${types[k]}</option>`).join('')}</select></label>
 <label>Дата<input class="field" name="date" type="date" value="${today()}" max="${today()}" required></label>
 ${p&&!unknown?`<label>Количество, шт.<input class="field" type="number" min="1" step="1" value="1" name="qty" required></label>`:''}
 ${kind==='loss'||sale?'':`<label>${unknown?'Начальная себестоимость единицы':p?(kind==='sale'?'Фактическая цена продажи за шт.':'Закупочная цена за шт.'):'Сумма'}, ₽<input class="field" name="amount" type="number" step="0.01" min="${unknown?0:0.01}" required value="${kind==='sale'?p.price:''}"></label>`}
 <label>Основание, контрагент или номер накладной<input class="field" maxlength="260" name="note" ${!p||kind==='loss'?'required':''}></label>
 <p class="small muted">${unknown?'Сначала оцените весь исходный остаток. Деньги при этом не списываются.':sale?'Возврат восстановит запас и себестоимость исходной продажи.':'Покупки и продажи проводятся сразу с оплатой. Документ останется в журнале.'}</p>
 <button class="btn">Провести</button></form>`);
}
function download(name,content,type){
 const url=URL.createObjectURL(new Blob([content],{type}));
 const a=document.createElement('a');a.href=url;a.download='Edelnera-'+today()+'-'+name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function csv(stock){
 const rows=stock?[['Артикул','Товар','Бренд','Категория','Шт.','Розница','Стоимость остатка'],...adminMatches().map(p=>[p.sku,p.name,p.brand,p.category,p.stock,p.price,books.values[p.id]==null?'':books.values[p.id]/100])]:
 [['№','Дата','Операция','Артикул','Товар','Шт.','Сумма','Себестоимость продаж','Основание','Продажа №'],...period().map(d=>[d.no,d.date,types[d.kind],d.sku,d.name,d.qty,d.amount/100,d.kind==='sale'?d.cost/100:d.kind==='refund'?-d.cost/100:0,d.note,d.sale])];
 const cell=v=>'"'+(typeof v==='number'?String(v).replace('.',','):String(v??'').replace(/^([\s]*[=+@-])/,"'$1").replaceAll('"','""'))+'"';
 download(stock?'stock.csv':'journal.csv','\ufeff'+rows.map(row=>row.map(cell).join(';')).join('\r\n'),'text/csv;charset=utf-8');
}
function openingTemplate(){
 const rows=db.products.filter(p=>p.stock&&books.values[p.id]==null);
 if(!rows.length)return notice('Все остатки уже оценены');
 const clean=v=>String(v||'').replace(/[;\n\r"\t]/g,' ').replace(/^\s*[=+@-]/,"'$&");
 download('cost.csv','\ufeffID;Артикул;Название;Остаток;Себестоимость за единицу, руб.\r\n'+rows.map(p=>[p.id,clean(p.sku),clean(p.name),p.stock,''].join(';')).join('\r\n'),'text/csv;charset=utf-8');
}
async function importOpening(file){
 if(!file)return;
 if(file.size>1000000)return notice('Файл должен быть меньше 1 МБ');
 const rows=[],seen=new Set();
 const records=(await file.text()).trim().split(/\r?\n/);
 if(!records.shift().startsWith('ID;'))return notice('Используйте шаблон CSV с разделителем «;»');
 for(const [i,row] of records.entries()){
  if(!row.trim())continue;
  const cells=row.split(';').map(s=>s.trim().replace(/^"|"$/g,''));
  const [id,,,stock,price]=cells;
  const p=product(id);
  if(cells.length!==5||!p||Number(stock)!==p.stock||seen.has(id))return notice('Проверьте код и остаток в строке '+(i+2));
  seen.add(id);
  if(!price)continue;
  if(!/^\d+([.,]\d{1,2})?$/.test(price)||books.values[id]!=null)return notice('Неверная или уже заданная стоимость в строке '+(i+2));
  rows.push({id,amount:Math.round(Number(price.replace(',','.'))*100)});
 }
 if(!rows.length)return notice('Заполните последний столбец');
 const total=rows.reduce((n,r)=>n+product(r.id).stock*r.amount,0);
 if(confirm('Провести оценку '+rows.length+' позиций на '+rub(total)+'? Проведённые документы сохраняются в журнале.'))send({op:'batch',rows,date:today()});
}
function admin(){
 if(!books)return login();
 const menu=[['dashboard','Обзор'],['products','Товары и склад'],['journal','Журнал операций'],['finance','Финансы'],['orders','Демо-заказы'],['promos','Промокоды'],['content','Витрина'],['data','Выгрузки']];
 const title=menu.find(([id])=>id===view.adminTab)[1];
 let content='';
 if(view.adminTab==='dashboard')content=overview();
 else if(view.adminTab==='journal')content=dates()+'<div class="tools"><button class="btn outline" data-admin-tab="products">Движение товара</button><button class="btn outline" data-action="csv">Скачать CSV</button></div>'+journal(period());
 else if(view.adminTab==='finance')content=finance();
 else if(view.adminTab==='products'){
 content=`<div class="tools"><input type="search" class="field" id="admin-search" value="${x(view.adminSearch)}" placeholder="Название, бренд или артикул">
 <select class="field" id="stock-filter" aria-label="Статус остатка">${Object.entries({all:'Все позиции',missing:'Без себестоимости',low:'Осталось 1–2 шт.',empty:'Нет на складе',valued:'Оценённые'}).map(([k,v])=>`<option value="${k}" ${report.filter===k?'selected':''}>${v}</option>`).join('')}</select>
 <button class="btn outline small" data-action="stock-csv">CSV</button><button class="btn small" data-action="product-new">+ Товар</button></div>
 <div class="tools"><button class="btn small outline" data-action="cost-template">Шаблон себестоимости</button><label class="btn small outline file-label">Загрузить цены CSV<input type="file" id="cost-csv" accept=".csv"></label></div>
 <p class="small muted">Заполните последний столбец шаблона в рублях. Пустые цены пропускаются. Оцените исходный остаток один раз. Далее используйте «Движение» для закупки, продажи или списания. Возвраты доступны в журнале.</p>
 <div class="table-wrap"><table class="admin-table"><thead><tr><th>Товар / артикул</th><th>Розница</th><th>Себест. / шт.</th><th>Остаток</th><th>Действия</th></tr></thead><tbody id="admin-product-rows">${adminRows()}</tbody></table></div><div class="catalog-pagination" id="admin-pagination">${adminPagination()}</div>`;
}else if(view.adminTab==='orders'){
 content=`<div class="panel"><div class="kicker">DEMONSTRATION ORDER MANAGEMENT</div><p class="file-note">Изменение статуса влияет только на заказы, созданные в этом браузере. Сервис доставки и уведомления не подключены.</p>${ordersMarkup(db.orders,true)}</div>`;
}else if(view.adminTab==='promos'){
 content=`<div class="panel"><div class="kicker">PROMO / DISCOUNTS</div><h3 class="serif" style="font-size:2rem;margin:16px 0">Промокоды.</h3><form id="promo-form" class="grid-three"><label class="field-label">Код<input class="field" name="code" pattern="[A-Za-z0-9_-]{3,22}" placeholder="STUDIO15" required></label><label class="field-label">Скидка, %<input class="field" name="discount" type="number" min="1" max="80" value="10" required></label><button class="btn" type="submit" style="align-self:end">ДОБАВИТЬ</button></form>
 <div style="margin-top:30px">${db.coupons.map(p=>`<div class="line-item" style="justify-content:space-between"><strong class="promo-code">${x(p.code)}</strong><span>${Number(p.discount)}%</span><button class="btn outline small" data-action="coupon-toggle" data-value="${x(p.code)}">${p.active?'Выключить':'Включить'}</button><button class="btn ghost small" data-action="coupon-delete" data-value="${x(p.code)}">Удалить</button></div>`).join('')}</div></div>`;
}else if(view.adminTab==='content'){
 content=`<div class="panel"><div class="kicker">CONTENT / MEDIA</div><h3 class="serif" style="font-size:2rem;margin:17px 0">Главная и видео.</h3><form id="settings-form">
 <div class="grid-two"><label class="field-group"><span class="field-label">Сезон</span><input class="field" name="season" value="${x(db.settings.season)}" required></label>
 <label class="field-group"><span class="field-label">Текст анонса</span><input class="field" name="announcement" value="${x(db.settings.announcement)}"></label></div>
 <div class="field-group"><label class="field-label">Заголовок главной (перенос Enter)</label><textarea class="field" name="heroTitle" rows="3">${x(db.settings.heroTitle)}</textarea></div>
 <div class="field-group"><label class="field-label">Подзаголовок</label><textarea class="field" name="heroSubtitle" rows="3">${x(db.settings.heroSubtitle)}</textarea></div>
 <div class="field-group"><label class="field-label">Видео на главной — HTTPS ссылка на .mp4/.webm</label><input class="field" type="url" name="heroVideo" placeholder="https://.../fashion.mp4" value="${x(db.settings.heroVideo)}"><div class="field-hint">Пустое поле — без видео. Загрузите собственный лицензированный ролик на хостинг и вставьте прямой URL. Токены и секреты сюда не вводите.</div></div>
 <button class="btn" type="submit">СОХРАНИТЬ КОНТЕНТ</button></form></div><div class="panel" style="margin-top:17px"><h3 class="serif" style="font-size:1.8rem">Три оформления</h3><p class="muted small">Изменения темы видны в этом браузере, общую палитру задаёт CSS проекта.</p><div class="filters">${[['atelier','ATELIER'],['noir','NOIR'],['malachite','MALACHITE']].map(([id,label])=>`<button class="filter-pill" data-theme-pick="${id}">${label}</button>`).join('')}</div></div>`;
}else if(view.adminTab==='data'){
 content=`<div class="panel"><h2>Выгрузки</h2><p>JSON содержит текущий каталог, себестоимость, журнал и настройки. Храните файл в защищённом месте.</p>
 <div class="tools"><button class="btn" data-action="export-json">Скачать JSON</button>
 <button class="btn outline" data-action="stock-csv">Склад CSV</button><button class="btn outline" data-action="csv">Журнал CSV</button></div>
 <p class="small muted">В CSV применяются выбранные фильтры склада и периода. В JSON включены все документы.</p></div>`;
}
return `<section class="container office"><div class="admin-shell"><aside class="admin-sidebar">
 <div class="kicker">EDELNERA · УЧЁТ</div>${menu.map(([id,label])=>`<button data-admin-tab="${id}" class="${id===view.adminTab?'active':''}">${label}</button>`).join('')}
 <button data-action="logout">${demo?'Выйти из демо':'Выйти'}</button></aside>
 <div class="admin-main"><div class="admin-top"><h1>${title}</h1><button class="btn" data-action="funds">+ Денежная операция</button></div>
 ${content}<p class="small muted">Управленческий учёт · RUB · ${demo?'Учебные данные':'Vercel Blob'}. Демо-заказы не меняют остатки и выручку.</p></div></div></section>`;
}
function adminMatches(){
 return db.products.filter(p=>({all:true,missing:p.stock&&books.values[p.id]==null,low:p.stock>0&&p.stock<=2,empty:p.stock===0,valued:books.values[p.id]!=null})[report.filter]&&
 `${p.name} ${p.category} ${p.brand||''} ${p.sku||''}`.toLowerCase().includes(view.adminSearch.trim().toLowerCase()));
}
function adminPagination(){const n=adminMatches().length,pages=Math.max(1,Math.ceil(n/50));view.adminPage=Math.min(view.adminPage,pages-1);const start=n?view.adminPage*50+1:0,end=Math.min(n,(view.adminPage+1)*50);return `<button class="btn outline small" data-action="admin-page" data-delta="-1" ${view.adminPage===0?'disabled':''}>← НАЗАД</button><span class="muted small">${start}–${end} из ${n}</span><button class="btn outline small" data-action="admin-page" data-delta="1" ${view.adminPage>=pages-1?'disabled':''}>ЕЩЁ →</button>`;}
function adminRows(){

 const matches=adminMatches();view.adminPage=Math.min(view.adminPage,Math.max(0,Math.ceil(matches.length/50)-1));const start=view.adminPage*50;
 return matches.slice(start,start+50).map(p=>{
 const value=books.values[p.id],known=value!=null||!p.stock;
 return `<tr><td><b>${x(p.name)}</b><br><span class="muted">${x([p.brand,p.sku||p.id].filter(Boolean).join(' · '))}</span></td>
 <td>${money(p.price)}</td><td>${known&&p.stock?rub(Math.round(value/p.stock)):'—'}</td><td>${p.stock}</td>
 <td><div class="table-actions"><button data-action="movement" data-id="${x(p.id)}">${known?'Движение':'Оценить'}</button><button data-action="product-edit" data-id="${x(p.id)}">Изменить</button></div></td></tr>`;
 }).join('')||'<tr><td colspan="5">Товар не найден</td></tr>';
}
function render(){
const hash=(location.hash||'#/').replace(/^#\/?/,'');const [raw,qs]=hash.split('?');const [name='home',id]=raw.split('/');view.route=name||'home';
if(name==='catalog'){
 const q=new URLSearchParams(qs);
 const department=Object.hasOwn(departments,q.get('gender'))?q.get('gender'):'';
 if(view.department!==department||view.categoryLink!==q.get('category')){
  resetFacets();
  Object.assign(view,{department,categoryLink:q.get('category'),filter:q.get('category')||'Все',catalogPage:0,search:'',sort:'featured'});
 }
}
let html;
switch(name){
case '':case 'home':html=home();break;case 'catalog':html=catalog();break;case 'product':html=detail(id);break;
case 'favorites':html=favorites();break;case 'cart':html=cart();break;case 'checkout':html=checkout();break;

case 'receipt':html=pageHeader('EDELNERA','Демо-заказ создан','Оплата и доставка отключены.')+'<section class="container">'+ordersMarkup(db.orders.slice(0,1))+'<a class="btn" href="#/catalog">В каталог</a></section>';break;
case 'admin':html=admin();break;
default:html=empty('Страница не найдена','Вернуться на витрину EDELNERA.','', 'На главную');
}
el('app').innerHTML=html;
const refine=document.querySelector('.refine');
if(refine)refine.ontoggle=()=>{view.filtersOpen=refine.open};
el('cart-count').textContent=db.cart.reduce((n,l)=>n+l.qty,0);el('cart-count').hidden=!db.cart.length;
el('mobile-nav').hidden=true;document.querySelector('.menu-toggle').setAttribute('aria-expanded','false');
el('theme-popover').hidden=true;
if(el('announcement'))el('announcement').firstElementChild.textContent=db.settings.announcement;
savedTheme();

}
function add(id,size=view.selectedSize){
const p=product(id);if(!p||p.stock<=0){notice('Товар сейчас недоступен');return}
if(!p.sizes.includes(size))size=p.sizes[0]||'ONE SIZE';
const line=db.cart.find(l=>l.id===id&&l.size===size);const owned=db.cart.filter(l=>l.id===id).reduce((n,l)=>n+l.qty,0);
if(owned>=p.stock){notice('Достигнут демонстрационный остаток');return}
line?line.qty++:db.cart.push({id,size,qty:1});
save();notice('Добавлено в корзину · '+p.name);render();
}
function animatedMedia(media){
if(!media)return;const video=media.querySelector('video');
if(media._motionTimer)clearTimeout(media._motionTimer);
media.classList.remove('is-playing');void media.offsetWidth;media.classList.add('is-playing');
if(video){video.classList.add('is-ready');video.play().catch(()=>{});}
media._motionTimer=setTimeout(()=>{media.classList.remove('is-playing');if(video&&!media.matches(':hover')){video.pause();video.currentTime=0;video.classList.remove('is-ready')}},3300);
}
function modal(content,extraClass=''){
el('modal-root').innerHTML=`<div class="modal-backdrop" data-action="modal-backdrop"><section role="dialog" aria-modal="true" class="modal ${x(extraClass)}" aria-label="EDELNERA"><button class="modal-close" data-action="modal-close" aria-label="Закрыть">×</button>${content}</section></div>`;
document.body.classList.add('modal-open');el('modal-root').querySelector('.modal-close').focus();
}
function gallery(p){return Array.isArray(p?.images)&&p.images.length?p.images.map(asURL).filter(Boolean):[image(p)].filter(Boolean)}
function productQuickView(id){const p=product(id);if(!p)return;view.quickId=id;view.quickIndex=0;const photos=gallery(p);if(!photos.length){location.hash=path("product/"+id);return}modal(`<div class="quick-view"><div class="quick-gallery"><button class="gallery-arrow" data-action="quick-move" data-delta="-1" aria-label="Предыдущее фото" ${photos.length<2?'hidden':''}>‹</button><img id="quick-photo" src="${x(photos[0])}" alt="${x(p.name)}, фото 1 из ${photos.length}"><button class="gallery-arrow" data-action="quick-move" data-delta="1" aria-label="Следующее фото" ${photos.length<2?'hidden':''}>›</button><span id="quick-photo-count" class="gallery-count">1 / ${photos.length}</span></div><div class="quick-info"><div class="kicker">${x(p.category)} / EDELNERA</div><h2>${x(p.name)}</h2><div class="detail-price">${money(p.price)}</div><p class="muted">${x(p.description||'Выразительная форма и продуманные детали.')}</p><div class="field-hint">Фото ${photos.length>1?'1 из '+photos.length:'товара'} · ${Math.max(0,Number(p.stock)||0)} шт. в демо-остатке</div><div class="quick-actions"><a class="btn outline" href="${path('product/'+encodeURIComponent(p.id))}" data-action="modal-close">ПОДРОБНЕЕ ↗</a><button class="btn" data-action="quick-add" data-id="${x(p.id)}" ${p.stock<=0?'disabled':''}>В КОРЗИНУ</button></div></div></div>`,'quick-view-modal');}
function quickViewMove(delta){const p=product(view.quickId);if(!p)return;const photos=gallery(p);view.quickIndex=(view.quickIndex+Number(delta)+photos.length)%photos.length;const img=el('quick-photo');if(img){img.src=photos[view.quickIndex];img.alt=`${p.name}, фото ${view.quickIndex+1} из ${photos.length}`;}const count=el('quick-photo-count');if(count)count.textContent=`${view.quickIndex+1} / ${photos.length}`;}
function closeModal(){el('modal-root').innerHTML='';document.body.classList.remove('modal-open');view.uploadedImages=[];}
function uploadedPreview(){return view.uploadedImages.map((src,i)=>`<div class="admin-image-thumb ${i===0?'is-main':''}" draggable="true" data-image-drag="${i}"><img src="${x(src)}" alt="Фото ${i+1}"><div class="admin-image-tools"><button type="button" class="image-main-button" data-action="main-uploaded-image" data-index="${i}" aria-pressed="${i===0}">${i===0?'★ ГЛАВНОЕ':'☆ ГЛАВНОЕ'}</button><button type="button" class="image-remove-button" data-action="remove-uploaded-image" data-index="${i}" aria-label="Удалить фото ${i+1}">×</button></div><span class="image-order">${i+1}</span><div class="image-reorder"><button type="button" data-action="move-uploaded-image" data-index="${i}" data-delta="-1" aria-label="Переместить фото выше" ${i===0?'disabled':''}>↑</button><button type="button" data-action="move-uploaded-image" data-index="${i}" data-delta="1" aria-label="Переместить фото ниже" ${i===view.uploadedImages.length-1?'disabled':''}>↓</button></div></div>`).join('')||'<span class="field-hint">Загруженные фото появятся здесь.</span>';}
function productModal(id){
const p=id?product(id):null;const data=p||{id:'',sku:'',brand:'',name:'',category:'Пальто',price:'',compare:'',stock:1,sizes:['S','M','L'],color:'',material:'',description:'',image:'',video:'',badge:'',featured:false};
const sizeChoices=[...new Set(['XXS','XS','S','M','L','XL','XXL','34','36','38','40','42','44','46','48','50','52','54','56','58','ONE SIZE',...(data.sizes||[])])];
view.uploadedImages=p?gallery(p).slice(0,6):[];
modal(`<div class="kicker">EDELNERA / CATALOGUE EDITOR</div><h2 style="margin:14px 0 25px">${p?'Изменить товар.':'Новый товар.'}</h2>
<form id="product-form"><label class="field-group">Коллекция<select class="field" name="gender"><option value="">Без указания пола</option>${Object.values(departments).map(g=>`<option ${data.gender===g?'selected':''}>${g}</option>`).join('')}</select></label><input name="id" type="hidden" value="${x(data.id)}">
<div class="grid-two"><div class="field-group"><label class="field-label">Название<input class="field" name="name" maxlength="100" value="${x(data.name)}" required></label></div>
<div class="field-group"><label class="field-label">Категория<input class="field" name="category" list="product-categories" maxlength="70" value="${x(data.category)}" required></label><datalist id="product-categories">${categories().slice(1).map(c=>`<option value="${x(c)}">`).join('')}</datalist></div></div>
<div class="grid-two"><label class="field-group"><span class="field-label">Артикул</span><input class="field" name="sku" maxlength="80" value="${x(data.sku||'')}"></label><label class="field-group"><span class="field-label">Бренд</span><input class="field" name="brand" maxlength="80" value="${x(data.brand||'')}"></label></div>
<div class="grid-three"><label class="field-group"><span class="field-label">Цена, ₽</span><input class="field" type="number" name="price" min="0" value="${x(data.price)}" required></label>
<label class="field-group"><span class="field-label">Старая цена, ₽</span><input class="field" type="number" name="compare" min="0" value="${x(data.compare)}"></label>
<label class="field-group"><span class="field-label">Остаток, шт.</span><input class="field" type="number" name="stock" min="0" ${p?'readonly':''} value="${x(data.stock)}"></label></div>
<div class="grid-two"><label class="field-group"><span class="field-label">Цвет</span><input class="field" name="color" maxlength="80" value="${x(data.color)}"></label>
<label class="field-group"><span class="field-label">Состав</span><input class="field" name="material" maxlength="100" value="${x(data.material)}"></label></div>
<div class="grid-two"><fieldset class="field-group size-picker"><legend class="field-label">Доступные размеры — отметьте нужные</legend><div class="size-options-admin">${sizeChoices.map(size=>`<label><input type="checkbox" name="sizes" value="${x(size)}" ${(data.sizes||[]).includes(size)?'checked':''}> ${x(size)}</label>`).join('')}</div></fieldset>
<label class="field-group"><span class="field-label">Плашка на фото</span><input class="field" name="badge" maxlength="25" value="${x(data.badge)}"></label></div>
<label class="field-group"><span class="field-label">Описание</span><textarea class="field" rows="3" name="description" maxlength="600">${x(data.description)}</textarea></label>
<label class="field-group"><span class="field-label">Основное фото (HTTPS или путь docs/...)</span><input class="field" name="image" value="${x(image(data))}" placeholder="https://…"></label>
<div class="field-group"><span class="field-label">Фотографии товара — можно выбрать несколько</span><label class="btn outline small file-label">＋ ДОБАВИТЬ ФОТО<input type="file" id="admin-images" accept="image/png,image/jpeg,image/webp" multiple></label><div class="field-hint">До 6 изображений, каждое до 8 МБ. Перетащите фото для изменения порядка; ↑ ↓ доступны на телефоне. «Главное» задаёт обложку карточки. Фото хранятся в этом браузере.</div><div id="admin-image-preview" class="admin-image-preview">${uploadedPreview()}</div></div>
<label class="field-group"><span class="field-label">Видео товара — прямой URL MP4/WebM</span><input class="field" type="url" name="video" value="${x(data.video)}" placeholder="https://.../model.mp4"></label>
<label class="small"><input type="checkbox" name="featured" ${data.featured?'checked':''}> Показывать в подборке на главной</label>
<div class="spread" style="margin-top:25px;flex-wrap:wrap"><button class="btn" type="submit">${p?'СОХРАНИТЬ ТОВАР':'ДОБАВИТЬ ТОВАР'}</button><button class="btn outline" type="button" data-action="modal-close">Отмена</button></div></form>`);
}
function videoModal(p){
const url=asURL(p.video);if(!url)return;
modal(`<div class="kicker">THE MOVING EDIT</div><h2>${x(p.name)}</h2><video controls playsinline autoplay muted loop style="width:100%;max-height:75vh;background:#000" src="${x(url)}"></video><p class="muted small" style="margin:15px 0 0">Это видео предоставлено ссылкой в каталоге.</p>`);
}
const resizeImage=(file,onDone)=>{const fr=new FileReader();fr.onerror=()=>notice('Не удалось открыть фото');fr.onload=()=>{const im=new Image();im.onload=()=>{const canvas=document.createElement('canvas'),ratio=Math.min(1,800/im.width,980/im.height);canvas.width=Math.max(1,Math.round(im.width*ratio));canvas.height=Math.max(1,Math.round(im.height*ratio));canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height);onDone(canvas.toDataURL('image/jpeg',.78))};im.src=fr.result};fr.readAsDataURL(file)};
function onAction(button,e){
const act=button.dataset.action,id=button.dataset.id,val=button.dataset.value;
if(act==='menu'){el('mobile-nav').hidden=!el('mobile-nav').hidden;button.setAttribute('aria-expanded',String(!el('mobile-nav').hidden));return;}
if(act==='announcement-close'){el('announcement').remove();return;}
if(act==='theme-popover'){el('theme-popover').hidden=!el('theme-popover').hidden;return;}
if(act==='search-focus'){if(view.route!=='catalog')nav('catalog');setTimeout(()=>el('catalog-search')?.focus(),0);return;}
if(act==='favorite'){db.favorites=db.favorites.includes(id)?db.favorites.filter(k=>k!==id):[...db.favorites,id];save();render();notice(db.favorites.includes(id)?'Добавлено в избранное':'Убрано из избранного');return;}
if(act==='reset-filters'){resetFacets();Object.assign(view,{search:'',filter:'Все',sort:'featured',catalogPage:0});render();return;}
if(act==='filter'){view.filter=val;view.catalogPage=0;render();return;}
if(act==='catalog-page'){view.catalogPage=Math.max(0,view.catalogPage+Number(button.dataset.delta));const area=el('catalog-area');if(area)area.innerHTML=catalogArea(filteredProducts());return;}
if(act==='admin-page'){view.adminPage=Math.max(0,view.adminPage+Number(button.dataset.delta));const rows=el('admin-product-rows');if(rows)rows.innerHTML=adminRows();const page=el('admin-pagination');if(page)page.innerHTML=adminPagination();return;}
if(act==='media'){if(image(product(id)))animatedMedia(button);else productQuickView(id);return;}
if(act==='quick-view'){productQuickView(id);return;}
if(act==='quick-move'){quickViewMove(button.dataset.delta);return;}
if(act==='card-photo'){const card=button.closest('.product-card'),p=product(id),src=gallery(p)[Number(button.dataset.index)];if(card&&src){card.querySelector('.product-media>img')?.setAttribute('src',src);card.querySelectorAll('.product-thumb').forEach((t,i)=>t.classList.toggle('active',i===Number(button.dataset.index)));}return;}
if(act==='main-uploaded-image'){const i=Number(button.dataset.index);if(i>0&&view.uploadedImages[i]){const [src]=view.uploadedImages.splice(i,1);view.uploadedImages.unshift(src);}const main=el('product-form')?.elements.namedItem('image');if(main&&view.uploadedImages[0])main.value=view.uploadedImages[0];const preview=el('admin-image-preview');if(preview)preview.innerHTML=uploadedPreview();return;}
if(act==='move-uploaded-image'){const i=Number(button.dataset.index),j=i+Number(button.dataset.delta);if(j<0||j>=view.uploadedImages.length)return;[view.uploadedImages[i],view.uploadedImages[j]]=[view.uploadedImages[j],view.uploadedImages[i]];const main=el('product-form')?.elements.namedItem('image');if(main&&view.uploadedImages[0])main.value=view.uploadedImages[0];const preview=el('admin-image-preview');if(preview)preview.innerHTML=uploadedPreview();return;}
if(act==='remove-uploaded-image'){view.uploadedImages.splice(Number(button.dataset.index),1);const main=el('product-form')?.elements.namedItem('image');if(main&&view.uploadedImages[0])main.value=view.uploadedImages[0];const preview=el('admin-image-preview');if(preview)preview.innerHTML=uploadedPreview();return;}
if(act==='size'){view.selectedSize=val;render();return;}
if(act==='quick-add'||act==='add'){add(id,view.selectedSize);return;}
if(act==='share-product'){const url=location.origin+location.pathname+path('product/'+id);if(navigator.share)navigator.share({url,title:product(id)?.name}).catch(()=>{});else if(navigator.clipboard)navigator.clipboard.writeText(url).then(()=>notice('Ссылка на товар скопирована')).catch(()=>notice('Не удалось скопировать'));return;}
if(act==='product-video'){videoModal(product(id));return;}
if(act==='cart-remove'){db.cart=db.cart.filter(l=>!(l.id===id&&l.size===button.dataset.size));save();render();return;}
if(act==='cart-qty'){const line=db.cart.find(l=>l.id===id&&l.size===button.dataset.size);if(!line)return;let change=Number(button.dataset.delta);let total=db.cart.filter(l=>l.id===id).reduce((n,l)=>n+l.qty,0);if(change>0&&total>=(product(id)?.stock||0)){notice('Достигнут остаток');return}line.qty+=change;if(line.qty<=0)db.cart=db.cart.filter(l=>l!==line);save();render();return;}

if(act==='cost-template'){openingTemplate();return}
if(act==='logout'){send({op:'logout'});return}
if(act==='funds'){operation();return}
if(act==='movement'){operation(id);return}
if(act==='missing'){report.filter='missing';view.adminSearch='';view.adminTab='products';view.adminPage=0;render();return}
if(act==='refund'){const sale=books.journal.find(d=>d.no===Number(val));operation(sale.id,'refund',sale);return}
if(act==='all-time'){report.from=report.to='';render();return}
if(act==='csv'||act==='stock-csv'){csv(act==='stock-csv');return}
if(act==='export-json'){download('backup.json',JSON.stringify({books,products:db.products,settings:db.settings,coupons:db.coupons}),'application/json');return}
if(act==='coupon-toggle'||act==='coupon-delete'){
 const coupons=db.coupons.flatMap(c=>c.code!==val?[c]:act==='coupon-delete'?[]:[{...c,active:!c.active}]);
 send({op:'coupons',coupons});return
}
if(act==='product-new'){productModal();return;}
if(act==='product-edit'){productModal(id);return;}
if(act==='modal-close'){closeModal();return;}
if(act==='modal-backdrop'&&e.target===button){closeModal();return;}
}
document.addEventListener('dragstart',e=>{const tile=e.target.closest('.admin-image-thumb[draggable]');if(!tile)return;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',tile.dataset.imageDrag);tile.classList.add('is-dragging');});
document.addEventListener('dragend',e=>e.target.closest('.admin-image-thumb')?.classList.remove('is-dragging'));
document.addEventListener('dragover',e=>{if(e.target.closest('.admin-image-thumb'))e.preventDefault();});
document.addEventListener('drop',e=>{const tile=e.target.closest('.admin-image-thumb');if(!tile)return;e.preventDefault();const from=Number(e.dataTransfer.getData('text/plain')),to=Number(tile.dataset.imageDrag);if(!Number.isInteger(from)||!Number.isInteger(to)||from===to)return;const [moved]=view.uploadedImages.splice(from,1);view.uploadedImages.splice(to,0,moved);const main=el('product-form')?.elements.namedItem('image');if(main&&view.uploadedImages[0])main.value=view.uploadedImages[0];const preview=el('admin-image-preview');if(preview)preview.innerHTML=uploadedPreview();});
document.addEventListener('click',e=>{
const pick=e.target.closest('[data-theme-pick]');if(pick){db.theme=pick.dataset.themePick;save();savedTheme();el('theme-popover').hidden=true;notice('Тема: '+db.theme);return;}
const adminTab=e.target.closest('[data-admin-tab]');if(adminTab){view.adminTab=adminTab.dataset.adminTab;render();return;}
const button=e.target.closest('[data-action]');if(button){if(button.dataset.action==='media')e.preventDefault();onAction(button,e);}
});
document.addEventListener('keydown',e=>{
if(e.key==='Escape')closeModal();
const t=e.target.closest?.('.product-media');if(t&&(e.key==='Enter'||e.key===' ')){e.preventDefault();animatedMedia(t);}
const z=e.target.closest?.('.detail-photo[role="button"]');if(z&&(e.key==='Enter'||e.key===' ')){e.preventDefault();productQuickView(z.dataset.id);}
});
document.addEventListener('mouseover',e=>{
if(matchMedia('(hover:hover) and (pointer:fine)').matches&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
 const m=e.target.closest('.product-media');if(m&&m.querySelector('video')&&!m.contains(e.relatedTarget)){const v=m.querySelector('video');v.classList.add('is-ready');v.play().catch(()=>{});}
}
});
document.addEventListener('mouseout',e=>{
const m=e.target.closest('.product-media');if(m&&m.querySelector('video')&&!m.contains(e.relatedTarget)){const v=m.querySelector('video');v.pause();v.classList.remove('is-ready');}
});
document.addEventListener('input',e=>{
if(e.target.id==='catalog-search'||e.target.dataset.facet){
 const t=e.target;
 if(t.dataset.facet)facets[t.dataset.facet]=t.type==='checkbox'?t.checked:t.value;
 else view.search=t.value;
 view.catalogPage=0;
 const matches=filteredProducts();
 el('catalog-area').innerHTML=catalogArea(matches);
 el('item-count').textContent='Найдено · '+matches.length;
}
if(e.target.id==='admin-search'){view.adminSearch=e.target.value;view.adminPage=0;const tbody=el('admin-product-rows');if(tbody)tbody.innerHTML=adminRows();const page=el('admin-pagination');if(page)page.innerHTML=adminPagination();}
});
document.addEventListener('change',async e=>{
if(e.target.id==='catalog-sort'){view.sort=e.target.value;view.catalogPage=0;render();}

if(e.target.id==='cost-csv'){const file=e.target.files[0];e.target.value='';importOpening(file);return}
if(e.target.id==='stock-filter'){report.filter=e.target.value;view.adminPage=0;render()}
if(e.target.id==='op-kind')operation(e.target.form.dataset.id,e.target.value);
if(e.target.dataset.orderStatus){const o=db.orders.find(o=>o.id===e.target.dataset.orderStatus);if(o)o.status=e.target.value;save();render();}
if(e.target.id==='admin-images'){const files=[...(e.target.files||[])];if(!files.length)return;const valid=files.filter(f=>['image/jpeg','image/png','image/webp'].includes(f.type)&&f.size<=PHOTO_MAX);if(valid.length!==files.length)notice('Пропущены файлы: выберите JPG/PNG/WebP до 8 МБ каждый');const room=Math.max(0,6-view.uploadedImages.length);if(valid.length>room)notice('В карточке можно сохранить максимум 6 фото');const chosen=valid.slice(0,room);for(const file of chosen){await new Promise(resolve=>resizeImage(file,src=>{view.uploadedImages.push(src);resolve()}));}const preview=el('admin-image-preview');if(preview)preview.innerHTML=uploadedPreview();if(chosen.length)notice(`Подготовлено фото: ${chosen.length}. Сохраните товар, чтобы оставить их в карточке.`);e.target.value='';}
});
document.addEventListener('submit',e=>{
const f=e.target,formId=f.getAttribute('id');if(!['coupon-form','checkout-form','owner-login','operation','period','product-form','promo-form','settings-form'].includes(formId))return;e.preventDefault();
const formData=new FormData(f),d=Object.fromEntries(formData);if(formId==='product-form')d.sizes=formData.getAll('sizes');

if(formId==='owner-login'){
 if(!d.key.trim()){location.assign('?demo=1#/admin');return}
 send({op:'login',key:d.key.trim()});return;
}
if(formId==='period'){
 if(d.to&&d.from&&d.to<d.from)return notice('Проверьте границы периода');
 report.from=d.from;report.to=d.to;render();return;
}
if(formId==='operation'){
 send({op:'post',id:f.dataset.id,sale:Number(f.dataset.sale),kind:d.kind,date:d.date,amount:Math.round(Number(d.amount||0)*100),qty:Number(d.qty||0),note:d.note});return;
}
if(formId==='coupon-form'){let code=String(d.code||'').trim().toUpperCase();if(!promoDiscount(code)){notice('Промокод не найден или выключен');return}view.appliedPromo=code;render();notice('Промокод применён');return;}
if(formId==='checkout-form'){
if(!db.cart.length)return;
const ordered=db.cart.filter(l=>product(l.id)).map(l=>{const p=product(l.id);return{id:p.id,name:p.name,price:p.price,size:l.size,qty:l.qty}});
const discount=priceTotal()-discounted();
const o={id:'ED-'+Date.now().toString().slice(-6)+'-'+rand().slice(0,3),date:new Date().toISOString(),customer:String(d.customer).slice(0,80),email:String(d.email||'').slice(0,110),note:String(d.note||'').slice(0,250),delivery:String(d.delivery),items:ordered,discount,total:discounted(),status:'Новый'};
db.orders.unshift(o);
db.cart=[];view.appliedPromo='';save();view.orderDone=o.id;

nav('receipt');render();return;
}
if(formId==='product-form'){
const id=String(d.id||'');const exists=product(id);
const mainImage=view.uploadedImages[0]||asURL(d.image)||'';
const productImages=[mainImage,...view.uploadedImages.filter(src=>src!==mainImage)].filter(Boolean).slice(0,6);
const item={gender:d.gender||"",id:exists?.id||'ed-'+Date.now().toString(36)+'-'+rand().slice(0,4).toLowerCase(),name:String(d.name||'').trim().slice(0,100),category:String(d.category||'Другое').slice(0,70),price:Math.max(0,Number(d.price)||0),compare:Math.max(0,Number(d.compare)||0),stock:Math.max(0,Math.floor(Number(d.stock)||0)),
sizes:(Array.isArray(d.sizes)?d.sizes:[d.sizes]).map(v=>String(v||'').trim()).filter(Boolean).slice(0,20),sku:String(d.sku||'').trim().slice(0,80),brand:String(d.brand||'').trim().slice(0,80),color:String(d.color||'').slice(0,80),material:String(d.material||'').slice(0,100),description:String(d.description||'').slice(0,600),image:mainImage,images:productImages,video:asURL(d.video),badge:String(d.badge||'').slice(0,25),featured:d.featured==='on'};
if(!item.name){notice('Укажите название');return}

send({op:'product',id:item.id,product:item});return;
}
if(formId==='promo-form'){
 const code=String(d.code||'').toUpperCase();
 if(db.coupons.some(c=>c.code===code))return notice('Такой код уже существует');
 send({op:'coupons',coupons:[...db.coupons,{code,discount:Number(d.discount),active:true}]});return;
}
if(formId==='settings-form'){send({op:'settings',settings:d});return}
});
window.addEventListener('hashchange',()=>{render();window.scrollTo({top:0,behavior:'instant'});});
if(demo)startDemo();else render();

if(!demo&&!githubPages&&typeof fetch==='function'){
 const adminStart=view.route==='admin';
 request(null,adminStart).then(data=>{
  if(books||busy)return;
  if(adminStart&&view.route==='admin'){accept(data);expiry=setTimeout(lock,3600000)}
  else if(view.route!=='admin'){
   applyCatalog(data);
   if(!document.querySelector('input:focus,select:focus,textarea:focus')&&!el('modal-root').children.length)render();
  }
 }).catch(()=>{if(!adminStart)notice('Показан исходный каталог. Не удалось обновить остатки')});
}
})();
