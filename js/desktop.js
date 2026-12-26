if(window.crownDesktop){
 const api=window.crownDesktop
 const div=document.createElement('section')
 div.id='desktopPanel'
 div.innerHTML='<button data-id="fullscreen">Fullscreen · F11</button><button data-id="updates">Updates</button>'
 options.querySelector('h2').after(div)
 const dlg=document.createElement('dialog')
 dlg.id='updater'
 dlg.innerHTML='<h2>Game updates</h2><p></p><section><label>GitHub Releases<input placeholder="owner/repository" maxlength="140"></label><button data-id="source">Save source & restart</button></section><output role="status"></output><progress max="100"></progress><pre></pre><button data-id="check">Check for updates</button><button data-id="install">Update & restart</button><button data-id="restore">Restore backup</button><button data-id="folder">Open profile folder</button><form method="dialog"><button>Close</button></form>'
 document.body.append(dlg)
 const btn=k=>document.querySelector('[data-id="'+k+'"]')
 const mb=n=>(n/1048576).toFixed(1)+' MB'
 const profile=()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('wilds.')).map(k=>[k,localStorage.getItem(k)]))
 let config={},offered=''
 function offerUpdate(){
  const {installed,next,status}=config
  if(!installed||!next||next===offered||!['downloading','ready'].includes(status))return
  if(dlg.open){offered=next;return}
  if(home.hidden||document.hidden||document.querySelector('dialog[open]'))return
  offered=next
  dlg.classList.add('startup')
  dlg.querySelector('form button').textContent='Later'
  dlg.showModal()
 }
 let countdown
 function scheduleRestart(){
  if(countdown||!config.locked||config.status!=='ready'||!dlg.open||!dlg.classList.contains('startup'))return
  let seconds=15
  countdown=setInterval(()=>{
   if(!dlg.open||config.status!=='ready'||home.hidden){
    clearInterval(countdown);countdown=null;return
   }
   if(!document.hasFocus()||document.hidden)return
   dlg.querySelector('output').textContent='Applying update and restarting in '+seconds+'s · Later postpones until exit.'
   if(--seconds<0){
    clearInterval(countdown);countdown=null
    api.call('autoInstall',profile()).then(render)
   }
  },1000)
 }
 dlg.addEventListener('toggle',scheduleRestart)
 dlg.onclose=()=>{
  clearInterval(countdown);countdown=null
  dlg.classList.remove('startup')
  dlg.querySelector('form button').textContent='Close'
 }
 new MutationObserver(offerUpdate).observe(home,{attributes:true,attributeFilter:['hidden']})
 document.addEventListener('visibilitychange',offerUpdate)
 document.addEventListener('close',offerUpdate,true)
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
  offerUpdate()
  scheduleRestart()
  btn('updates').textContent=status==='ready'?'Update ready':status==='downloading'?'Updating '+Math.floor(percent)+'%':'Updates'
 }
 btn('updates').onclick=async()=>{render(await api.call('status'));if(!dlg.open)dlg.showModal()}
 btn('fullscreen').onclick=()=>api.call('fullscreen')
 btn('folder').onclick=()=>api.call('folder')
 btn('source').onclick=()=>{
  const value=dlg.querySelector('input').value.trim().replace(/^https:\/\/github.com\//,'').replace(/\/$/,'')
  if(!/^[a-z\d][a-z\d-]{0,38}\/[a-z\d_-][\w.-]{0,99}$/i.test(value)){dlg.querySelector('output').textContent='Enter owner/repository.';return}
  api.call('source',value)
 }
 btn('check').onclick=async()=>render(await api.call('check'))
 btn('install').onclick=()=>{api.call('install',profile())}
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
