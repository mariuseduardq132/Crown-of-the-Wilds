self.addEventListener('install',e=>e.waitUntil((async()=>{
 const store=await caches.open(version)
 for(let i=0;i<files.length;i+=3)await store.addAll(files.slice(i,i+3).map(f=>new Request(new URL(f,self.registration.scope),{cache:f.endsWith('.webp')?'no-cache':'reload',priority:'low'})))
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
