const fs=require('node:fs'),path=require('node:path')
function repository(value){
 return typeof value==='string' && /^[a-z\d][a-z\d-]{0,38}\/[a-z\d_-][\w.-]{0,99}$/i.test(value)
}
function describe(info){
 const files=info.files
 if(!Array.isArray(files)||files.length!==1)throw Error('Expected one Windows installer')
 const [f]=files
 if(typeof f?.url!=='string'||!/^[-a-z0-9_][a-z0-9._-]*\.exe$/i.test(f.url))throw Error('Invalid installer filename')
 if(!Number.isSafeInteger(f.size)||f.size<=0||typeof f.sha512!=='string'||
    f.sha512.length!==88||Buffer.from(f.sha512,'base64').length!==64||
    Buffer.from(f.sha512,'base64').toString('base64')!==f.sha512)throw Error('Invalid installer checksum or size')
 const notes=Array.isArray(info.releaseNotes)?info.releaseNotes.map(n=>n.note).join('\n'):info.releaseNotes
 return {next:info.version,total:f.size,notes:String(notes||'No release notes supplied.').replace(/<[^>]*>/g,' ').slice(0,8000)}
}
function updates({up,dir,version,repo,send,write,confirm}){
 const pending=path.join(dir,'pending.json')
 let state={version,repo,status:'idle'},busy=false
 if(fs.existsSync(pending)){
  try{
   const old=JSON.parse(fs.readFileSync(pending))
   if(typeof old?.version!=='string'||typeof old?.next!=='string')throw Error('Invalid update marker')
   if(old.version===version)state={...state,status:'failed',error:'The previous update did not finish. You can retry. Your profile backup was kept.'}
   else fs.unlinkSync(pending)
  }catch{
   // An interrupted marker write must never stop the already-installed game
   // from opening. Keep the marker and backup until a successful retry.
   state={...state,status:'failed',error:'The previous update status could not be read. You can retry. Your profile backup was kept.'}
  }
 }
 const show=data=>{state={...state,...data};send(state)}
 const fail=e=>show({status:'failed',error:String(e.message||e).slice(0,500)})
 up.autoDownload=false;up.autoInstallOnAppQuit=false;up.allowPrerelease=false;up.allowDowngrade=false;up.disableDifferentialDownload=false
 up.on('error',fail)
 up.on('download-progress',p=>{if(state.status==='downloading')show({status:'downloading',percent:p.percent,speed:p.bytesPerSecond,bytes:p.transferred,transferTotal:p.total})})
 async function check(){
  if(!repo||busy||['ready','installing'].includes(state.status))return state
  busy=true
  try{
   show({status:'checking',error:'',notes:'',next:'',total:0,transferTotal:0,percent:0,bytes:0,speed:0})
   const [owner,name]=repo.split('/')
   up.setFeedURL({provider:'github',owner,repo:name})
   let result
   try{result=await up.checkForUpdates()}
   catch(e){
    // Published stable releases also expose latest.yml without Atom or API calls.
    if(!repository(repo))throw e
    up.setFeedURL({provider:'generic',url:'https://github.com/'+repo+'/releases/latest/download/',useMultipleRangeRequest:false})
    result=await up.checkForUpdates()
   }
   if(!result)throw Error('Updates require an installed Windows build.')
   if(!result.isUpdateAvailable)show({status:'current'})
   else{
    show({...describe(result.updateInfo),status:'downloading'})
    await up.downloadUpdate()
    show({status:'ready',percent:100,speed:0})
   }
  }catch(e){fail(e)}finally{busy=false}
  return state
 }
 async function install(profile,onExit=false,automatic=false){
  if(busy||state.status!=='ready')return
  busy=true
  try{
   if(!automatic&&!onExit&&!await confirm(state.next))return
   if(!profile||typeof profile!=='object'||!Object.keys(profile).every(k=>k.startsWith('wilds.')))throw Error('Backup failed')
   write('before-update.json',profile)
   write('pending.json',{version,next:state.next})
   show({status:'installing'})
   // All verified updates apply silently to the existing installation; the
   // manual button still requires confirmation and only restarts after backup.
   up.quitAndInstall(true,!onExit)
  }catch(e){fail(e)}finally{busy=false}
 }
 return {check,install,get:()=>state}
}
// Recheck the real window and screen at the privileged boundary. Do not
// trust a stale countdown event from another screen or a hidden window.
async function autoApply({win,wc,updater,next}){
 const foreground=()=>!win.isDestroyed()&&!wc.isDestroyed()&&win.isVisible()&&!win.isMinimized()&&win.isFocused()
 const ready=()=>updater.get().status==='ready'&&typeof next==='string'&&next===updater.get().next
 if(!ready()||!foreground())return
 const snapshot=await wc.executeJavaScript(`(()=>{
  const h=document.getElementById('home'),g=document.getElementById('game'),d=document.getElementById('updater')
  if(!h||h.hidden||h.inert||!g?.hidden||!d?.open||document.hidden||!document.hasFocus()||[...document.querySelectorAll('dialog[open]')].some(e=>e!==d))return null
  return Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('wilds.')).map(k=>[k,localStorage.getItem(k)]))
 })()`)
 if(snapshot&&foreground()&&ready())await updater.install(snapshot,false,true)
}
module.exports={repository,describe,updates,autoApply}
