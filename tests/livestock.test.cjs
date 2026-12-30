const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const src=fs.readFileSync(require('node:path').join(__dirname,'../js/terrain-ambient.js'),'utf8')
function fixture(){
 const road=(x,y)=>Math.abs(y-80)<11,river=(x,y)=>Math.abs(y-165)<15
 const ctx=vm.createContext({seed:113,level:2,faction:0,region:{flow:1},nodes:[{x:100,y:100,castle:true}],lots:[{x:210,y:220}],crossings:[{x:390,y:165}],lanes:[[{x:0,y:80},{x:640,y:80}]],onRoadAt:road,waterY:()=>165,lakeWidth:()=>5,tributaryNear:p=>Math.abs(p.x-320)<10,guardianClearance:p=>Math.hypot(p.x-450,p.y-230)<22,blocked:[],forest:[],indexAt:()=>0,subduedBiomeAt:(x,y)=>Math.min(7,Math.floor(x/80)),sceneryNoise:(x,y,j)=>{let n=Math.imul(Math.round(x*17)+307,374761393)^Math.imul(Math.round(y*23)+j*59,668265263);return ((n^n>>>13)>>>0)/4294967296},dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)})
 vm.runInContext(src,ctx);return ctx
}
test('seeded livestock plans have two species, independent of global seed and bounded, dry and off roads',()=>{
 const ctx=fixture(),blocks=[{x:250,y:250,r:22},{x:510,y:70,r:18}];ctx.blocks=blocks
 assert.equal(typeof ctx.planLivestock,'function')
 const p=ctx.planLivestock(blocks)
 assert.ok(p.length>=12&&p.length<=24);assert.equal(new Set(p.map(x=>x.species)).size,2)
 assert.ok(new Set(p.map(x=>x.realm)).size>=4)
 for(const a of p){assert.ok(a.x>=14&&a.x<=626&&a.y>=14&&a.y<=318);assert.ok(Math.abs(a.y-80)>20);assert.ok(Math.abs(a.y-165)>20);assert.ok(Math.abs(a.x-320)>10);assert.ok(Math.hypot(a.x-100,a.y-100)>38);assert.ok(Math.hypot(a.x-210,a.y-220)>15);assert.ok(blocks.every(b=>Math.hypot(a.x-b.x,a.y-b.y)>b.r));assert.ok(p.every(b=>a===b||Math.hypot(a.x-b.x,a.y-b.y)>=12))}
 assert.equal(ctx.seed,113);ctx.seed=3;assert.equal(JSON.stringify(ctx.planLivestock(blocks)),JSON.stringify(p));assert.equal(ctx.seed,3)
 ctx.level++;assert.notEqual(JSON.stringify(ctx.planLivestock(blocks)),JSON.stringify(p))
})
test('eight distinct material variants and deterministic periodic grazing with a stationary reduced motion pose',()=>{
 const ctx=fixture();assert.equal(vm.runInContext('livestockCoats.length',ctx),8)
 assert.equal(vm.runInContext('new Set(livestockCoats.map(x=>JSON.stringify(x))).size',ctx),8)
 for(let t=0;t<=18;t+=.1){const pose=ctx.livestockPose(t,0,false);assert.equal(pose,0);assert.ok(Number.isInteger(ctx.livestockPose(t,0,true)));assert.ok(ctx.livestockPose(t,0,true)>=0&&ctx.livestockPose(t,0,true)<=6)}
 assert.equal(ctx.livestockPose(0,0,true),0);assert.equal(ctx.livestockPose(1.7,0,true),6);assert.equal(ctx.livestockPose(6,0,true),0);assert.notEqual(ctx.livestockPose(0,1.7,true),0)
})
test('painted fleece is a small intentional arrangement of broad, uneven wool volumes',()=>{
 const ctx=fixture();assert.equal(typeof ctx.livestockWoolClumps,'function')
 const a=ctx.livestockWoolClumps();assert.ok(a.length>=8&&a.length<=18)
 assert.ok(a.every(t=>t.rx>=.65&&t.rx<=2.1&&t.ry>=.45&&t.ry<=1.65&&t.x>=-4.1&&t.x<=3.9&&t.y>=-6.6&&t.y<=-2.1))
 assert.ok(new Set(a.map(t=>t.rx)).size>=6)
 ctx.seed=99;ctx.level=77;assert.equal(JSON.stringify(a),JSON.stringify(ctx.livestockWoolClumps()));assert.equal(ctx.seed,99)
})
test('animal anatomy has four distinct planted hoof positions and tapering jointed leg rigs',()=>{
 const ctx=fixture();assert.equal(typeof ctx.livestockLegRig,'function')
 for(const species of ['cow','sheep']){
  const legs=ctx.livestockLegRig(species);assert.equal(legs.length,4)
  assert.equal(legs.filter(p=>p.far).length,2);assert.equal(legs.filter(p=>p.hind).length,2)
  assert.ok(legs.every(p=>p.root[1]<p.knee[1]&&p.knee[1]<p.hock[1]&&p.hock[1]<p.foot[1]&&p.w[0]>p.w[1]&&p.w[1]>p.w[2]))
  for(const a of legs)for(const b of legs)if(a!==b)assert.ok(Math.hypot(a.foot[0]-b.foot[0],a.foot[1]-b.foot[1])>=.8)
  assert.ok(legs.filter(p=>p.far).every(p=>p.foot[1]<-.1));assert.ok(legs.filter(p=>!p.far).every(p=>p.foot[1]>.4))
 }
})

