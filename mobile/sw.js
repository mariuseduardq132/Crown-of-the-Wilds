// Stage a complete, verified release. Reuse unchanged bytes from prior
// offline caches so an update does not have to download the whole game again.
async function validResponse(response,hash){
 if(!response||!response.ok)return false
 const digest=await crypto.subtle.digest('SHA-256',await response.clone().arrayBuffer())
 return Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')===hash
}
async function stageFile(store,previous,file){
 const request=new Request(new URL(file,self.registration.scope),{cache:'reload'})
 const hash=hashes[file]
 if(await validResponse(await store.match(request),hash))return
 for(const old of previous){
  const cached=await old.match(request)
  if(await validResponse(cached,hash)){await store.put(request,cached);return}
 }
 let error
 for(let attempt=0;attempt<2;attempt++){
  try{
   const response=await fetch(request)
   if(!await validResponse(response,hash))throw Error('Release integrity mismatch: '+file)
   await store.put(request,response);return
  }catch(e){error=e}
 }
 throw error
}
self.addEventListener('install',e=>e.waitUntil((async()=>{
 const store=await caches.open(version)
 const keys=(await caches.keys()).filter(key=>key.startsWith('wilds-')&&key!==version)
 const previous=await Promise.all(keys.map(key=>caches.open(key)))
 for(let i=0;i<files.length;i+=3)await Promise.all(files.slice(i,i+3).map(file=>stageFile(store,previous,file)))
 await self.skipWaiting()
})()))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('wilds-')&&key!==version)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const req=e.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 e.respondWith((async()=>{
 const cache=await caches.open(version)
 const hit=await cache.match(req.mode==='navigate'?'index.html':req,{ignoreSearch:true})
 if(!hit)return fetch(req)
 const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range'))
 if(!match)return hit
 const data=await hit.blob(),start=+match[1],end=match[2]?Math.min(+match[2],data.size-1):data.size-1
 if(start>end)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+data.size}})
 return new Response(data.slice(start,end+1),{status:206,headers:{'Content-Type':data.type,'Content-Length':end-start+1,'Accept-Ranges':'bytes','Content-Range':'bytes '+start+'-'+end+'/'+data.size}})
 })())
})
self.addEventListener('message',event=>{
 if(event.data==='activate-update')event.waitUntil(self.skipWaiting())
})
