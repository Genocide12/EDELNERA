// Only static site resources can be cached. Never intercept API calls.
const prefix = 'edelnera-';
const cacheName = prefix + 'v0.6.0';
const files = [
  "./",
  "index.html",
  "install.js",
  "install.css",
  "manifest.webmanifest",
  "icons/icon-180.png",
  "icons/icon-192.png",
  "icons/icon-32.png",
  "icons/icon-512.png",
  "icons/icon.svg",
  "assets/app.css",
  "assets/app.js",
  "assets/imported-catalog.js",
  "assets/base.js",
  "assets/books.js",
  "assets/women.svg",
  "assets/men.svg"
];
const root = new URL(self.registration.scope);
const allowed = new Set(files.map(path => new URL(path, root).pathname));
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache=await caches.open(cacheName);
  await cache.addAll(files.map(path=>new Request(new URL(path,root),{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith(prefix)&&key!==cacheName)await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const req=event.request, url=new URL(req.url);
  if(req.method!=='GET'||url.origin!==root.origin||!allowed.has(url.pathname)||req.headers.has('Range'))return;
  event.respondWith((async()=>{
    try {
      const response=await fetch(req);
      if(response.status<500)return response;
    } catch {}
    const cached=await (await caches.open(cacheName)).match(req,{ignoreSearch:true});
    return cached||Response.error();
  })());
});
