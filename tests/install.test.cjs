const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const manifest = JSON.parse(fs.readFileSync('manifest.webmanifest'));
assert.equal(manifest.display,'standalone');
assert.equal(manifest.short_name,'EDELNERA');
const root = new URL('https://genocide12.github.io/EDELNERA/');
assert.equal(new URL(manifest.start_url,root).href,root.href);
assert.equal(new URL(manifest.scope,root).href,root.href);
const html = fs.readFileSync('index.html','utf8');
assert.match(html,/rel="manifest" href="manifest.webmanifest"/);
assert.match(html,/data-install/);
const icons = [...manifest.icons,{src:'icons/icon-180.png',sizes:'180x180'}];
for(const icon of icons){
 const bytes=fs.readFileSync(icon.src);
 assert.equal(bytes.subarray(1,4).toString(),'PNG');
 assert.equal(bytes.readUInt32BE(16)+'x'+bytes.readUInt32BE(20),icon.sizes);
}
const handlers={};
const env={URL,self:{registration:{scope:root.href},addEventListener:(type,fn)=>{handlers[type]=fn}}};
const files=vm.runInNewContext(fs.readFileSync('sw.js','utf8')+'\nfiles',env);
for(const file of files){
 const url=new URL(file,root);
 assert.ok(url.href.startsWith(root.href));
 const local=url.pathname.slice(root.pathname.length)||'index.html';
 assert.ok(fs.statSync(path.resolve(local)).isFile());
}
for(const route of ['/api/store','/api/store?owner=1','api/store','api/store?owner=1']){
 handlers.fetch({request:{method:'GET',url:new URL(route,root).href},respondWith:()=>assert.fail('Private endpoint intercepted')});
}
console.log('PASS: manifest, home-screen icons, offline files and private API exclusion');
