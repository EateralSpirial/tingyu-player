const prefix='tingyu:'+self.registration.scope+':',version=prefix+'2'
const files=['index.html','app.webmanifest','icon192.png','icon512.png','apple.png']
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const cache=await caches.open(version)
 await cache.addAll(files.map(path=>new Request(new URL(path,self.registration.scope),{cache:'reload'})))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const url=e.request.url,base=self.registration.scope
 if(!url.startsWith(base)||e.request.method!=='GET')return
 const path=url.slice(base.length).split('?')[0]||'index.html'
 if(files.includes(path))e.respondWith(caches.open(version).then(c=>c.match(base+path)).then(r=>r||fetch(e.request)))
})
