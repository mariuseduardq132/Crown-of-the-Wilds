const test=require('node:test'),assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),os=require('node:os')
const {EventEmitter}=require('node:events')
const {updates,repository}=require('../desktop/updates.cjs')
const fixture=()=>{
 const up=new EventEmitter(),dir=fs.mkdtempSync(path.join(os.tmpdir(),'crown-')),events=[]
 const info={version:'0.16.0',releaseNotes:'<p>New maps</p>',files:[{url:'Crown.exe',size:256,sha512:Buffer.alloc(64).toString('base64')}]}
 up.setFeedURL=opts=>assert.equal(opts.repo,'wilds')
 up.checkForUpdates=async()=>({isUpdateAvailable:true,updateInfo:info})
 up.downloadUpdate=async()=>up.emit('download-progress',{percent:50,bytesPerSecond:42,total:128,transferred:64})
 up.quitAndInstall=()=>{up.launched=true}
 const start=(confirm=async()=>true)=>updates({up,dir,version:'0.15.0',repo:'games/wilds',send:s=>events.push(s),write:(key,v)=>fs.writeFileSync(path.join(dir,key),JSON.stringify(v)),confirm})
 return {up,dir,info,start,events}
}
test('source validation',()=>{assert(repository('games/wilds'));for(const bad of ['a','../bad','file:///exe','a/b?c'])assert(!repository(bad))})
test('differential progress, backup and interrupted install',async()=>{
 const {up,dir,start,events}=fixture(),u=start()
 await u.check()
 assert.equal(up.disableDifferentialDownload,false)
 assert(events.some(e=>e.speed===42&&e.transferTotal===128&&e.total===256))
 assert.equal(u.get().notes.trim(),'New maps')
 await u.install({'wilds.quest0':'5'})
 assert(up.launched)
 assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'before-update.json')))['wilds.quest0'],'5')
 assert.equal(start().get().status,'failed')
})
test('missing checksum, failed download, retry and no new version',async()=>{
 const {up,info,start}=fixture(),u=start(),original=info.files[0].sha512
 info.files[0].sha512=''
 assert.equal((await u.check()).status,'failed')
 info.files[0].sha512=original
 up.downloadUpdate=async()=>{throw Error('checksum mismatch')}
 assert.equal((await u.check()).status,'failed')
 await u.install({});assert(!up.launched)
 up.checkForUpdates=async()=>({isUpdateAvailable:false})
 assert.equal((await u.check()).status,'current')
})
test('normal exit installs silently after backup without restarting',async()=>{
 const {up,dir,start}=fixture(),u=start()
 let args
 up.quitAndInstall=(...a)=>{args=a}
 await u.install({},true)
 assert.equal(args,undefined)
 await u.check()
 await u.install({'wilds.quest0':'7'},true)
 assert.deepEqual(args,[true,false])
 assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'before-update.json')))['wilds.quest0'],'7')
})
test('feed failure uses stable release manifest and automatic restart backs up first',async()=>{
 const {up,dir,start,info}=fixture(),u=start()
 let feed,args
 up.setFeedURL=f=>feed=f
 up.checkForUpdates=async()=>{
  if(feed.provider==='github')throw Error('Feed unavailable')
  return {isUpdateAvailable:true,updateInfo:info}
 }
 up.quitAndInstall=(...a)=>{args=a}
 assert.equal((await u.check()).status,'ready')
 assert.equal(feed.url,'https://github.com/games/wilds/releases/latest/download/')
 await u.install({'wilds.quest0':'2'},false,true)
 assert.deepEqual(args,[true,true])
 assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'before-update.json')))['wilds.quest0'],'2')
})
test('release metadata selects one local installer with canonical digest and safe size',()=>{
 const {describe}=require('../desktop/updates.cjs')
 const file={url:'Crown-Setup-0.33.31-x64.exe',size:159256340,sha512:Buffer.alloc(64,1).toString('base64')}
 const valid={version:'0.33.31',files:[file]}
 assert.equal(describe(valid).total,file.size)
 for(const overrides of [{size:0},{size:1.5},{size:'42'},{size:Number.MAX_SAFE_INTEGER+1},{sha512:file.sha512+'!'},{sha512:null},{url:'https://example.invalid/example.exe'},{url:'../other.exe'}]){
  assert.throws(()=>describe({...valid,files:[{...file,...overrides}]}))
 }
 assert.throws(()=>describe({...valid,files:[file,file]}))
})
test('metadata rejection happens before download',async()=>{
 const {up,info,start}=fixture()
 let downloads=0
 up.downloadUpdate=async()=>{downloads++}
 info.files[0].size=-1
 assert.equal((await start().check()).status,'failed')
 assert.equal(downloads,0)
})
test('0.33.31 to 0.33.32 follows the staged update and backup flow',async()=>{
 const {up,info,dir}=fixture()
 info.version='0.33.32'
 info.files[0].url='Crown-Setup-0.33.32-x64.exe'
 const write=(name,data)=>fs.writeFileSync(path.join(dir,name),JSON.stringify(data))
 const u=updates({up,dir,version:'0.33.31',repo:'games/wilds',write,send:()=>{},confirm:async()=>true})
 assert.equal((await u.check()).status,'ready')
 assert.equal(u.get().next,info.version)
 assert(!up.launched)
 const marker={'wilds.fixture':'synthetic'}
 await u.install(marker,true)
 assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'before-update.json'))),marker)
 assert(up.launched)
})

