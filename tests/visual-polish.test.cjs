const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')
const source=fs.readFileSync(path.join(__dirname,'../js/landscape.js'),'utf8')

test('contact shadows share one cached sprite with fading edges',()=>{
 let created=0,stops=[],painted=[],calls=[]
 const surface={getContext:()=>({createRadialGradient:()=>({addColorStop:(...v)=>stops.push(v)}),fillRect:(...args)=>painted.push(args)})}
 const ctx=vm.createContext({Image:class {},document:{createElement:()=>{created++;return surface}}})
 vm.runInContext(source,ctx)
 ctx.target={drawImage:(...v)=>calls.push(v)}
 vm.runInContext('contactShadow(target,20,30,4,2);contactShadow(target,25,40,6,3)',ctx)
 assert.equal(created,1)
 assert.deepEqual(stops.map(v=>v[0]),[0,.45,1])
 assert.match(stops.at(-1)[1],/00$/)
 assert.equal(painted.length,1)
 assert.deepEqual(calls.map(v=>v.slice(1)),[[16,28,8,4],[19,37,12,6]])
 assert.equal(calls[0][0],calls[1][0])
})
