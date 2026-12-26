const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto')
const worker=fs.readFileSync(require('node:path').join(__dirname,'../mobile/sw.js'),'utf8')
const digest=s=>crypto.createHash('sha256').update(s).digest('hex')
const scope='https://example.test/game/'
async function simulate(previous,network,expected){
 const store=new Map(),old=new Map(Object.entries(previous).map(([k,v])=>[scope+k,new Response(v)]))
 let requests=[],skipped=false
 const cache=map=>({match:async r=>map.get(typeof r==='string'?new URL(r,scope).href:r.url)?.clone(),put:async(r,v)=>map.set(r.url||r,v.clone()),addAll:async rs=>{for(const r of rs){requests.push(r.url);map.set(r.url,new Response(network[r.url.slice(scope.length)]))}}})
 const caches={keys:async()=>['wilds-old','wilds-new'],open:async k=>cache(k==='wilds-old'?old:store)}
 const handlers={}
 const self={registration:{scope},addEventListener:(k,fn)=>handlers[k]=fn,skipWaiting:async()=>{skipped=true}}
 const files=Object.keys(expected),hashes=Object.fromEntries(files.map(f=>[f,digest(expected[f])]))
 const ctx=vm.createContext({self,caches,Request,Response,URL,crypto:crypto.webcrypto,fetch:async r=>{requests.push(r.url);return new Response(network[r.url.slice(scope.length)])},version:'wilds-new',files,hashes})
 vm.runInContext(worker,ctx)
 let p;handlers.install({waitUntil:x=>p=x});await p
 return {requests:requests.map(s=>s.slice(scope.length)),body:await Promise.all(files.map(f=>store.get(scope+f)?.text())),skipped}
}
test('updates reuse verified prior assets and download only changed files',async()=>{
 const r=await simulate({'index.html':'old code','art.webp':'same art'},{'index.html':'new code','art.webp':'same art'},{'index.html':'new code','art.webp':'same art'})
 assert.deepEqual(r.requests,['index.html'])
 assert.deepEqual(r.body,['new code','same art'])
 assert.equal(r.skipped,true)
})
test('new install accepts only the expected version of every asset',async()=>{
 await assert.rejects(simulate({}, {'index.html':'stale deployment'}, {'index.html':'new code'}), /integrity|version/i)
})
