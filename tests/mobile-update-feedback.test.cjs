const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const script=fs.readFileSync(path.join(__dirname,'../mobile/install.js'),'utf8')
function setup(){
 let note,online=true,fail=false,updates=0
 const handlers={},reg={installing:null,waiting:null,active:{},addEventListener:(k,fn)=>handlers[k]=fn,update:async()=>{updates++;if(fail)throw Error('offline')}}
 const sw={controller:{},ready:Promise.resolve(reg),register:async()=>reg,addEventListener:(k,fn)=>handlers[k]=fn}
 const nav={serviceWorker:sw,get onLine(){return online}}
 const ctx=vm.createContext({location:{protocol:'https:',reload(){}},navigator:nav,document:{createElement:()=>note={style:{},setAttribute(){},addEventListener(){}},hidden:false,querySelector:()=>null,addEventListener(){}},window:{CROWN_BUILD_VERSION:'0.33.21',addEventListener(){}},home:{hidden:false,append(){}},MutationObserver:class{observe(){}},setInterval(){},setTimeout(){}})
 vm.runInContext(script,ctx)
 return {get note(){return note},reg,get updates(){return updates},offline(){online=false},setFailure(){fail=true}}
}
async function settle(){await Promise.resolve();await Promise.resolve();await Promise.resolve()}
test('mobile menu shows its build and acknowledges a manual update check',async()=>{
 const app=setup();await settle()
 assert.match(app.note.textContent,/0\.33\.21/)
 const prior=app.updates
 await app.note.onclick()
 assert.ok(app.updates>prior)
 assert.match(app.note.textContent,/up to date/i)
})
test('manual update feedback states offline or failed without clearing saves',async()=>{
 const app=setup();await settle()
 app.offline();await app.note.onclick();assert.match(app.note.textContent,/offline/i)
 const other=setup();await settle();other.setFailure();await other.note.onclick();assert.match(other.note.textContent,/retry/i)
})
