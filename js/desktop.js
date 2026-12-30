if(window.crownDesktop){
 const api=window.crownDesktop
 const div=document.createElement('section')
 div.id='desktopPanel'
 div.innerHTML='<button data-id="fullscreen">Fullscreen · F11</button><button data-id="updates">Updates</button>'
 options.querySelector('#languageSetting').after(div)
 const dlg=document.createElement('dialog')
 dlg.id='updater'
 dlg.innerHTML='<h2>Game updates</h2><p></p><section><label>GitHub Releases<input placeholder="owner/repository" maxlength="140"></label><button data-id="source">Save source & restart</button></section><output role="status"></output><progress max="100"></progress><pre></pre><button data-id="check">Check for updates</button><button data-id="install">Update & restart</button><button data-id="restore">Restore backup</button><button data-id="folder">Open profile folder</button><form method="dialog"><button>Close</button></form>'
 document.body.append(dlg)
 const btn=k=>document.querySelector('[data-id="'+k+'"]')
 const mb=n=>(n/1048576).toFixed(1)+' MB'
 const profile=()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('wilds.')).map(k=>[k,localStorage.getItem(k)]))
 let config={},deferred='',countdown=null,seconds=15,applying=false,returnToSettings=false
 // Only the foreground main menu is a safe place to restart without a click.
 // A user returning from a battle or another modal gets a fresh countdown.
 const safeMenu=()=>!home.hidden&&!home.inert&&game.hidden&&!document.hidden&&document.hasFocus()&&
  [...document.querySelectorAll('dialog[open]')].every(e=>e===dlg)
 function ready(){return config.installed&&config.locked&&config.status==='ready'&&!!config.next}
 function stopCountdown(){
  if(countdown!==null)clearInterval(countdown)
  countdown=null;seconds=15
 }
 function countdownText(){dlg.querySelector('output').textContent='Applying update and restarting in '+seconds+'s · Later postpones until exit.'}
 async function tickRestart(){
  if(!ready()||!dlg.open||!safeMenu()||deferred===config.next){stopCountdown();syncRestart();return}
  if(--seconds>0){countdownText();return}
  stopCountdown();applying=true
  try{render(await api.call('autoInstall',config.next))}
  catch{dlg.querySelector('output').textContent='Update postponed. You can apply it on exit.';deferred=config.next}
  finally{applying=false;syncRestart()}
 }
 function syncRestart(){
  // The optional manual shortcut remains available only on a safe screen.
  btn('install').disabled=!safeMenu()||applying
  if(!ready()||!safeMenu()||deferred===config.next||applying){
   stopCountdown()
   if(ready()&&dlg.open&&!applying)dlg.querySelector('output').textContent='Verified · Updates in place on exit. No setup wizard.'
   return
  }
  if(!dlg.open){
   dlg.classList.add('startup');dlg.querySelector('form button').textContent='Later'
   dlg.showModal()
  }
  // A manually opened Updates dialog also gets the countdown. Unlike the
  // previous offered flag, a download announced during a battle is not lost.
  dlg.classList.add('startup');dlg.querySelector('form button').textContent='Later'
  if(countdown===null){seconds=15;countdownText();countdown=setInterval(tickRestart,1000)}
 }
 const postpone=()=>{if(dlg.classList.contains('startup')&&ready()){deferred=config.next;stopCountdown()}}
 dlg.addEventListener('cancel',postpone)
 dlg.querySelector('form button').addEventListener('click',postpone)
 dlg.onclose=()=>{
  // The close event is queued; a newer release may already have reopened it.
  if(dlg.open)return
  stopCountdown();dlg.classList.remove('startup')
  dlg.querySelector('form button').textContent='Close'
  if(returnToSettings){
   returnToSettings=false
   if(!home.hidden&&game.hidden&&!options.open)options.showModal()
  }
  syncRestart()
 }
 // React to screen changes, modal closure, and foreground state, not just
 // network progress. Lost focus/visibility cancels and resets the timer.
 const observer=new MutationObserver(syncRestart)
 for(const el of [home,game])observer.observe(el,{attributes:true,attributeFilter:['hidden','inert']})
 document.addEventListener('visibilitychange',syncRestart)
 document.addEventListener('close',e=>{if(e.target!==dlg)syncRestart()},true)
 document.addEventListener('toggle',e=>{if(e.target!==dlg||dlg.open)syncRestart()},true)
 window.addEventListener('focus',syncRestart)
 window.addEventListener('blur',stopCountdown)
 function render(s){
  config={...config,...s}
  const {version,repo,status,next,total,transferTotal,speed,percent,bytes,error,notes,locked,installed,backup}=config
  dlg.querySelector('p').textContent='Version '+version+' · '+(repo||'No release source configured')
  dlg.querySelector('section').hidden=!!locked
  btn('check').disabled=!repo||!installed||['checking','downloading','installing','ready'].includes(status)
  btn('install').hidden=status!=='ready'
  btn('restore').hidden=!backup
  const bar=dlg.querySelector('progress')
  bar.hidden=status!=='downloading';bar.value=percent||0
  dlg.querySelector('output').textContent=!installed?'Updates require the Windows installation.':!repo?'Offline mode. Add your own trusted repository to enable updates.':({checking:'Checking GitHub Releases…',current:'You have the latest version.',ready:locked?'Verified · Updates in place on exit. No setup wizard.':'Verified · Update in place and restart.',failed:'Update failed. '+error,downloading:Math.floor(percent)+'% · '+mb(bytes)+' / '+mb(transferTotal||total)+' · '+mb(speed)+'/s',installing:'Updating your existing installation…'})[status]||'Automatic checks enabled.'
  dlg.querySelector('pre').textContent=next?'Version '+next+' · Package '+mb(total)+'\n'+(transferTotal>0&&transferTotal<total?'Differential transfer: '+mb(transferTotal)+'\n':'')+notes:''
  dlg.querySelector('h2').textContent=next&&['downloading','ready'].includes(status)?'Update available · '+next:'Game updates'
  syncRestart()
  btn('updates').textContent=status==='ready'?'Update ready':status==='downloading'?'Updating '+Math.floor(percent)+'%':'Updates'
 }
 btn('updates').onclick=async()=>{
  // When opened from home Settings, return to that same safe menu rather
  // than nesting modals and indefinitely blocking an automatic update.
  if(!home.hidden&&game.hidden&&options.open){returnToSettings=true;options.close()}
  render(await api.call('status'));if(!dlg.open)dlg.showModal();syncRestart()
 }
 btn('fullscreen').onclick=()=>api.call('fullscreen')
 btn('folder').onclick=()=>api.call('folder')
 btn('source').onclick=()=>{
  const value=dlg.querySelector('input').value.trim().replace(/^https:\/\/github.com\//,'').replace(/\/$/,'')
  if(!/^[a-z\d][a-z\d-]{0,38}\/[a-z\d_-][\w.-]{0,99}$/i.test(value)){dlg.querySelector('output').textContent='Enter owner/repository.';return}
  api.call('source',value)
 }
 btn('check').onclick=async()=>render(await api.call('check'))
 btn('install').onclick=()=>{if(safeMenu()&&!applying){stopCountdown();deferred=config.next;api.call('install',profile()).then(render)}}
 btn('restore').onclick=async()=>{
  const prior=await api.call('restore')
  if(!prior||prior.version)return
  run=false
  const current=profile()
  localStorage.setItem('rollback-profile',JSON.stringify(current))
  for(const k of Object.keys(current))localStorage.removeItem(k)
  for(const [k,v] of Object.entries(prior))if(k.startsWith('wilds.'))localStorage.setItem(k,v)
  location.reload()
 }
 for(const e of [difficulty,fog]){
  const key='wilds.desktop.'+e.id
  const prop=e.type==='checkbox'?'checked':'value'
  if(localStorage.getItem(key)!=null)e[prop]=JSON.parse(localStorage.getItem(key))
  e.addEventListener('change',()=>localStorage.setItem(key,JSON.stringify(e[prop])))
 }
 api.onUpdate(render);api.call('status').then(render)
}
