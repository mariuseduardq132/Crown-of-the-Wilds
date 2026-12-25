if(["https:","http:"].includes(location.protocol)&&'serviceWorker' in navigator){
 const note=document.createElement('small')
 note.style.cssText='position:absolute;bottom:5px;left:8px;color:#ffe9af;background:#211509de;border-radius:6px;padding:4px 8px;font:12px Georgia'
 note.textContent='Saving for offline play…'
 home.append(note)
 navigator.serviceWorker.register('./sw.js').then(reg=>{
 const ready=()=>{note.textContent='Offline ready'}
 const worker=reg.installing
 if(worker)worker.addEventListener('statechange',()=>{
 if(worker.state==='redundant')note.textContent='Offline download failed · Reload to retry'
 if(worker.state==='installed'&&reg.active)note.textContent='Update ready · Close and reopen'
 })
 navigator.serviceWorker.ready.then(ready)
 }).catch(()=>{note.textContent='Online only'})
}
