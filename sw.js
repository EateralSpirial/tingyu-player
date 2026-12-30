const prefix='tingyu:'+self.registration.scope+':',version=prefix+'e1de0b911cc5'
const files=["index.html", "app.webmanifest", "star180.png", "star192.png", "star512.png", "pearl-bg.png"]
const base=self.registration.scope
// On engines without writable Cache Storage, persist the same small app shell in IndexedDB.
function shell(data){
 return new Promise((resolve,reject)=>{
 const req=indexedDB.open('tingyu-offline:'+base,1)
 req.onupgradeneeded=()=>req.result.createObjectStore('shell')
 req.onerror=()=>reject(req.error)
 req.onsuccess=()=>{
  const db=req.result
  const tx=db.transaction('shell',data?'readwrite':'readonly')
  const s=tx.objectStore('shell')
  const op=data?s.put({version,data},'app'):s.get('app')
  tx.oncomplete=()=>{db.close();resolve(op.result)}
  tx.onabort=()=>{db.close();reject(tx.error)}
 }
 })
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const requests=files.map(path=>new Request(new URL(path,base),{cache:'reload'}))
 try{
  const cache=await caches.open(version)
  await cache.addAll(requests)
 }catch{
  const data=await Promise.all(requests.map(async req=>{
   const r=await fetch(req)
   if(!r.ok)throw Error('Offline resource missing')
   return {body:await r.arrayBuffer(),type:r.headers.get('content-type')}
  }))
  await shell(data)
 }
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 try{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==version)await caches.delete(name)
 }finally{await self.clients.claim()}
})()))
async function local(request,path){
 const cached=await caches.match(base+path,{cacheName:version}).catch(()=>null)
 if(cached)return cached
 const stored=await shell().catch(()=>null)
 if(stored?.version!==version)return fetch(request)
 const {body,type}=stored.data[files.indexOf(path)]
 return new Response(body,{headers:{'Content-Type':type}})
}
self.addEventListener('fetch',e=>{
 if(!e.request.url.startsWith(base)||e.request.method!=='GET')return
 const path=e.request.url.slice(base.length).split('?')[0]||'index.html'
 if(files.includes(path))e.respondWith(local(e.request,path))
})
