// Runs only on a disposable GitHub Windows runner. The production feed remains
// locked; redirect the updater instance inside the test process to loopback.
const { _electron }=require('playwright')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto')
const {execFileSync}=require('node:child_process')
const delay=ms=>new Promise(r=>setTimeout(r,ms))
const from='0.33.34',to='0.33.35'
assert.equal(process.platform,'win32')
assert.equal(process.env.GITHUB_ACTIONS,'true','Run only in disposable CI')
const game=path.resolve(process.env.PACKAGED_GAME||''),runner=path.resolve(process.env.RUNNER_TEMP||'')
const scope=process.env.QA_SCOPE
if(scope){
 assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted')
 assert(['allusers','currentuser'].includes(scope))
 const target=scope==='allusers'?path.join(process.env.ProgramFiles,'Crown of the Wilds'):path.join(runner,'WildsLauncherQA')
 assert.equal(game,path.join(target,'Crown of the Wilds.exe'))
}else assert(game.toLowerCase().startsWith(runner.toLowerCase()+path.sep)&&path.basename(game)==='Crown of the Wilds.exe')
const release=path.resolve(process.env.TEST_RELEASE_DIR||'')
assert(release.toLowerCase().startsWith(runner.toLowerCase()+path.sep))
const installer='Crown-Setup-'+to+'-x64.exe',manifest=fs.readFileSync(path.join(release,'latest.yml'),'utf8')
assert(manifest.includes('version: '+to))
const digest=crypto.createHash('sha512').update(fs.readFileSync(path.join(release,installer))).digest('base64')
assert.deepEqual([...manifest.matchAll(/sha512: (\S+)/g)].map(m=>m[1]),[digest,digest])
const files=new Set(['latest.yml',installer,installer+'.blockmap','Crown-Setup-'+from+'-x64.exe.blockmap'])
const requests=[]
const server=http.createServer((req,res)=>{
 let name;try{name=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname).slice(1)}catch{return res.writeHead(400).end()}
 if(!files.has(name)||!['GET','HEAD'].includes(req.method))return res.writeHead(404).end()
 const file=path.join(release,name);if(!fs.existsSync(file))return res.writeHead(404).end()
 const size=fs.statSync(file).size;let start=0,end=size-1,status=200
 if(req.headers.range){const match=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);if(!match)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();start=+match[1];end=match[2]?Math.min(+match[2],size-1):size-1;if(!Number.isSafeInteger(start)||start<0||start>end)return res.writeHead(416,{'Content-Range':'bytes */'+size}).end();status=206}
 const headers={'Content-Type':name.endsWith('.yml')?'text/yaml':'application/octet-stream','Content-Length':end-start+1,'Accept-Ranges':'bytes'}
 if(status===206)headers['Content-Range']='bytes '+start+'-'+end+'/'+size
 requests.push({name,method:req.method,status,bytes:end-start+1})
 res.writeHead(status,headers)
 if(req.method==='HEAD')return res.end()
 fs.createReadStream(file,{start,end}).pipe(res)
})
function ps(script){return execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',script],{env:{...process.env,CROWN_QA_GAME:game},encoding:'utf8',timeout:20000}).trim()}
function verifyScope(version){
 if(!scope)return
 const registration=ps(String.raw`
 foreach($h in 'HKLM','HKCU'){
  foreach($key in 'Software\Microsoft\Windows\CurrentVersion\Uninstall','Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall'){
   Get-ItemProperty -Path ("$($h):\$key\*") -ErrorAction SilentlyContinue |
    Where-Object { $_.DisplayName -like 'Crown of the Wilds*' } |
    ForEach-Object { "$h $($_.DisplayVersion)" }
  }
 }
 exit 0`)
 assert.equal(registration,(scope==='allusers'?'HKLM':'HKCU')+' '+version)
 console.log('PASS install scope',registration,game)
}
const running=()=>ps("Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -eq $env:CROWN_QA_GAME -and $_.CommandLine -notmatch '--type=' } | ForEach-Object { $_.ProcessId }").split(/\s+/).filter(Boolean).map(Number)
const installedVersion=()=>ps("(Get-Item -LiteralPath $env:CROWN_QA_GAME).VersionInfo.ProductVersion")
async function waitUntil(check,ms=180000){
 const deadline=Date.now()+ms;let last
 while(Date.now()<deadline){try{if(await check())return}catch(e){last=e}await delay(1000)}
 throw Error('Timed out waiting for installed update'+(last?': '+last.message:''))
}
// Playwright waitForFunction checks the returned value's truthiness before
// awaiting a Promise. Poll awaited IPC results in the test process instead.
async function waitForStatus(w,accepted,ms){
 const deadline=Date.now()+ms;let status,last
 while(Date.now()<deadline){
  status=await w.evaluate(()=>window.crownDesktop.call('status'))
  if(status.status!==last){console.log('QA updater status:',status.status,status.next||'');last=status.status}
  if(accepted.includes(status.status))return status
  if(status.status==='failed')throw Error('Updater failed: '+status.error)
  await delay(250)
 }
 throw Error('Timed out waiting for '+accepted.join('/')+'; last status '+JSON.stringify(status))
}
;(async()=>{
 let app,profilePath,failed=false,phase='start loopback server'
 const mark=s=>{phase=s;console.log('QA phase:',s)}
 const watchdog=setTimeout(()=>{console.error('QA watchdog: timed out at',phase);process.exit(1)},8*60000)
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  const url='http://127.0.0.1:'+server.address().port+'/'
  verifyScope(from)
  mark('launch installed fixture')
  app=await _electron.launch({executablePath:game,timeout:60000})
  mark('wait for initial window and home')
  const w=await app.firstWindow({timeout:60000});w.setDefaultTimeout(20000);await w.waitForSelector('#start')
  assert.equal(await w.evaluate(()=>window.CROWN_BUILD_VERSION),from)
  // Wait for the ordinary boot check to finish, then intercept only this test's
  // update provider. The executable's own locked production settings are intact.
  mark('wait for ordinary boot check')
  await waitForStatus(w,['current','failed'],90000)
  mark('set loopback test feed and dialog handler')
  profilePath=await app.evaluate(({app,dialog},url)=>{
   const req=process.getBuiltinModule('module').createRequire(app.getAppPath()+'/desktop/main.cjs')
   const up=req('electron-updater').autoUpdater,original=up.setFeedURL.bind(up)
   // Observe the real NSIS launch without changing its executable or flags.
   if(process.env.QA_SCOPE){
    const spawn=up.spawnLog.bind(up)
    up.spawnLog=(file,args,...rest)=>{
     if(args.includes('--updated')){
      const flags=['--updated','/S','--force-run'].filter(flag=>args.includes(flag))
      process.getBuiltinModule('fs').writeFileSync(process.env.TEST_RELEASE_DIR+'/flags.json',JSON.stringify(flags))
     }
     return spawn(file,args,...rest)
    }
   }
   globalThis.qaVerifiedDownload=null
   up.setFeedURL=()=>original({provider:'generic',url,useMultipleRangeRequest:false})
   up.on('update-downloaded',info=>{globalThis.qaVerifiedDownload={version:info.version,file:info.downloadedFile}})
   const message=dialog.showMessageBox.bind(dialog)
   dialog.showMessageBox=(win,options)=>options?.message?.startsWith('Update to ')?Promise.resolve({response:1}):message(win,options)
   return app.getPath('userData')
  },url)
  mark('save disposable profile marker')
  await w.evaluate(()=>localStorage.setItem('wilds.qa.silent-update','preserved'))
  mark('open Settings and Updates')
  await w.click('nav button:has-text("Settings")')
  await w.click('[data-id="updates"]')
  mark('check loopback update')
  await w.click('#updater [data-id="check"]')
  mark('wait for verified download')
  await waitForStatus(w,['ready'],180000)
  // A differential download can reuse verified bytes; prove the actual event's
  // installer is byte-identical to the unpublished fixture, not merely that the
  // UI reported ready or that a particular HTTP request happened.
  const status=await w.evaluate(()=>window.crownDesktop.call('status'))
  assert.equal(status.status,'ready','Updater must finish download before install')
  console.log('QA download metadata',JSON.stringify({status:status.status,next:status.next,total:status.total,requests}))
  const downloaded=await app.evaluate(()=>{
   const info=globalThis.qaVerifiedDownload
   if(!info?.file)return null
   const fs=process.getBuiltinModule('fs'),crypto=process.getBuiltinModule('crypto')
   return {version:info.version,size:fs.statSync(info.file).size,sha512:crypto.createHash('sha512').update(fs.readFileSync(info.file)).digest('base64')}
  })
  console.log('QA actual downloaded installer',JSON.stringify(downloaded))
  assert.equal(status.next,to,'Wrong update version')
  assert(requests.some(r=>r.name==='latest.yml'&&r.method==='GET'),'Loopback fixture metadata was not fetched')
  assert.deepEqual(downloaded,{version:to,size:fs.statSync(path.join(release,installer)).size,sha512:digest},'Actual updater artifact differs from the verified fixture')
  const oldPid=app.process().pid
  const exit=new Promise(resolve=>app.process().once('exit',resolve))
  mark('foreground safe main menu, automatic countdown')
  await w.bringToFront()
  await app.evaluate(({BrowserWindow})=>{const win=BrowserWindow.getAllWindows()[0];win.show();if(win.isMinimized())win.restore();win.focus()})
  await w.waitForFunction(()=>!document.hidden&&document.hasFocus()&&!home.hidden&&game.hidden&&document.querySelector('#updater output').textContent.includes('Applying update and restarting in'),{},{timeout:20000})
  // No click on either Update & restart or the setup program. At the end
  // of the real foreground countdown the launcher must update the same
  // custom installation path silently and relaunch the game by itself.
  mark('wait for automatic old process exit')
  await Promise.race([exit,delay(45000).then(()=>{throw Error('Old app did not exit after update')} )])
  app=null
  mark('wait for same path update and automatic restart')
  if(scope){
   assert.deepEqual(JSON.parse(fs.readFileSync(path.join(release,'flags.json'),'utf8')),['--updated','/S','--force-run'])
   console.log('PASS observed silent NSIS invocation')
  }
  await waitUntil(()=>installedVersion().startsWith(to)&&running().some(pid=>pid!==oldPid)&&!fs.existsSync(path.join(profilePath,'pending.json')))
  assert.equal(JSON.parse(fs.readFileSync(path.join(profilePath,'before-update.json'),'utf8'))['wilds.qa.silent-update'],'preserved')
  verifyScope(to)
  console.log('PASS real updater applied automatically and silently at same path and restarted without install click',from,to)
  // Close the restarted CI instance by its exact test executable path, then
  // re-open under Playwright to inspect the actual retained browser profile.
  mark('close restarted disposable process')
  ps("Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -eq $env:CROWN_QA_GAME } | ForEach-Object { Stop-Process -Id $_.ProcessId -ErrorAction SilentlyContinue }")
  await waitUntil(()=>running().length===0,30000)
  app=await _electron.launch({executablePath:game,timeout:60000})
  mark('read restarted profile')
  const after=await app.firstWindow({timeout:60000});await after.waitForSelector('#start')
  assert.equal(await after.evaluate(()=>window.CROWN_BUILD_VERSION),to)
  assert.equal(await after.evaluate(()=>localStorage.getItem('wilds.qa.silent-update')),'preserved')
  assert.equal(await app.evaluate(({app})=>app.getPath('userData')),profilePath)
  console.log('PASS profile retained; network requests',JSON.stringify(requests))
 }catch(e){
  failed=true;console.error('QA failed at',phase, e);throw e
 }finally{
  console.log('QA cleanup');server.closeAllConnections();server.close()
  if(app&&failed){app.process().kill()}
  else if(app){try{await Promise.race([app.close(),delay(10000).then(()=>{throw Error('QA app close timed out')})])}catch(e){console.error(e);app.process().kill();throw e}}
  clearTimeout(watchdog)
 }
})().catch(e=>{console.error(e);process.exit(1)})
