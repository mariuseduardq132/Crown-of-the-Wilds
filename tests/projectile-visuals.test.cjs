const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict')
const terrain=fs.readFileSync(path.join(__dirname,'../js/terrain.js'),'utf8'),sound=fs.readFileSync(path.join(__dirname,'../js/sound.js'),'utf8')
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
function harness(preset='High',mobile=true,motion=true){
 assert.ok(terrain.includes('function projectileCurve'),'Projectile visual helpers absent')
 const calls=[];let created=0,saves=0
 function ink(label){return{save(){saves++},restore(){saves--},translate(...v){calls.push([label,'translate',...v])},scale(){},rotate(...v){calls.push([label,'rotate',...v])},beginPath(){},moveTo(...v){calls.push([label,'move',...v])},lineTo(...v){calls.push([label,'line',...v])},closePath(){},arc(...v){calls.push([label,'arc',...v])},ellipse(...v){calls.push([label,'ellipse',...v])},fill(){calls.push([label,'fill'])},stroke(){calls.push([label,'stroke'])},fillRect(){},drawImage(...v){calls.push([label,'draw',...v.slice(1)])},createRadialGradient(){return{addColorStop(){}}}}}
 const ctx=vm.createContext({Math,Map,clamp,fx:[],quality:{value:preset},touchPlots:{matches:mobile},pilotMotion:()=>motion,map:{clientWidth:640},view:{x:0,y:0,z:1},lightVisible:()=>true,bloomSpot(){calls.push(['field','bloom'])},c:ink('field'),document:{createElement(){created++;const tile={width:0,height:0,getContext(){return ink('stamp')}};return tile}}})
 vm.runInContext(terrain.slice(terrain.indexOf('// Projectile presentation'),terrain.indexOf("map.addEventListener('contextmenu'")),ctx)
 return {ctx,calls,run:s=>vm.runInContext(s,ctx),created:()=>created,saves:()=>saves}
}
const effect=(ranged=true,arrow=true,engine=false,age=.1)=>{const flight=!ranged?0:engine?.32:arrow?.22:.21,duration=ranged?flight+.14:.35;return{x:12,y:70,tx:86,ty:52,k:'#db8aff',ranged,arrow,engine,flight,duration,ttl:duration-age}}
test('original effect pool and visual flight/duration contract are unchanged',()=>{const ctx=vm.createContext({Math,Array,clamp,fx:[]});vm.runInContext(sound.slice(sound.indexOf('const pool='),sound.indexOf('function weather()')),ctx);const rows=vm.runInContext(`ray(0,0,10,0,'#fff',true,true);ray(0,0,200,0,'#fff',true,true);ray(0,0,50,0,'#fff',true,false,true);ray(0,0,50,0,'#fff',true);ray(0,0,5,0,'#fff',false);fx.map(f=>[f.flight,f.duration]);`,ctx);assert.deepEqual(JSON.parse(JSON.stringify(rows)),[[.11,.25],[.29,.43],[.32,.46],[.21,.35],[0,.35]]);assert.equal(vm.runInContext('pool.length',ctx),110)})
test('projectile samples follow a continuous eased arc with exact start/end and finite direction',()=>{const H=harness();H.ctx.f=effect();const g=H.run('projectileCurve(f)');const first=H.run('projectilePoint(projectileCurve(f),0)'),last=H.run('projectilePoint(projectileCurve(f),1)');assert.equal(first.x,12);assert.equal(last.x,86);assert.equal(first.y,g.y);assert.equal(last.y,g.y+g.dy);const points=H.run('Array.from({length:101},(_,i)=>projectilePoint(projectileCurve(f),i/100))');assert.ok(points.every((p,i)=>Number.isFinite(p.x+p.y+p.angle)&&(!i||p.x>=points[i-1].x)));assert.ok(points[50].y<(first.y+last.y)/2);assert.deepEqual(H.run('projectilePoint(projectileCurve(f),-5)'),first);assert.deepEqual(H.run('projectilePoint(projectileCurve(f),4)'),last);H.ctx.f={...effect(),tx:12,ty:70};assert.ok(Number.isFinite(H.run('projectilePoint(projectileCurve(f),.5).angle')))})
test('quality and crowd cap the visual trail; tail never precedes the launch',()=>{const H=harness();assert.equal(H.run("projectileTrailBudget('High',10,true,false)"),0);assert.equal(H.run("projectileTrailBudget('Low',10,true,true)"),1);assert.equal(H.run("projectileTrailBudget('Medium',10,true,true)"),2);assert.ok(H.run("projectileTrailBudget('High',10,true,true)")<=4);assert.ok(H.run("projectileTrailBudget('High',100,true,true)")<=2);H.ctx.f=effect();const t=H.run('projectileTrailStart(projectileCurve(f),.03)');assert.ok(t>=0&&t<=.03);const late=H.run('projectileTrailStart(projectileCurve(f),.9)');assert.ok(late>.6&&late<.9)})
test('ranged flight draws one cached high contrast stamp, exact impact phase starts only after flight and renderer never mutates effect',()=>{const H=harness();H.ctx.f=effect();const snapshot=JSON.stringify(H.ctx.f);H.run('strikeArt(f)');assert.equal(H.created(),1);assert.equal(H.saves(),0);assert.ok(H.calls.some(c=>c[0]==='field'&&c[1]==='draw'));assert.equal(JSON.stringify(H.ctx.f),snapshot);H.calls.length=0;H.run('strikeArt(f)');assert.equal(H.created(),1,'same arrow cache reused');H.ctx.f=effect(true,true,false,.23);H.calls.length=0;H.run('strikeArt(f)');assert.ok(!H.calls.some(c=>c[0]==='field'&&c[1]==='draw'));assert.ok(H.calls.some(c=>c[0]==='field'&&c[1]==='arc'));assert.equal(H.saves(),0)})
test('reduced-motion and Low modes retain readable essential projectiles while removing decorative work',()=>{const quiet=harness('High',true,false);quiet.ctx.f=effect(true,false,false,.12);quiet.run('strikeArt(f)');assert.equal(quiet.calls.filter(v=>v[0]==='field'&&v[1]==='draw').length,1);assert.equal(quiet.calls.filter(v=>v[0]==='field'&&v[1]==='line').length,0);quiet.calls.length=0;quiet.ctx.f=effect(true,false,false,.23);quiet.run('strikeArt(f)');assert.ok(quiet.calls.some(v=>v[0]==='field'&&v[1]==='arc'));assert.ok(!quiet.calls.some(v=>v[1]==='bloom'));const low=harness('Low');low.ctx.f=effect();low.run('strikeArt(f)');assert.ok(low.calls.some(v=>v[0]==='field'&&v[1]==='draw'));assert.ok(low.calls.filter(v=>v[0]==='field'&&v[1]==='line').length<=1)})
test('magic, siege and melee use distinct bounded visual paths and stamp cache cannot grow unbounded',()=>{const H=harness();for(const [arrow,engine] of [[false,false],[false,true]]){H.ctx.f=effect(true,arrow,engine,.1);H.calls.length=0;H.run('strikeArt(f)');assert.ok(H.calls.some(v=>v[0]==='field'&&v[1]==='draw'));assert.equal(H.saves(),0)}H.ctx.f=effect(false,false,false,.1);H.calls.length=0;H.run('strikeArt(f)');assert.ok(!H.calls.some(v=>v[0]==='field'&&v[1]==='draw'));assert.ok(H.calls.some(v=>v[0]==='field'&&v[1]==='arc'));assert.equal(H.saves(),0);H.run("for(let i=0;i<40;i++)projectileStamp('arrow','#'+(i*10097).toString(16).padStart(6,'0')); ");assert.equal(H.run('projectileFrames.size'),24);assert.ok(H.run('projectileVisualScale(.65)')<=1.32);assert.ok(H.run('projectileVisualScale(2)')<=H.run('projectileVisualScale(1)'))})
test('offscreen projectiles do not allocate stamps or draw geometry',()=>{const H=harness();H.ctx.lightVisible=()=>false;H.ctx.f=effect();H.run('strikeArt(f)');assert.equal(H.created(),0);assert.equal(H.calls.length,0);assert.equal(H.saves(),0)})
test('resolved strikes show contact on the HP tick, with no delayed second impact or pool leakage',()=>{
 for(const [preset,motion] of [['High',true],['Low',true],['High',false]]){
  const h=harness(preset,false,motion)
  h.run(sound.slice(sound.indexOf('const pool='),sound.indexOf('function weather()')))
  for(const [arrow,engine] of [[true,false],[false,true],[false,false]]){
   h.ctx.arrow=arrow;h.ctx.engine=engine
   h.run("ray(10,40,60,40,'#ffffff',true,arrow,engine,'arrow',true)")
   const f=h.ctx.fx.pop()
   assert.equal(f.flight,0)
   h.ctx.f=f
   const hits=[]
   h.ctx.projectileImpact=(_g,_f,x,y,r)=>hits.push([x,y,r])
   h.run('strikeArt(f)')
   assert.deepEqual(hits,[[60,arrow?35:34,0]])
   f.ttl=f.duration*.25;h.run('strikeArt(f)')
   assert.ok(Math.abs(hits[1][2]-.75)<1e-6)
   f.ttl=0;h.run('strikeArt(f)');assert.equal(hits.length,2)
   h.run("ray(10,40,60,40,'#ffffff',true,true)")
   const reused=h.ctx.fx.pop()
   assert.equal(reused,f);assert.equal(reused.flight,.18);reused.ttl=0
  }
 }
})
