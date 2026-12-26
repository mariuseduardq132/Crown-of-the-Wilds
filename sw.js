const version="wilds-e816e7cb4de0bae0",files=["assets/audio/ambience/battlefield.mp3","assets/audio/effects/build.mp3","assets/audio/effects/spell.mp3","assets/audio/effects/strike.mp3","assets/audio/effects/upgrade.mp3","assets/audio/music/dawn-in-the-vale.mp3","assets/audio/music/march-of-the-wilds.mp3","assets/audio/music/the-dancing-stag.mp3","assets/awakening/0.webp","assets/awakening/1.webp","assets/awakening/10.webp","assets/awakening/11.webp","assets/awakening/12.webp","assets/awakening/13.webp","assets/awakening/14.webp","assets/awakening/15.webp","assets/awakening/2.webp","assets/awakening/3.webp","assets/awakening/4.webp","assets/awakening/5.webp","assets/awakening/6.webp","assets/awakening/7.webp","assets/awakening/8.webp","assets/awakening/9.webp","assets/awakening/paper.mp3","assets/awakening/score.mp3","assets/models/buildings/bridge.webp","assets/models/buildings/castles.webp","assets/models/buildings/citadels-detail.webp","assets/models/buildings/citadels.webp","assets/models/buildings/cottage.webp","assets/models/buildings/realm-plots.webp","assets/models/buildings/siege-stages.webp","assets/models/buildings/spires.webp","assets/models/buildings/townships.webp","assets/models/buildings/villages-towers.webp","assets/models/buildings/worksite.webp","assets/models/leaders/shores.webp","assets/models/leaders/wilds.webp","assets/models/scenery/rocks.webp","assets/models/scenery/wilds.webp","assets/models/scenery/woodland.webp","assets/models/units/catapults.webp","assets/models/units/hosts.webp","assets/models/units/houses.webp","assets/models/units/march-hosts.webp","assets/models/units/march-shores.webp","assets/models/units/march-wilds.webp","assets/models/units/nations.webp","assets/models/units/profile-detail.webp","assets/models/units/shores-detail.webp","assets/models/units/shores.webp","assets/models/units/species.webp","assets/models/units/wilds-detail.webp","assets/models/units/wilds-specialists.webp","assets/textures/maps/shores.webp","assets/textures/maps/wilds.webp","assets/textures/provinces/shores-4.webp","assets/textures/provinces/shores-5.webp","assets/textures/provinces/shores-6.webp","assets/textures/provinces/shores-7.webp","assets/textures/provinces/wilds-0.webp","assets/textures/provinces/wilds-1.webp","assets/textures/provinces/wilds-2.webp","assets/textures/provinces/wilds-3.webp","assets/textures/terrain/details.webp","assets/textures/terrain/dunes.webp","assets/textures/terrain/forest.webp","assets/textures/terrain/ice.webp","assets/textures/terrain/marsh.webp","assets/textures/terrain/rivalries.webp","assets/textures/terrain/shores.webp","assets/textures/ui/council.webp","assets/textures/ui/decrees.webp","assets/textures/ui/resources.webp","assets/textures/ui/title.webp","build/icon.png","css/abilities.css","css/awakening.css","css/battlefield.css","css/campaign.css","css/continents.css","css/controls.css","css/court.css","css/dawn.css","css/desktop.css","css/guild.css","css/hud.css","css/journal.css","css/layout.css","css/main.css","css/medieval.css","css/orders.css","css/panels.css","css/visuals.css","game.webmanifest","index.html","js/abilities.js","js/army.js","js/awakening.js","js/battle.js","js/campaign.js","js/chronicle.js","js/coalition.js","js/commands.js","js/companies.js","js/core.js","js/council.js","js/court.js","js/dawn.js","js/defence.js","js/desktop.js","js/events.js","js/expansion-config.js","js/expansion.js","js/guardian.js","js/heraldry.js","js/heritage.js","js/landscape.js","js/language.js","js/legions.js","js/loop.js","js/music.js","js/nations.js","js/navigation.js","js/plots.js","js/routes.js","js/saves.js","js/settlements.js","js/siege-art.js","js/sound.js","js/stars.js","js/strongholds.js","js/systems.js","js/tactics.js","js/terrain.js","js/territories.js","js/tiers.js","js/training.js","mobile/apple-touch-icon.png","mobile/crown192.png","mobile/install.js","mobile/version.js"];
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
