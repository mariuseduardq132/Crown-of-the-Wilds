const {app,protocol,net,BrowserWindow,ipcMain,dialog,session,shell}=require('electron')
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const {repository,updates,autoApply}=require('./updates.cjs')
const meta=require('../package.json')
const dir=path.join(app.getPath('appData'),'CrownOfTheWilds')
fs.mkdirSync(dir,{recursive:true})
app.setPath('userData',dir)
app.setAppUserModelId('games.crownofthewilds.desktop')
protocol.registerSchemesAsPrivileged([{scheme:'wilds',privileges:{standard:true,secure:true,supportFetchAPI:true,stream:true}}])
const read=(key,d={})=>{try{return JSON.parse(fs.readFileSync(path.join(dir,key)))}catch{return d}}
const write=(k,v)=>{const p=path.join(dir,k);fs.writeFileSync(p+'.new',JSON.stringify(v));fs.renameSync(p+'.new',p)}
let win
const prefs=read('desktop.json')
if(!app.requestSingleInstanceLock())app.quit()
else app.whenReady().then(async()=>{
 protocol.handle('wilds',async req=>{
  const url=new URL(req.url)
  const p=url.pathname.slice(1)
  if(url.host!=='game'||!(/^(index\.html|game\.webmanifest|mobile\/(?:install\.js|version\.js|apple-touch-icon\.png|crown192\.png)|build\/icon\.png|(?:assets|css|js)\/[a-zA-Z0-9_./-]+)$/.test(p))||p.includes('..'))return new Response(null,{status:403})
  const response=await net.fetch(pathToFileURL(path.join(app.getAppPath(),p)).href)
  if(p!=='index.html')return response
  const headers=new Headers(response.headers)
  headers.set('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; object-src 'none'; frame-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'")
  return new Response(response.body,{status:response.status,headers})
 })
 const allowed=(wc,perm)=>perm==='fullscreen'&&!!win&&!win.isDestroyed()&&wc===win.webContents
 session.defaultSession.setPermissionCheckHandler(allowed)
 session.defaultSession.setPermissionRequestHandler((wc,perm,cb)=>cb(allowed(wc,perm)))
 win=new BrowserWindow({width:1366,height:850,minWidth:900,minHeight:600,backgroundColor:'#10171e',autoHideMenuBar:true,fullscreen:!!prefs.fullscreen,icon:path.join(app.getAppPath(),'build/icon.png'),webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:true}})
 win.removeMenu()
 const wc=win.webContents
 wc.setWindowOpenHandler(({url})=>{
  if(url==='https://buy.stripe.com/7sYcN57U6aiB0FzfKubfO00')shell.openExternal(url).catch(()=>dialog.showErrorBox('Checkout','Copy the checkout address into your browser.'))
  return {action:'deny'}
 })
 wc.on('will-navigate',e=>e.preventDefault())
 const toggle=()=>{prefs.fullscreen=!win.isFullScreen();win.setFullScreen(prefs.fullscreen);write('desktop.json',prefs)}
 wc.on('before-input-event',(e,k)=>{if(k.type==='keyDown'&&k.key==='F11'&&!k.isAutoRepeat){e.preventDefault();toggle()}})
 const yes=async(message,detail)=>(await dialog.showMessageBox(win,{type:'warning',message,detail,buttons:['Cancel','Continue'],defaultId:0,cancelId:0})).response===1
 const repo=meta.releaseRepo||prefs.repo||''
 const installed=app.isPackaged&&process.platform==='win32'
 const updater=installed?updates({up:require('electron-updater').autoUpdater,dir,version:app.getVersion(),repo,send:data=>{if(!wc.isDestroyed())wc.send('update',data)},write,confirm:v=>yes('Update to '+v+' and restart?', 'Your existing installation will be updated silently. Campaign progress and settings will be backed up.') }):null
 let closing=false
 if(updater&&meta.releaseRepo)win.on('close',async event=>{
  if(wc.isDestroyed()||wc.isCrashed())return
  if(updater.get().status==='downloading'){
   if(dialog.showMessageBoxSync(win,{message:'Update in progress',detail:'Keep the game open to finish updating, or exit and retry next time.',buttons:['Keep updating','Exit now'],cancelId:0})===0)event.preventDefault()
   return
  }
  if(updater.get().status!=='ready')return
  event.preventDefault()
  if(closing)return
  closing=true
  try{
   const snapshot=await wc.executeJavaScript("Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('wilds.')).map(k=>[k,localStorage.getItem(k)]))")
   await updater.install(snapshot,true)
  }catch{dialog.showErrorBox('Update postponed','Could not back up the profile. Try again on next launch.')}
  finally{closing=false}
  if(!win.isDestroyed()&&updater.get().status!=='installing')win.destroy()
 })
 ipcMain.handle('desktop',async(e,action,value)=>{
  if(e.sender!==wc||e.senderFrame!==wc.mainFrame)throw Error('Invalid sender')
  if(action==='fullscreen')toggle()
  if(action==='folder')await shell.openPath(dir)
  if(action==='source'&&!meta.releaseRepo&&repository(value)&&await yes('Trust github.com/'+value+'?', 'This repository will supply executable updates. Only use a repository you own and control. The game will restart.')){
   prefs.repo=value;write('desktop.json',prefs);app.relaunch();app.quit()
  }
  if(action==='check')await updater?.check()
  if(action==='autoInstall'&&meta.releaseRepo&&updater)await autoApply({win,wc,updater,next:value})
  if(action==='install')await updater?.install(value)
  if(action==='restore'&&await yes('Restore the pre-update profile?', 'The current profile will be backed up first.'))return read('before-update.json',null)
  return {...updater?.get(),version:app.getVersion(),repo,installed,locked:!!meta.releaseRepo,backup:fs.existsSync(path.join(dir,'before-update.json'))}
 })
 app.on('second-instance',()=>{if(win.isMinimized())win.restore();win.focus()})
 await win.loadURL('wilds://game/index.html')
 if(updater&&repo){updater.check();setInterval(updater.check,15*60000).unref()}
})
app.on('window-all-closed',()=>app.quit())
