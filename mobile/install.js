if(["https:","http:"].includes(location.protocol)&&'serviceWorker' in navigator){
 const note=document.createElement('small')
 note.style.cssText='position:absolute;bottom:5px;left:8px;color:#ffe9af;background:#211509de;border-radius:6px;padding:4px 8px;font:12px Georgia'
 note.textContent='Saving for offline play…'
 home.append(note)
 const sw=navigator.serviceWorker
 let controller=sw.controller,changed=false,reloading=false
 function refresh(){
  if(!changed||home.hidden||document.hidden||document.querySelector('dialog[open]')||reloading)return
  reloading=true
  location.reload()
 }
 sw.addEventListener('controllerchange',()=>{
  if(controller&&controller!==sw.controller)changed=true
  controller=sw.controller
  refresh()
 })
 new MutationObserver(refresh).observe(home,{attributes:true,attributeFilter:['hidden']})
 document.addEventListener('close',refresh,true)
 sw.register('./sw.js',{updateViaCache:'none'}).then(reg=>{
  const check=()=>{if(!document.hidden&&navigator.onLine&&!reg.installing)reg.update().catch(()=>{})}
  function activate(){
   if(!reg.waiting||!reg.active)return
   note.textContent='Applying update…'
   reg.waiting.postMessage('activate-update')
  }
  function watch(){
   const worker=reg.installing
   if(!worker)return
   if(reg.active)note.textContent='Updating game…'
   worker.addEventListener('statechange',()=>{
    if(worker.state==='redundant')note.textContent='Update failed · Retry when online'
    if(worker.state==='installed')activate()
   })
  }
  reg.addEventListener('updatefound',watch)
  watch()
  activate()
  sw.ready.then(()=>{if(!reg.installing&&!reg.waiting)note.textContent='Offline ready'})
  document.addEventListener('visibilitychange',()=>{refresh();check()})
  window.addEventListener('online',check)
  window.addEventListener('pageshow',e=>{if(e.persisted)check()})
  setInterval(check,5*60*1000)
  note.style.cursor='pointer'
  note.title='Check for updates'
  note.onclick=()=>{activate();check()}
  check()
 }).catch(()=>{note.textContent='Online only'})
}

// GitHub counts installer transfers, including repeat downloads and updates.
if(['http:','https:','wilds:'].includes(location.protocol)){
 const badge=document.createElement('span')
 badge.id='windowsDownloads'
 badge.title='GitHub Releases · Includes repeat downloads and updates'
 home.append(badge)
 const key='crown.downloads.v1'
 function display(count){
  badge.textContent='↓ '+count.toLocaleString('en-US')+' Windows downloads'
 }
 async function refreshDownloads(){
  try{
   const cached=JSON.parse(localStorage.getItem(key))
   if(Number.isSafeInteger(cached?.count)){
    display(cached.count)
    if(Date.now()-cached.time<3600000)return
   }
  }catch{}
  let count=0
  for(let page=1;;page++){
   const response=await fetch('https://api.github.com/repos/mariuseduardq132/Crown-of-the-Wilds/releases?per_page=100&page='+page,{credentials:'omit',referrerPolicy:'no-referrer',priority:'low'})
   if(!response.ok)return
   const releases=await response.json()
   for(const release of releases)for(const asset of release.assets){
    if(/^Crown-Setup-.*\.exe$/i.test(asset.name))count+=asset.download_count
   }
   if(releases.length<100)break
  }
  display(count)
  localStorage.setItem(key,JSON.stringify({count,time:Date.now()}))
 }
 window.addEventListener('load',()=>refreshDownloads().catch(()=>{}),{once:true})
}