test('only one Dawn ewe is selected, without changing the existing herd or other factions',()=>{
 const ctx=fixture(),herd=[{x:80,y:100,realm:0,species:'cow',flip:1,phase:0},{x:120,y:205,realm:0,species:'sheep',flip:1,phase:0},{x:330,y:290,realm:0,species:'sheep',flip:-1,phase:2},{x:250,y:170,realm:1,species:'sheep',flip:1,phase:0}]
 const before=JSON.stringify(herd);assert.equal(typeof ctx.selectDawnSheepPrototype,'function')
 const selected=ctx.selectDawnSheepPrototype(herd,[]);assert.ok(herd.includes(selected));assert.equal(selected.realm,0);assert.equal(selected.species,'sheep');assert.equal(JSON.stringify(herd),before)
 ctx.faction=1;assert.equal(ctx.selectDawnSheepPrototype(herd,[]),null);assert.equal(JSON.stringify(herd),before)
})
test('prototype ewe walks only within its clear spot and locks its paws while grazing or reduced motion is enabled',()=>{
 const ctx=fixture(),p={x:120,y:200,flip:1,phase:0,scale:1}
 assert.equal(typeof ctx.dawnSheepMotion,'function');assert.equal(typeof ctx.dawnSheepFoot,'function')
 for(let t=0;t<24;t+=.05){const m=ctx.dawnSheepMotion(p,t,true);assert.ok(Math.abs(m.x-p.x)<=3);assert.equal(p.x,120);assert.ok(m.step>=-1&&m.step<=5);assert.ok(m.bend>=0&&m.bend<=6);if(m.bend)assert.equal(m.step,-1)}
 assert.ok(ctx.dawnSheepMotion(p,2,true).x>p.x);assert.equal(ctx.dawnSheepMotion(p,5,true).bend,6);assert.equal(ctx.dawnSheepMotion(p,8,true).flip,-1)
 assert.equal(ctx.dawnSheepMotion(p,7,false).x,p.x);assert.equal(ctx.dawnSheepMotion(p,7,false).step,-1);assert.equal(ctx.dawnSheepMotion(p,7,false).bend,0)
 for(let i=0;i<4;i++){const feet=Array.from({length:6},(_,s)=>ctx.dawnSheepFoot(i,s));assert.ok(feet.some(f=>f.lift>0));assert.ok(feet.some(f=>f.lift===0));assert.ok(feet.every(f=>Math.abs(f.dx)<=.85&&f.lift<=.65));assert.equal(ctx.dawnSheepFoot(i,-1).dx,0)}
})

test('Dawn ewe has a distinct anatomical head, shorter standing neck and ground-reaching grazing pose',()=>{
 const ctx=fixture();assert.equal(typeof ctx.dawnSheepAnatomy,'function')
 const stand=ctx.dawnSheepAnatomy(0),graze=ctx.dawnSheepAnatomy(6)
 assert.ok(stand.muzzle.x>stand.head.x&&stand.head.x>stand.shoulder.x)
 assert.ok(stand.muzzle.y>stand.head.y&&stand.head.y< -3)
 assert.ok(graze.muzzle.y>-.45&&graze.muzzle.y<1.2)
 assert.ok(graze.muzzle.x<stand.muzzle.x)
 for(const q of [stand,graze])assert.ok(Math.abs(Math.hypot(q.head.x-q.shoulder.x,q.head.y-q.shoulder.y)-q.neckLength)<1e-9)
 assert.equal(stand.neckLength,graze.neckLength)
})

test('approved Dawn sheep keeps exact pigments while all other realm sheep have their own palette',()=>{
 const ctx=fixture();assert.equal(typeof ctx.realmSheepTone,'function')
 for(const s of ['#fff1d4','#ceb58b','#897355','#a69884','#352c2b','#876e50a9'])assert.equal(ctx.realmSheepTone(s,0),s)
 assert.equal(new Set(Array.from({length:8},(_,realm)=>ctx.realmSheepTone('#ceb58b',realm))).size,8)
 assert.equal(ctx.realmSheepTone('#876e50a9',4).slice(-2),'a9')
})
test('cow head uses a fixed short neck and broad ground-reaching muzzle while walking safely stays visual',()=>{
 const ctx=fixture();assert.equal(typeof ctx.realmCowAnatomy,'function');assert.equal(typeof ctx.livestockVisualMotion,'function')
 const a=ctx.realmCowAnatomy(0),b=ctx.realmCowAnatomy(6);assert.equal(a.neckLength,b.neckLength);assert.ok(a.muzzle.x>a.head.x&&b.muzzle.y>-.5&&b.muzzle.y<1.3)
 const p={x:100,y:100,flip:1,phase:0,species:'cow',realm:2};assert.ok(ctx.livestockVisualMotion(p,2,true,true).x>p.x);assert.equal(ctx.livestockVisualMotion(p,2,true,false).x,p.x);assert.equal(ctx.livestockVisualMotion(p,5,true,false).step,-1);assert.equal(ctx.livestockVisualMotion(p,5,false,true).bend,0);assert.equal(p.x,100)
})
