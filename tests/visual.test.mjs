import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import fs from 'node:fs';
fs.mkdirSync('artifacts',{recursive:true});
import fixture from './server.cjs';
await new Promise(resolve=>fixture.server.listen(0,'127.0.0.1',resolve));
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
const errors=[];
const base='http://127.0.0.1:'+fixture.server.address().port+'/';
async function owner(page){
 await page.goto(base+'#/admin');
 await page.locator('#owner-login input').fill(fixture.key);
 await page.locator('#owner-login button').click();
 await page.locator('.admin-shell').waitFor();
}

async function load(page){page.on('pageerror',e=>errors.push(e.message));await page.goto(base,{waitUntil:'domcontentloaded'});await page.locator('.hero').waitFor();const art=page.locator('.edition .cover img');
assert.equal(await art.count(),2);
await art.evaluateAll(images=>Promise.all(images.map(img=>img.decode())));}
async function noOverflow(page,mode){const ok=await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2);assert.ok(ok,mode+' has horizontal overflow');}
try{
 const desktop=await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
 await load(desktop);await noOverflow(desktop,'desktop');
 await desktop.screenshot({path:'artifacts/home-viewport.png'});
 await desktop.screenshot({path:'artifacts/01-home-atelier.png',fullPage:true});
 await desktop.locator('.theme-toggle').click();await desktop.locator('.theme-popover [data-theme-pick="noir"]').click();
 await desktop.screenshot({path:'artifacts/02-home-noir.png',fullPage:true});
 await desktop.locator('.theme-toggle').click();await desktop.locator('.theme-popover [data-theme-pick="malachite"]').click();
 await desktop.screenshot({path:'artifacts/03-home-malachite.png',fullPage:true});
 await desktop.goto(base+'#/catalog');await desktop.locator('.product-card').first().waitFor();
 assert.equal(await desktop.locator('.product-card').count(),24);
 assert.ok(await desktop.locator('#item-count').textContent().then(t=>t.includes('1406')),'catalog inventory count is visible');
 assert.equal(await desktop.locator('.product-media img').count(),0);
 assert.equal(await desktop.locator('.product-media .swatch').count(),24);
 await noOverflow(desktop,'desktop catalog');
 await desktop.screenshot({path:'artifacts/04-catalog.png',fullPage:true});
 for(const [gender,total] of [['women',386],['men',1012]]){
  await desktop.locator('.departments a[href$="gender='+gender+'"]').click();
  await desktop.locator('#item-count').filter({hasText:String(total)}).waitFor();
 }
 await desktop.locator('.product-media').first().click();
 await desktop.locator('.detail-photo .swatch').waitFor();
 await owner(desktop);
 await desktop.screenshot({path:'artifacts/05-admin-dashboard.png',fullPage:true});
 await desktop.locator('.admin-sidebar [data-admin-tab="products"]').click();
 await desktop.screenshot({path:'artifacts/06-admin-products.png',fullPage:true});
 await desktop.locator('[data-action="product-new"]').click();
 const front=fs.readFileSync('docs/atelier-coat.jpg'),back=fs.readFileSync('docs/atelier-dress.jpg');
 await desktop.locator('#admin-images').setInputFiles([
  {name:'front.jpg',mimeType:'image/jpeg',buffer:front},
  {name:'back.jpg',mimeType:'image/jpeg',buffer:back}
 ]);
 await desktop.locator('.admin-image-thumb').nth(1).waitFor();
 assert.equal(await desktop.locator('.admin-image-thumb').count(),2,'multiple photos are previewed in admin');
 const uploaded=desktop.locator('.admin-image-thumb');
 const photoA=await uploaded.nth(0).locator('img').getAttribute('src');
 const photoB=await uploaded.nth(1).locator('img').getAttribute('src');
 await uploaded.nth(1).locator('[data-action="main-uploaded-image"]').click();
 assert.equal(await desktop.locator('.admin-image-thumb img').nth(0).getAttribute('src'),photoB,'main photo can be selected');
 await desktop.locator('.admin-image-thumb').nth(1).dragTo(desktop.locator('.admin-image-thumb').nth(0));
 assert.equal(await desktop.locator('.admin-image-thumb img').nth(0).getAttribute('src'),photoA,'photos can be reordered by dragging');
 await desktop.locator('#admin-image-preview').scrollIntoViewIfNeeded();
 await desktop.screenshot({path:'artifacts/admin-multi-photo-upload.png'});
 await desktop.locator('#product-form [name="name"]').fill('Gallery upload check');
 await desktop.locator('#product-form [name="category"]').fill('Тестовая коллекция');
 await desktop.locator('#product-form [name="price"]').fill('1000');
 await desktop.locator('#product-form button[type="submit"]').click();
 await desktop.locator('#product-form').waitFor({state:'detached'}); await desktop.locator('#admin-search').fill('Gallery upload check');
 await desktop.locator('[data-action="product-edit"]').click();
 assert.equal(await desktop.locator('.admin-image-thumb').count(),2,'uploaded photos persist after saving');
 await desktop.locator('.modal-close').click();
 await desktop.goto(base+'#/catalog');await desktop.locator('#catalog-search').fill('Gallery upload check');
 assert.equal(await desktop.locator('.product-thumbnails .product-thumb').count(),2,'product cards show every uploaded photo immediately');
 const cardImage=desktop.locator('.product-card .product-media>img');
 await desktop.locator('.product-thumb').nth(1).click();
 assert.equal(await cardImage.getAttribute('src'),photoB,'card thumbnail switches the lead image');
 await desktop.locator('.product-zoom').click();await desktop.locator('.quick-view-modal').waitFor();
 assert.equal(await desktop.locator('#quick-photo-count').textContent(),'1 / 2');
 await desktop.locator('[data-action="quick-move"][data-delta="1"]').click();
 assert.equal(await desktop.locator('#quick-photo-count').textContent(),'2 / 2','gallery next photo works');
 await desktop.waitForTimeout(3600);
 await desktop.screenshot({path:'artifacts/product-gallery-modal.png'});
 await desktop.locator('.modal-close').click();
 await desktop.goto(base+'#/admin');
 await desktop.locator('[data-action="movement"]').first().click();
 await desktop.locator('#operation [name=amount]').fill('450');
 await desktop.locator('#operation button').click();
 await desktop.locator('#operation').waitFor({state:'detached'});
 await desktop.locator('[data-action="movement"]').first().click();
 await desktop.locator('#op-kind').selectOption('sale');
 await desktop.locator('#operation button').click();
 await desktop.locator('#operation').waitFor({state:'detached'});
 await desktop.locator('.admin-sidebar [data-admin-tab=journal]').click();
 await desktop.locator('[data-action=refund]').first().click();
 await desktop.locator('#operation button').click();
 await desktop.locator('#operation').waitFor({state:'detached'});
 await desktop.locator('[data-admin-tab=finance]').click();
 await desktop.screenshot({path:'artifacts/07-finance.png',fullPage:true});
 await noOverflow(desktop,'finance');
 await desktop.locator('[data-action=logout]').click();
 await desktop.locator('#owner-login').waitFor();
 assert.equal((await desktop.request.get(base+'api/store?owner=1')).status(),401);
 const mobile=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:1,isMobile:true,hasTouch:true});
 await load(mobile);await noOverflow(mobile,'mobile home');
 await mobile.screenshot({path:'artifacts/08-iphone-home.png',fullPage:true});
 await mobile.locator('.cover').first().tap();
 await mobile.locator('#item-count').filter({hasText:'386'}).waitFor();
 await mobile.locator('.refine summary').tap();
 await mobile.locator('[data-facet="brand"]').selectOption({label:'VANILIA'});
 await mobile.locator('#catalog-search').fill('000034/1588');
 await mobile.locator('.product-card').first().waitFor();
 assert.equal(await mobile.locator('.product-card').count(),1);
 await mobile.locator('[data-action="reset-filters"]').tap();
 await mobile.locator('.departments a[href="#/catalog"]').tap();
await mobile.locator('.product-card').first().waitFor();
 await noOverflow(mobile,'mobile catalog');
 await mobile.screenshot({path:'artifacts/09-iphone-catalog.png',fullPage:true});
 await mobile.locator('.product-media').first().tap();
 await mobile.locator('.detail-photo .swatch').waitFor();
 await noOverflow(mobile,'mobile product');
 await owner(mobile);await noOverflow(mobile,'mobile admin');
 await mobile.screenshot({path:'artifacts/10-iphone-admin.png',fullPage:true});
 assert.deepEqual(errors,[],'browser errors');
 console.log('PASS: screenshots across 3 themes, desktop/mobile layouts, catalog, collections, touch navigation, uploaded gallery, admin, finance; no browser errors');
}finally{fixture.server.close();await browser.close();}
