const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const legions=fs.readFileSync(__dirname+'/../js/legions.js','utf8')
function helpers(){
 const marks=[],ctx=vm.createContext({Math,Map,Set,Float32Array,Image:class{},clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),time:4,geology:[['#000000','#000000','#b4ac8b']],landAt:()=>0,c:{globalAlpha:1,save(){},restore(){this.globalAlpha=1}},bloomSpot:(g,...args)=>marks.push({alpha:g.globalAlpha,args})})
 vm.runInContext(legions.slice(0,legions.indexOf('function drawRanks')),ctx)
 return {ctx,marks,run:s=>vm.runInContext(s,ctx)}
}
test('dense armies use an even deterministic dust sample with hard per-preset caps',()=>{
 const h=helpers()
 for(const n of [1,28,125,1250])for(const [q,m,limit] of [['High',false,64],['High',true,32],['Medium',false,24],['Medium',true,14],['Low',false,0]]){
  h.ctx.n=n;h.ctx.q=q;h.ctx.mobile=m
  const indices=h.run('Array.from({length:n},(_,i)=>i).filter(i=>rankDustSample(i,n,q,mobile))')
  assert.equal(indices.length,Math.min(n,limit))
  if(indices.length>1)assert(indices.at(-1)-indices[0]>=n*(indices.length-1)/indices.length-1)
 }
})
test('walking dust is a soft cached biome-coloured mark with bounded alpha and no change to global opacity',()=>{
 const h=helpers();h.ctx.u={x:120,y:80,dirX:1,dirY:0,face:1,phase:1.2}
 h.run('paintRankDust(u)')
 assert.equal(h.marks.length,1);const {alpha,args}=h.marks[0]
 assert(alpha>=0&&alpha<=.42);assert.equal(args[4],'#b4ac8b');assert(args[0]<120&&args[1]<=80&&args[2]<=5&&args[3]<=3);assert.equal(h.ctx.c.globalAlpha,1)
 assert.match(legions,/rankDustSample\(index,list\.length,quality\.value,touchPlots\.matches\)/)
})
