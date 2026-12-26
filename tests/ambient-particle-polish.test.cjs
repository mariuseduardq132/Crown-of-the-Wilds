const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const campaign=fs.readFileSync(__dirname+'/../js/campaign.js','utf8'),sound=fs.readFileSync(__dirname+'/../js/sound.js','utf8')
function backdrop({q='High',motion=true,mobile=false,visible=true,time=37}={}){
 const painted=[];let balance=0
 const c={save(){balance++},restore(){balance--},beginPath(){},ellipse(...a){painted.push(a)},fill(){},moveTo(){},lineTo(){},stroke(){}}
 const ctx=vm.createContext({c,Math,quality:{value:q},pilotMotion:()=>motion,touchPlots:{matches:mobile},lightVisible:()=>visible,time,enemy:3,landAt:()=>3})
 vm.runInContext(campaign.slice(campaign.indexOf('function atmosphere()'),campaign.indexOf('// Test saves')),ctx)
 vm.runInContext('atmosphere()',ctx)
 assert.equal(balance,0);return painted
}
test('reduced motion and Low quality omit decorative animated battlefield motes',()=>{assert.equal(backdrop({motion:false}).length,0);assert.equal(backdrop({q:'Low'}).length,0)})
test('ambient motes use bounded quality and mobile budgets and cull offscreen',()=>{assert(backdrop().length>0&&backdrop().length<=68);assert(backdrop({mobile:true}).length<=36);assert(backdrop({q:'Medium'}).length>0&&backdrop({q:'Medium'}).length<=24);assert.equal(backdrop({visible:false}).length,0)})
test('ambient particle positions stay inside the nominal game field',()=>{for(const t of [0,1,87,2130])for(const p of backdrop({time:t}))assert(p[0]>=0&&p[0]<640&&p[1]>=0&&p[1]<332,JSON.stringify(p))})
test('tower shots use the bounded shared ray pool without reducing damage when it is full',()=>{
 const tower={x:100,y:100,castle:true,extra:[],o:1,n:5,tier:2},target={x:112,y:100,o:2,hp:500},ctx=vm.createContext({Math,Array,fx:[],clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),state:{peace:0,branch:0},time:4,nodes:[tower],field:[target],colors:[null,'#f00'],level:3,operational:()=>true,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)})
 vm.runInContext(sound.slice(sound.indexOf('const pool='),sound.indexOf('function weather()')),ctx)
 vm.runInContext(campaign.slice(campaign.indexOf('function siegeTick('),campaign.indexOf('function atmosphere()')),ctx)
 vm.runInContext('for(let j=0;j<175;j++){time+=3;siegeTick(3)}',ctx)
 assert.equal(ctx.fx.length,110)
 assert(Math.abs(target.hp-(500-175*2.6))<1e-8)
 assert(ctx.fx.every(x=>x.arrow&&x.ranged&&x.duration>0&&x.flight>0))
})