test('manual update confirmation applies silently in place and relaunches, rather than opening setup wizard',async()=>{
 const {up,dir,start}=fixture(),u=start()
 let args
 up.quitAndInstall=(...a)=>{args=a}
 await u.check()
 await u.install({'wilds.quest0':'9'})
 assert.deepEqual(args,[true,true])
 assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'before-update.json')))['wilds.quest0'],'9')
 assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'pending.json'))),{version:'0.15.0',next:'0.16.0'})
})
test('late progress and scheduled checks cannot overwrite an applying update',async()=>{
 const {up,start}=fixture(),u=start();let checks=0
 up.checkForUpdates=async()=>{checks++;return {isUpdateAvailable:true,updateInfo:{version:'0.16.0',files:[{url:'Crown.exe',size:256,sha512:Buffer.alloc(64).toString('base64')}]}}}
 await u.check();await u.install({'wilds.quest0':'1'})
 up.emit('download-progress',{percent:99,bytesPerSecond:42,total:256,transferred:250})
 assert.equal(u.get().status,'installing')
 await u.check();assert.equal(checks,1);assert.equal(u.get().status,'installing')
})
test('malformed pending marker leaves profile backup intact and starts with recoverable failure, not a startup crash',async()=>{
 const {dir,start}=fixture()
 fs.writeFileSync(path.join(dir,'before-update.json'),JSON.stringify({'wilds.quest0':'7'}))
 fs.writeFileSync(path.join(dir,'pending.json'),'{incomplete')
 const u=start();assert.equal(u.get().status,'failed')
 assert.equal(JSON.parse(fs.readFileSync(path.join(dir,'before-update.json')))['wilds.quest0'],'7')
 assert.equal(fs.readFileSync(path.join(dir,'pending.json'),'utf8'),'{incomplete')
 assert.equal((await u.check()).status,'ready')
})
test('each new update check resets previous differential transfer total before download',async()=>{
 const {up,start}=fixture(),u=start()
 await u.check()
 // The old release failed after a partial transfer, so a new check must not show its stale size.
 up.emit('error',new Error('Network failed'))
 up.downloadUpdate=async()=>{assert.equal(u.get().transferTotal,0)}
 assert.equal((await u.check()).status,'ready')
})

test('cancelled manual update does not write backup or invoke installer',async()=>{
 const {up,dir,start}=fixture(),u=start(async()=>false)
 await u.check();await u.install({'wilds.quest0':'9'})
 assert.equal(u.get().status,'ready');assert(!up.launched)
 assert(!fs.existsSync(path.join(dir,'before-update.json')))
 assert(!fs.existsSync(path.join(dir,'pending.json')))
})
test('unwritable backup prevents even a silent installation',async()=>{
 const {up,dir}=fixture(),u=updates({up,dir,version:'0.15.0',repo:'games/wilds',send:()=>{},write:()=>{throw Error('Disk full')},confirm:async()=>true})
 await u.check();await u.install({'wilds.quest0':'9'})
 assert.equal(u.get().status,'failed');assert(!up.launched)
 assert.match(u.get().error,/Disk full/)
})

test('automatic IPC checks exact ready version and foreground before backing up',async()=>{
 const {autoApply}=require('../desktop/updates.cjs'),{up,dir,start}=fixture(),u=start()
 let focused=true,visible=true,minimized=false,screenSafe=true,reads=0,args
 up.quitAndInstall=(...a)=>{args=a}
 const win={isDestroyed:()=>false,isVisible:()=>visible,isMinimized:()=>minimized,isFocused:()=>focused}
 const wc={isDestroyed:()=>false,executeJavaScript:async()=>{reads++;return screenSafe?{'wilds.quest0':'3'}:null}}
 const apply=next=>autoApply({win,wc,updater:u,next})
 await apply('0.16.0');assert.equal(reads,0)
 await u.check()
 await apply('0.16.1');assert.equal(reads,0)
 focused=false;await apply('0.16.0');assert.equal(reads,0)
 focused=true;visible=false;await apply('0.16.0');assert.equal(reads,0)
 visible=true;minimized=true;await apply('0.16.0');assert.equal(reads,0)
 minimized=false;screenSafe=false;await apply('0.16.0');assert.equal(reads,1);assert.equal(args,undefined)
 assert(!fs.existsSync(path.join(dir,'before-update.json')))
 screenSafe=true;await apply('0.16.0');assert.deepEqual(args,[true,true]);assert.equal(reads,2)
 assert.deepEqual(JSON.parse(fs.readFileSync(path.join(dir,'before-update.json'))),{'wilds.quest0':'3'})
})
test('automatic IPC declines when focus is lost during renderer snapshot',async()=>{
 const {autoApply}=require('../desktop/updates.cjs')
 let focused=true,installs=0
 const win={isDestroyed:()=>false,isVisible:()=>true,isMinimized:()=>false,isFocused:()=>focused}
 const wc={isDestroyed:()=>false,executeJavaScript:async()=>{focused=false;return {'wilds.quest0':'1'}}}
 const updater={get:()=>({status:'ready',next:'0.16.0'}),install:()=>installs++}
 await autoApply({win,wc,updater,next:'0.16.0'});assert.equal(installs,0)
})
