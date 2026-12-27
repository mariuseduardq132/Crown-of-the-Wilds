const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')
const src=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
function helpers(){
 const l=src('landscape'),t=src('terrain')
 const ctx=vm.createContext({seed:1984,Image:class {},Math,Map,WeakMap,quality:{value:'High'},pilotMotion:()=>true,time:4.7,waterY:x=>150+x*.01,lakeWidth:x=>x>280&&x<360?7:0})
 vm.runInContext(l,ctx)
 vm.runInContext(t.slice(t.indexOf('// Symmetric visual water band'),t.indexOf('function river(g)')),ctx)
 return ctx
}
test('visual water bands remain symmetric around the same navigational centre, taper to a narrower deep channel',()=>{
 const ctx=helpers(),points=[]
 ctx.g={beginPath:()=>points.splice(0),moveTo:(x,y)=>points.push([x,y]),lineTo:(x,y)=>points.push([x,y]),closePath:()=>{}}
 vm.runInContext('waterBandPath(g,5,1)',ctx)
 assert.equal(points.length,1282)
 for(let x=0;x<=640;x+=32){
  const top=points[x],bottom=points[1281-x],mid=150+x*.01+Math.sin(x*.31)*.39
  assert.equal(top[0],x);assert.equal(bottom[0],x)
  assert.ok(Math.abs((top[1]+bottom[1])*.5-mid)<1e-8)
 }
 const surface=points[320][1]
 vm.runInContext('waterBandPath(g,1.8,.45)',ctx)
 assert.ok(points[320][1]>surface)
 assert.equal(vm.runInContext('seed',ctx),1984)
})
test('tree sway leaves roots anchored and respects low-quality, reduced-motion and static rendering',()=>{
 const ctx=helpers()
 assert.equal(vm.runInContext('treeSway(120,80,false)',ctx),0)
 assert.ok(Math.abs(vm.runInContext('treeSway(120,80,true)',ctx))>0)
 vm.runInContext("quality.value='Low'",ctx)
 assert.equal(vm.runInContext('treeSway(120,80,true)',ctx),0)
 vm.runInContext("quality.value='High';pilotMotion=()=>false",ctx)
 assert.equal(vm.runInContext('treeSway(120,80,true)',ctx),0)
})
test('scenery treatment caches same sprite and alpha-preserving wash once per variant',()=>{
 const ctx=helpers();let created=0,drawn=0,washed=0,gradient=0
 const ink={drawImage(){drawn++},createLinearGradient(){gradient++;return{addColorStop(){}}},fillRect(){washed++}}
 ctx.document={createElement:()=>{created++;return{getContext:()=>ink}}}
 ctx.sheet={naturalWidth:512}
 const a=vm.runInContext("sceneryFrame(sheet,'a',0,0,100,100,'#ffe9b619','#19262a22')",ctx)
 const b=vm.runInContext("sceneryFrame(sheet,'a',0,0,100,100,'#ffe9b619','#19262a22')",ctx)
 const c=vm.runInContext("sceneryFrame(sheet,'b',100,0,100,100,'#e1f4ff19','#19262a22')",ctx)
 assert.equal(a,b);assert.notEqual(a,c);assert.equal(created,2);assert.equal(ink.globalCompositeOperation,'source-over');assert.equal(drawn,2);assert.equal(gradient,2);assert.equal(washed,2)
})

test('rare wildlife has deterministic timing; water effects cannot spawn on dry land or bridges',()=>{
 const ctx=helpers();ctx.level=3;ctx.faction=0;ctx.region={flow:1};ctx.crossings=[]
 assert.equal(vm.runInContext('wildlifePhase(5,20,45,2)',ctx),-1)
 assert.equal(vm.runInContext('wildlifePhase(21,20,45,2)',ctx),.5)
 assert.equal(vm.runInContext('wildlifePhase(40,20,45,2)',ctx),-1)
 const p=vm.runInContext('fishSite(2)',ctx)
 assert.ok(p.x>30&&p.x<610)
 assert.ok(Math.abs(p.y-(150+p.x*.01))<3)
 ctx.crossings=[{x:p.x}]
 const moved=vm.runInContext('fishSite(2)',ctx)
 assert.ok(Math.abs(moved.x-p.x)>24)
 ctx.region.flow=0
 assert.equal(vm.runInContext('fishSite(2)',ctx),null)
 assert.equal(vm.runInContext('seed',ctx),1984)
})
test('cloud shadows drift on ordinary story levels but not in low or reduced-motion modes',()=>{
 const ctx=helpers();ctx.session='Story';ctx.level=2;ctx.view={x:0,y:0,z:1};ctx.time=20
 const t=src('terrain');vm.runInContext(t.slice(t.indexOf('// A single cached, feathered silhouette')),ctx)
 const draws=[];ctx.propFrame=key=>key
 ctx.c={save(){},restore(){},drawImage(...args){draws.push(args)}}
 vm.runInContext('cloudPass()',ctx);assert.ok(draws.some(d=>d[0]==='cloud-shadow'))
 const first=draws.find(d=>d[0]==='cloud-shadow')[1];draws.length=0;ctx.time=22
 vm.runInContext('cloudPass()',ctx);assert.notEqual(draws.find(d=>d[0]==='cloud-shadow')[1],first)
 draws.length=0;vm.runInContext("quality.value='Low';cloudPass()",ctx);assert.equal(draws.length,0)
 vm.runInContext("quality.value='High';pilotMotion=()=>false;cloudPass()",ctx);assert.equal(draws.length,0)
})

test('wildlife never paints when low quality or reduced motion is enabled',()=>{
 const ctx=helpers();ctx.c={save:()=>{throw Error('disabled wildlife should not paint')}}
 vm.runInContext("quality.value='Low';wildlifeArt()",ctx)
 vm.runInContext("quality.value='Medium';pilotMotion=()=>false;wildlifeArt()",ctx)
})

test('sky crossing stays off at Low, reduced motion and between crossings',()=>{
 const ctx=helpers()
 vm.runInContext("time=35;quality.value='Low';skyPass();quality.value='High';pilotMotion=()=>false;skyPass();pilotMotion=()=>true;level=2;faction=0;time=50;skyPass()",ctx)
})

test('a rare flight selects 16 articulated poses and matching shadow cells',()=>{
 const ctx=helpers(),calls=[]
 ctx.c={save(){},restore(){},translate(){},scale(){},drawImage(img,x,y,w,h){calls.push([img.kind,x,y,w,h])}}
 ctx.view={x:0,y:0,z:1}
 vm.runInContext("level=2;faction=0;skyDrake.src='ready';skyShade={kind:'shadow'};skyFlight={kind:'body'};for(let i=0;i<16;i++){time=35+(i+.3)/(.94*16);skyPass()}time=52;skyPass()",ctx)
 assert.equal(calls.length,32)
 const unique=new Set()
 for(let i=0;i<32;i+=2){assert.equal(calls[i][0],'shadow');assert.equal(calls[i+1][0],'body');assert.deepEqual(calls[i].slice(1),calls[i+1].slice(1));unique.add(calls[i].slice(1).join(','))}
 assert.equal(unique.size,16)
})
