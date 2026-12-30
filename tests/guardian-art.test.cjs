const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const source=fs.readFileSync(path.join(__dirname,'../js/guardian.js'),'utf8')
function harness(){
 let created=0,images=[],draws=[]
 const gradient={addColorStop(){}}
 const context=()=>new Proxy({drawImage(...args){draws.push(args)},createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get(target,p){if(p in target)return target[p];return ()=>{}}})
 const state={guardian:{x:100,y:100,chest:{x:118,y:105},hp:150,max:150,claimed:false,nextStrike:0}}
 class Image{constructor(){this.naturalWidth=1920;this.naturalHeight=320;images.push(this)}set src(v){this.path=v}}
 const ctx=vm.createContext({state,Image,document:{createElement(){created++;return{width:0,height:0,getContext:context}}},c:context(),seen:()=>true,contactShadow(){},softSpot(){},bar(){},landAt:()=>0,geology:[['#917349','#515045','#b4ac8b','#586a26','#bec75e']],quality:{value:'High'},quieterMotion:{matches:false},paused:false,end:false,time:1,clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),marchArt:[{},{}]})
 vm.runInContext(source,ctx)
 return {ctx,images,draws,state,created:()=>created,run:s=>vm.runInContext(s,ctx)}
}
test('guardian visual pose articulates independent arms, legs and torso for gait/strike while reduced motion is static',()=>{
 const h=harness()
 const quiet=h.run('guardianPose(2,1,Math.PI/2,.8,.7,true)')
 assert.deepEqual([...Object.values(quiet)],Array(Object.values(quiet).length).fill(0))
 const walking=h.run('guardianPose(2,1,Math.PI/2,0,0,false)')
 assert(walking.leftLeg*walking.rightLeg<0)
 assert(walking.leftArm*walking.rightArm<0)
 assert.notEqual(walking.leftLift,walking.rightLift)
 const impact=h.run('guardianPose(2,0,0,1,0,false)')
 assert(Math.abs(impact.rightArm)>Math.abs(walking.rightArm)*.3)
 assert.notEqual(impact.torsoY,0)
})
test('actual guardian renderer caches chest and ground decals, draws five articulated layers or one static layer, and never mutates gameplay state',()=>{
 const h=harness(),before=JSON.stringify(h.state.guardian)
 h.run('guardianArt()')
 const atlas=h.images.find(img=>img.path?.endsWith('guardian-parts.webp'))
 assert(atlas,'original articulated sprite sheet loaded')
 assert.equal(h.draws.filter(d=>d[0]===atlas).length,5)
 const created=h.created();h.draws.length=0;h.run('time=1.1;guardianArt()')
 assert.equal(h.created(),created)
 assert.equal(h.draws.filter(d=>d[0]===atlas).length,5)
 assert.equal(JSON.stringify(h.state.guardian),before)
 h.draws.length=0;h.run("quality.value='Low';guardianArt()");assert.equal(h.draws.filter(d=>d[0]===atlas).length,1)
 h.draws.length=0;h.run("quality.value='High';quieterMotion.matches=true;guardianArt()");assert.equal(h.draws.filter(d=>d[0]===atlas).length,1)
 h.draws.length=0;h.run("state.guardian.claimed=true;state.guardian.hp=0;guardianArt()");assert.equal(h.draws.filter(d=>d[0]===atlas).length,0)
 const open=h.created();h.run('guardianArt()');assert.equal(h.created(),open)
})
test('visual movement tracking uses accepted displacement and hurt cue without modifying saved guardian records',()=>{
 const h=harness()
 h.run('guardianVisualPose(state.guardian,0,false)')
 h.state.guardian.x+=4
 const saved=JSON.stringify(h.state.guardian)
 const pose=h.run('guardianVisualPose(state.guardian,.2,false)')
 assert(Math.abs(pose.leftLeg)+Math.abs(pose.rightLeg)>0)
 assert.equal(JSON.stringify(h.state.guardian),saved)
 h.state.guardian.hp-=10
 const hurt=h.run('guardianVisualPose(state.guardian,.25,false)')
 assert.notEqual(hurt.torsoY,pose.torsoY)
})

