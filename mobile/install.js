if(["https:","http:"].includes(location.protocol)&&'serviceWorker' in navigator){
 const note=document.createElement('small')
 note.style.cssText='position:absolute;bottom:5px;left:8px;color:#ffe9af;background:#211509de;border-radius:6px;padding:4px 8px;font:12px Georgia'
 const build=window.CROWN_BUILD_VERSION
 const status=label=>{note.textContent=label+(build?' · v'+build:'')}
 status('Saving for offline play…')
 note.setAttribute('role','button');note.setAttribute('aria-live','polite');note.tabIndex=0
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
  let checking=null
  async function check(manual=false){
   if(document.hidden)return
   if(!navigator.onLine){if(manual)status('Offline · Retry when online');return}
   if(reg.waiting){activate();return}
   if(reg.installing){if(manual)status('Updating game…');return}
   if(manual)status('Checking for updates…')
   if(!checking)checking=reg.update()
   try{
    await checking
    if(reg.waiting)activate()
    else if(reg.installing)watch()
    else if(manual)status('Up to date · Offline ready')
   }catch{if(manual)status('Update check failed · Retry when online')}
   finally{checking=null}
  }
  function activate(){
   if(!reg.waiting||!reg.active)return
   status('Applying update…')
   reg.waiting.postMessage('activate-update')
  }
  function watch(){
   const worker=reg.installing
   if(!worker)return
   if(reg.active)status('Updating game…')
   worker.addEventListener('statechange',()=>{
    if(worker.state==='redundant')status('Update failed · Retry when online')
    if(worker.state==='installed')activate()
   })
  }
  reg.addEventListener('updatefound',watch)
  watch()
  activate()
  sw.ready.then(()=>{if(!reg.installing&&!reg.waiting)status('Offline ready')})
  document.addEventListener('visibilitychange',()=>{refresh();check()})
  window.addEventListener('online',()=>check())
  window.addEventListener('pageshow',e=>{if(e.persisted)check()})
  setInterval(()=>check(),5*60*1000)
  note.style.cursor='pointer'
  note.title='Check for updates'
  note.onclick=()=>check(true)
  note.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();check(true)}})
  check()
 }).catch(()=>{status('Online only')})
}
