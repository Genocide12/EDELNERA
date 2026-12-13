(async function smoke(){
const assert=(await import('node:assert/strict')).default;
const fs=await import('node:fs');
const {JSDOM,VirtualConsole}=await import('jsdom');
const virtualConsole=new VirtualConsole();
const errors=[];
virtualConsole.on('jsdomError',e=>errors.push(e.message));
const html=fs.readFileSync('index.html','utf8');
const app=fs.readFileSync('assets/app.js','utf8');
const inventory=fs.readFileSync('assets/imported-catalog.js','utf8');
const dom=new JSDOM(html,{url:'https://genocide12.github.io/EDELNERA/',runScripts:'outside-only',pretendToBeVisual:true,virtualConsole});
const win=dom.window;
win.scrollTo=()=>{};win.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
win.confirm=()=>true;
win.eval(fs.readFileSync('assets/base.js','utf8').replace('const baseProducts','var baseProducts'));
win.eval(inventory);
win.eval(app);
const doc=win.document;
function route(s){win.location.hash='#/'+s;win.dispatchEvent(new win.Event('hashchange'))}
function click(selector){const e=doc.querySelector(selector);assert.ok(e,'Missing '+selector);e.dispatchEvent(new win.MouseEvent('click',{bubbles:true}));return e;}
try{
 assert.ok(doc.querySelector('.hero h1'),'homepage hero');
 assert.equal(doc.querySelector('[href="#/about"]'),null,'no standalone brand page');
 route('catalog');
 assert.equal(win.edelneraInventory.length,1398,'formatted inventory imported');
 assert.equal(win.edelneraInventory.filter(p=>p.gender==='Женский').length,386,'women assortment count');
 assert.equal(win.edelneraInventory.filter(p=>p.gender==='Мужской').length,1012,'men assortment count');
 assert.equal(doc.querySelectorAll('.product-card').length,24,'catalog is paginated for large inventory');
 assert.equal(doc.querySelectorAll('.product-media img').length,0);
 function input(selector,value){
  const field=doc.querySelector(selector);
  field.value=value;
  field.dispatchEvent(new win.Event('input',{bubbles:true}));
 }
 route('catalog?gender=men');
 assert.match(doc.querySelector('#item-count').textContent,/1012/);
 assert.equal(doc.querySelector('[data-value="Юбки"]'),null);
 input('[data-facet=max]','1');
 route('catalog?gender=women');
 assert.match(doc.querySelector('#item-count').textContent,/386/);
 assert.ok(doc.querySelector('[data-value="Юбки"]'));
 input('[data-facet=brand]','VANILIA');
 input('[data-facet=size]','36');
 input('#catalog-search','vanilia 000034/1588');
 assert.equal(doc.querySelectorAll('.product-card').length,1);
 input('[data-facet=max]','13899');
 assert.equal(doc.querySelectorAll('.product-card').length,0);
 click('[data-action=reset-filters]');
 assert.equal(doc.querySelectorAll('.product-card').length,24);
 click('[data-theme-pick="malachite"]');
 assert.equal(doc.body.dataset.theme,'malachite','theme switch');
 route('catalog');
 click('[data-action="filter"][data-value="Пальто"]');
 assert.equal(doc.querySelectorAll('.product-card').length,2,'filter');
 click('[data-action="favorite"]');
 route('favorites');
 assert.equal(doc.querySelectorAll('.product-card').length,1,'wishlist');
 route('product/coat-atelier');
 assert.ok(doc.querySelector('.detail-photo'),'product details');
 click('[data-action="size"][data-value="L"]');
 click('[data-action="add"]');
 route('cart');
 assert.equal(doc.querySelector('.qty-controls span').textContent,'1','cart item added');
 route('checkout');
 const form=doc.querySelector('#checkout-form');
 form.querySelector('[name="customer"]').value='Test user';
 form.dispatchEvent(new win.Event('submit',{bubbles:true,cancelable:true}));
 assert.ok(doc.querySelector('.order'),'demo receipt');
 for(const name of ['profile','studio']){
  route(name);
  assert.equal(doc.querySelector('#face-file,#studio-stage,#profile-form'),null);
  assert.equal(doc.querySelector('[href="#/'+name+'"]'),null);
 }
 route('admin');
 assert.equal(doc.querySelector('.admin-shell'),null);
 assert.ok(doc.querySelector('.owner-box'));
 assert.ok(fs.existsSync('docs/hero.jpg'),'hero image');
 assert.ok(fs.existsSync('docs/atelier-coat.jpg'),'product photo');
 assert.ok(fs.existsSync('assets/app.css'),'styles');
 assert.deepEqual(errors,[],'jsdom errors');
 console.log('PASS: home, catalogue, gender collections, three-theme support, filters, favorites, detail, sizes, cart, checkout, receipt, private owner gate');
}finally{dom.window.close();}
})();
