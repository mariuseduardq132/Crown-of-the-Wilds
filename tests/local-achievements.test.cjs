const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict')
const src=fs.readFileSync(path.join(__dirname,'../js/profile.js'),'utf8'),read=n=>fs.readFileSync(path.join(__dirname,'../js',n+'.js'),'utf8')
function segment(start,end){return src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)))}
test('achievement ledger accepts only local cosmetic ids, malformed or duplicate saves are safe',()=>{const c=vm.createContext({});vm.runInContext(segment('const localAchievementKey','let initialAchievements'),c);const get=s=>vm.runInContext(s,c);assert.deepEqual(Array.from(get('loadLocalAchievements("{")')),[]);assert.deepEqual(Array.from(get('loadLocalAchievements(JSON.stringify(["dragon-spotter","dragon-spotter","swift-victory","forged-currency"]))')),['dragon-spotter','swift-victory'])})
test('Swift Victory depends on actual standard campaign victory and the existing gold deadline; no economy reward',()=>{const ctx=vm.createContext({session:'Story',sideMission:-1,end:true,victory:true,fast:true,grant:[],starGoals:()=>[ctx.fast,true],grantLocalAchievement:id=>{ctx.grant.push(id);return true}});vm.runInContext(segment('function recordSwiftVictory','renderLocalAchievements();gameLocale'),ctx);const run=()=>vm.runInContext('recordSwiftVictory()',ctx);assert.equal(run(),true);for(const [field,value,original] of [['end',false,true],['victory',false,true],['fast',false,true],['sideMission',0,-1],['session','Skirmish','Story']]){ctx[field]=value;assert.equal(run(),false);ctx[field]=original}assert.deepEqual(ctx.grant,['swift-victory']);assert.match(read('systems'),/typeof recordSwiftVictory==='function'/);const grant=segment('function grantLocalAchievement','function recordSwiftVictory');assert.doesNotMatch(grant,/stock|medals|balance|addMedals|checkout|fetch|rate/);assert.match(src,/localStorage.setItem\(localAchievementKey/)} )
test('dragon click uses exact alpha and horizontal facing; transparent pixels and rectangle edges are not hits',()=>{const ctx=vm.createContext({Uint8Array});vm.runInContext('const dragonMaskSize=32;'+segment('function dragonFrameHit','function tryDragonSpotter'),ctx);const r=vm.runInContext(`(()=>{const mask=new Uint8Array(1024);mask[9*32+4]=200;mask[9*32+5]=30;const frame={mask,anchorX:100,anchorY:50,dx:-16,dy:-16,w:32,h:32,dir:1};const p={x:88.5,y:43.5};const hit=dragonFrameHit(frame,p),blank=dragonFrameHit(frame,{x:89.5,y:43.5});frame.dir=-1;return [hit,blank,dragonFrameHit(frame,{x:111.5,y:43.5}),dragonFrameHit(frame,p),dragonFrameHit(frame,{x:116,y:34})]})()`,ctx);assert.deepEqual(Array.from(r),[true,false,true,false,false]);assert.match(src,/paintedDragonFrames.length>12/);assert.match(src,/frame.layout!==nodes\|\|i<paintedDragonFrames.length-1&&now-frame.at>dragonHitAge/);assert.match(src,/selected\|\|picked.size\|\|badgeAt\(p\)\|\|siteAt\(p\)\|\|lotAt\(p\)/);assert.match(read('commands'),/if\(d.pan\)return\s+if\(casting\)\{cast\(p\);return\}\s+if\(typeof tryDragonSpotter/)} )

test('the last actually painted dragon remains clickable on slow frames, but not after the painter clears it',()=>{
 let now=100;const layout=[],awards=[],mask=new Uint8Array(1024).fill(255)
 const ctx=vm.createContext({nodes:layout,performance:{now:()=>now},localAchievements:new Set(),paused:false,end:false,game:{hidden:false,inert:false},document:{hidden:false},options:{open:false},book:{open:false},quality:{value:'High'},pilotMotion:()=>true,selected:null,picked:new Set(),badgeAt:()=>null,siteAt:()=>null,lotAt:()=>null,team:[],grantLocalAchievement:id=>{awards.push(id);return true},mask})
 vm.runInContext(src.slice(src.indexOf('const paintedDragonFrames=')),ctx)
 vm.runInContext('paintedDragonFrames.push({mask,anchorX:100,anchorY:50,dx:-16,dy:-16,w:32,h:32,dir:1,at:100,layout:nodes})',ctx)
 now=900
 assert.equal(vm.runInContext('tryDragonSpotter({x:100,y:50})',ctx),true)
 assert.deepEqual(awards,['dragon-spotter'])
 // A new painted pose replaces the old one; expired history cannot grant.
 vm.runInContext('paintedDragonFrames.push({...paintedDragonFrames[0],anchorX:200,at:900})',ctx)
 assert.equal(vm.runInContext('tryDragonSpotter({x:100,y:50})',ctx),false)
 assert.equal(vm.runInContext('tryDragonSpotter({x:200,y:50})',ctx),true)
 ctx.nodes=[]
 assert.equal(vm.runInContext('tryDragonSpotter({x:200,y:50})',ctx),false)
 ctx.nodes=layout
 vm.runInContext('clearDragonPaint()',ctx)
 assert.equal(vm.runInContext('tryDragonSpotter({x:100,y:50})',ctx),false)
})
