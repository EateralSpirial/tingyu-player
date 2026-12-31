const prefix='tingyu:'+self.registration.scope+':',version=prefix+'e49c332b0982'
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
self.addEventListener('message',event=>{
 if(event.data==='tingyu-version')event.ports[0]?.postMessage({release:'3.2',build:'e49c332b0982'})
})
self.addEventListener('install',e=>e.waitUntil((async()=>{
 // Keep the old worker active unless all files and the matching page are available.
 const data=await Promise.all(files.map(async path=>{
   const url=new URL(path,base)
   url.searchParams.set('build','e49c332b0982')
   const r=await fetch(url,{cache:'no-store'})
   if(!r.ok)throw Error('Offline resource missing')
   const body=await r.arrayBuffer()
   if(path==='index.html'&&!new TextDecoder().decode(body).includes('e49c332b0982'))throw Error('Release mismatch')
   return {body,type:r.headers.get('content-type')}
 }))
 try{
  const cache=await caches.open(version)
  await Promise.all(data.map(({body,type},i)=>cache.put(base+files[i],new Response(body,{headers:{'Content-Type':type}}))))
 }catch{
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