test('guardian responds to actual travel and damage without advancing simulation',()=>{
 const h=harness(),g=h.state.guardian
 const sample=t=>h.run('guardianVisualPose(state.guardian,'+t+',false)')
 const idle=sample(1)
 assert.notEqual(idle.leftArm,sample(1.1).leftArm)
 g.x+=3
 const step=sample(1.2)
 assert(step.leftLift>0&&step.rightLift===0)
 g.hp-=1;g.nextStrike=3.4
 const before=JSON.stringify(g),strike=sample(1.3)
 assert(strike.impact>.99)
 assert(sample(1.6).rightArm<strike.rightArm)
 assert.equal(sample(2).impact,0)
 assert.equal(JSON.stringify(g),before)
})

test('guardian shoulder settles past rest after the initial strike',()=>{
 const h=harness(),at=i=>h.run('guardianPose(0,0,0,'+i+',0,false)')
 assert(at(1).rightArm>0)
 assert(at(.16).rightArm<at(0).rightArm)
})

test('wolf paw baselines use the cached directional sprite anchor, including unavailable-readback fallback, with no vertical hover',()=>{
 const h=harness(),shadows=[]
 h.ctx.contactShadow=(_c,...args)=>shadows.push(args)
 const im={footAnchor:.83};h.ctx.miniature=()=>im
 h.state.guardian={...h.state.guardian,nation:3,approach:{x:110,y:100},pack:[{x:100,y:100,hx:100,hy:100,hp:27}]}
 const before=JSON.stringify(h.state.guardian)
 for(const t of [1,1.3,1.7]){
  h.draws.length=shadows.length=0;h.run(`time=${t};guardianArt()`)
  const [,x,y,w,height]=h.draws.find(d=>d[0]===im)
  assert.equal(x+w/2,100)
  assert(Math.abs(y+height*im.footAnchor-100)<.01,'opaque paw baseline stays on the ground')
  assert(shadows.some(([x,y,w,r])=>Math.abs(x-100)<4&&Math.abs(y-100)<.5&&r<=1.5),'tight paw contact shadows meet the sprite baseline')
 }
 delete im.footAnchor;h.draws.length=0;h.run("quality.value='Low';guardianArt()")
 const [,x,y,w,height]=h.draws.find(d=>d[0]===im)
 assert(Math.abs(y+height*(63/76)-100)<.01,'the restricted readback fallback is registered for the purple side sprite')
 assert.equal(JSON.stringify(h.state.guardian),before)
})

test('closed and open chest have distinct cached single-pass silhouettes registered to the same grounded footprint',()=>{
 const h=harness()
 const closed=h.run('guardianChestShadow(false)'),open=h.run('guardianChestShadow(true)')
 assert.notEqual(closed,open)
 assert.equal(h.run('guardianChestShadow(false)'),closed)
 assert.equal(h.run('guardianChestShadow(true)'),open)
 const before=JSON.stringify(h.state.guardian)
 h.draws.length=0;h.run('guardianArt()')
 const shadow=h.draws.find(d=>d[0]===closed),art=h.run('guardianChestArt(false)')
 assert.deepEqual(shadow.slice(1),[118-16,105-6,40,20])
 assert(h.draws.findIndex(d=>d[0]===closed)<h.draws.findIndex(d=>d[0]===art))
 const count=h.created();h.run('guardianArt()');assert.equal(h.created(),count)
 assert.equal(JSON.stringify(h.state.guardian),before)
 for(const q of ['Low','Medium','High']){
  h.draws.length=0;h.run(`quality.value='${q}';guardianArt()`)
  assert.equal(h.draws.filter(d=>d[0]===closed).length,1)
 }
 h.state.guardian.claimed=true;h.draws.length=0;h.run('guardianArt()')
 assert.equal(h.draws.filter(d=>d[0]===open).length,1)
 assert.equal(h.draws.filter(d=>d[0]===closed).length,0)
})
