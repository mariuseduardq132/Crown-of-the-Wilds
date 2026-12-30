const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const source=fs.readFileSync(__dirname+'/../js/legions.js','utf8')
function setup(){const c=vm.createContext({Math,Map,WeakMap,Set,Float32Array,Uint8ClampedArray,Uint16Array,Image:class{},clamp:(n,a,b)=>Math.max(a,Math.min(b,n))});vm.runInContext(source.slice(0,source.indexOf('function drawRanks')),c);return s=>vm.runInContext(s,c)}
test('authored Leviathan profile selects eight separate painted cells, waits for asset, excludes other bosses and freezes',()=>{
 const run=setup();assert.equal(run("authoredBossWalk({id:5},1,['walk',0,.95])"),null)
 run('authoredAtlas("leviathan-walk").naturalWidth=912;authoredAtlas("leviathan-walk").naturalHeight=456')
 assert.equal(run("authoredBossWalk({id:5},1,['walk',0,.95])"),0)
 assert.equal(run("authoredBossWalk({id:5},0,['walk',15,.95])"),7)
 assert.equal(run("new Set(Array.from({length:16},(_,i)=>authoredBossWalk({id:5},1,['walk',i,.95]))).size"),8)
 for(const s of ["{id:2},1,['walk',0,1]","{id:5},2,['walk',0,1]","{id:5},1,['strike',0,1]","{id:5},1,null"])assert.equal(run('authoredBossWalk('+s+')'),null)
})
test('painted Leviathan fantasy gesture progresses through anticipation and returns to ready without a new combat clock',()=>{
 const run=setup();assert.equal(run("authoredBossCast({id:5},1,['wind',0,1])"),null)
 run('authoredAtlas("leviathan-cast").naturalWidth=912;authoredAtlas("leviathan-cast").naturalHeight=456')
 assert.deepEqual(Array.from(run("Array.from({length:6},(_,i)=>authoredBossCast({id:5},1,['wind',0,(i+1)/6]))")),[0,1,1,2,2,3])
 assert.deepEqual(Array.from(run("Array.from({length:6},(_,i)=>authoredBossCast({id:5},1,['strike',0,(6-i)/6]))")),[4,4,5,6,6,7])
 assert.equal(run("authoredBossCast({id:5},0,['strike',0,1])"),4)
 for(const s of ["{id:2},1,['wind',0,1]","{id:5},2,['strike',0,1]","{id:5},1,['walk',0,1]","{id:5},1,null"])assert.equal(run('authoredBossCast('+s+')'),null)
})
test('Glass Fang uses the authored eight-cell profile only for named boss, never replacing ordinary scorpion identity',()=>{
 const run=setup();assert.equal(run("authoredGlassWalk({boss:true},{id:2},1,['walk',3,1])"),null)
 run('authoredAtlas("glass-fang-walk").naturalWidth=912;authoredAtlas("glass-fang-walk").naturalHeight=456')
 assert.equal(run("authoredGlassWalk({boss:true},{id:2},0,['walk',15,1])"),7)
 assert.equal(run("new Set(Array.from({length:16},(_,i)=>authoredGlassWalk({boss:true},{id:2},1,['walk',i,1]))).size"),8)
 for(const s of ["{boss:false},{id:2},1,['walk',3,1]","{boss:true},{id:5},1,['walk',3,1]","{boss:true},{id:2},2,['walk',3,1]","{boss:true},{id:2},1,null"])assert.equal(run('authoredGlassWalk('+s+')'),null)
})
test('standard golden scorpion uses distinct eight-cell source, only for the original guard skin outside Story',()=>{
 const run=setup();assert.equal(run("authoredScorpionWalk({guard:true,skin:26},1,['walk',3,1])"),null)
 run('authoredAtlas("ordinary-scorpion-walk").naturalWidth=912;authoredAtlas("ordinary-scorpion-walk").naturalHeight=456')
 assert.equal(run("authoredScorpionWalk({guard:true,skin:26},0,['walk',15,1])"),7)
 assert.equal(run("new Set(Array.from({length:16},(_,i)=>authoredScorpionWalk({guard:true,skin:26},1,['walk',i,1]))).size"),8)
 for(const s of ["{guard:true,skin:26,boss:true},1,['walk',3,1]","{guard:true,skin:25},1,['walk',3,1]","{guard:true,skin:26},2,['walk',3,1]","{guard:true,skin:26},1,null"])assert.equal(run('authoredScorpionWalk('+s+')'),null)
})
test('Leviathan north and south have dedicated complete frames and rear anchor stays independent of moving tail',()=>{
 const run=setup();assert.equal(run("authoredLeviathanAxial({id:5},2,['walk',3,1])"),null)
 run('authoredAtlas("leviathan-front-walk").naturalWidth=912;authoredAtlas("leviathan-front-walk").naturalHeight=456;authoredAtlas("leviathan-rear-walk").naturalWidth=912;authoredAtlas("leviathan-rear-walk").naturalHeight=456')
 assert.equal(run("authoredLeviathanAxial({id:5},2,['walk',15,1])"),7)
 assert.equal(run("authoredLeviathanAxial({id:5},3,['walk',6,1])"),3)
 for(const s of ["{id:2},2,['walk',3,1]","{id:5},0,['walk',3,1]","{id:5},3,['strike',0,1]","{id:5},3,null"])assert.equal(run('authoredLeviathanAxial('+s+')'),null)
 assert.equal(run('authoredLeviathanAnchor(2)'),200/228)
 assert.equal(run('authoredLeviathanAnchor(3)'),218/228)
})
test('authored atlas pool is lazy, reuses loaded images and bounds ownership without evicting active sheets',()=>{
 const run=setup()
 assert.equal(run('authoredAtlasPool.size'),0)
 assert.equal(run("authoredAtlas('unknown')"),null)
 assert.equal(run("authoredAtlas('leviathan-walk')===authoredAtlas('leviathan-walk')"),true)
 assert.equal(run('authoredAtlasPool.size'),1)
 assert.equal(run("authoredAtlasReady('leviathan-walk')"),false)
 run("authoredAtlas('leviathan-walk').naturalWidth=912;authoredAtlas('leviathan-walk').naturalHeight=456")
 assert.equal(run("authoredAtlasReady('leviathan-walk')"),true)
 assert.equal(run('authoredAtlasPool.size*authoredAtlasCost<=authoredAtlasBudget'),true)
})
test('bounded atlas pool refuses churn at capacity and evicts only a stale least-recently-used entry',()=>{
 const run=setup();const count=run('Math.floor(authoredAtlasBudget/authoredAtlasCost)')
 run("for(let i=0;i<20;i++)authoredAtlasNames.add('fixture-'+i)")
 for(let i=0;i<count;i++)assert.equal(run("!!authoredAtlas('fixture-"+i+"',10)"),true)
 assert.equal(run("authoredAtlas('fixture-12',20)"),null)
 assert.equal(run('authoredAtlasPool.size'),count)
 run("authoredAtlas('fixture-0',8011)")
 assert.equal(run("!!authoredAtlas('fixture-12',8012)"),true)
 assert.equal(run("authoredAtlasPool.has('fixture-0')"),true)
 assert.equal(run("authoredAtlasPool.has('fixture-1')"),false)
 assert.equal(run('authoredAtlasPool.size'),count)
})
test('ordinary Swordsman authored poses preserve exact Story nation/role/skin and existing movement clocks',()=>{
 const run=setup();run('wildsNative=u=>u.native===true')
 const unit="{guard:true,native:true,nation:0,role:0,skin:18}"
 assert.equal(run("authoredHumanSwordsman("+unit+")"),true)
 for(const u of ["{guard:true,native:true,nation:0,role:1,skin:19}","{guard:true,native:true,nation:1,role:0,skin:21}","{guard:true,native:false,nation:0,role:0,skin:18}","{boss:true,guard:true,native:true,nation:0,role:0,skin:18}"])assert.equal(run("authoredHumanSwordsman("+u+")"),false)
 assert.equal(run("authoredHumanPose("+unit+",1,['walk',3,1])"),null)
 for(const n of ['human-swordsman-walk','human-swordsman-action'])run('authoredAtlas("'+n+'").naturalWidth=912;authoredAtlas("'+n+'").naturalHeight=456')
 const frames=run("Array.from({length:16},(_,i)=>authoredHumanPose("+unit+",1,['walk',i,1]).cell)")
 assert.equal(new Set(frames).size,8)
 assert.equal(run("authoredHumanPose("+unit+",0,['strike',0,1]).cell"),4)
 assert.equal(run("authoredHumanPose("+unit+",1,['wind',0,1]).cell"),3)
 assert.equal(run("authoredHumanPose("+unit+",1,['strike',0,1/6]).cell"),7)
 assert.equal(run("authoredHumanPose("+unit+",2,['walk',3,1])"),null)
 assert.equal(run("authoredHumanPose("+unit+",1,null)"),null)
})
test('Swordsman north and south have dedicated complete walking poses and never mirror or borrow side action frames',()=>{
 const run=setup();run('wildsNative=u=>u.native===true')
 const unit="{guard:true,native:true,nation:0,role:0,skin:18}"
 for(const n of ['human-swordsman-front-walk','human-swordsman-rear-walk'])run('authoredAtlas("'+n+'").naturalWidth=912;authoredAtlas("'+n+'").naturalHeight=456')
 for(const [axis,name] of [[2,'human-swordsman-rear-walk'],[3,'human-swordsman-front-walk']]){
  assert.equal(run("authoredHumanPose("+unit+","+axis+",['walk',15,1])?.name"),name)
  assert.equal(run("new Set(Array.from({length:16},(_,i)=>authoredHumanPose("+unit+","+axis+",['walk',i,1])?.cell)).size"),8)
  for(const k of ["['wind',0,1]","['strike',0,1]","null"])assert.equal(run("authoredHumanPose("+unit+","+axis+","+k+")"),null)
 }
})
test('ordinary golden scorpion axial walk uses dedicated sheets, never the named boss or Story unit',()=>{
 const run=setup();const u="{guard:true,skin:26}"
 for(const n of ['ordinary-scorpion-front-walk','ordinary-scorpion-rear-walk']){
  assert.equal(run("!!authoredAtlas('"+n+"')"),true)
  run('authoredAtlas("'+n+'").naturalWidth=912;authoredAtlas("'+n+'").naturalHeight=456')
 }
 for(const axis of [2,3]){
  assert.equal(run("new Set(Array.from({length:16},(_,i)=>authoredScorpionWalk("+u+","+axis+",['walk',i,1]))).size"),8)
  for(const other of ["{guard:true,skin:26,boss:true}","{guard:true,skin:25}"])assert.equal(run("authoredScorpionWalk("+other+","+axis+",['walk',7,1])"),null)
  assert.equal(run("authoredScorpionWalk("+u+","+axis+",['strike',1,1])"),null)
 }
})
test('Frostveil Ice Lancer uses separate original painted side art and preserves exact Story skin identity',()=>{
 const run=setup();run('wildsNative=u=>u.native===true')
 const u="{guard:true,native:true,nation:1,role:0,skin:21}"
 assert.equal(run("authoredElfLancer("+u+")"),true)
 assert.equal(run("authoredElfPose("+u+",1,['walk',3,1])"),null)
 for(const n of ['elf-lancer-walk','elf-lancer-action'])run('authoredAtlas("'+n+'").naturalWidth=912;authoredAtlas("'+n+'").naturalHeight=456')
 for(const axis of [0,1]){
  assert.equal(run("new Set(Array.from({length:16},(_,i)=>authoredElfPose("+u+","+axis+",['walk',i,1]).cell)).size"),8)
  assert.equal(run("authoredElfPose("+u+","+axis+",['wind',0,1]).cell"),3)
  assert.equal(run("authoredElfPose("+u+","+axis+",['strike',0,1]).cell"),4)
 }
 for(const v of ["{guard:true,native:true,nation:0,role:0,skin:18}","{guard:true,native:true,nation:1,role:1,skin:22}","{guard:true,native:false,nation:1,role:0,skin:21}","{boss:true,native:true,nation:1,role:0,skin:21}"])assert.equal(run("authoredElfPose("+v+",1,['walk',3,1])"),null)
 assert.equal(run("authoredElfPose("+u+",2,['walk',3,1])"),null)
})
test('Frostveil elf axial walking retains dedicated front and rear art without side action substitution',()=>{
 const run=setup();run('wildsNative=u=>u.native===true')
 const u="{guard:true,native:true,nation:1,role:0,skin:21}"
 for(const n of ['elf-lancer-front-walk','elf-lancer-rear-walk']){
  assert.equal(run("!!authoredAtlas('"+n+"')"),true)
  run('authoredAtlas("'+n+'").naturalWidth=912;authoredAtlas("'+n+'").naturalHeight=456')
 }
 for(const [axis,name] of [[2,'elf-lancer-rear-walk'],[3,'elf-lancer-front-walk']]){
  assert.equal(run("authoredElfPose("+u+","+axis+",['walk',15,1])?.name"),name)
  assert.equal(run("new Set(Array.from({length:16},(_,i)=>authoredElfPose("+u+","+axis+",['walk',i,1])?.cell)).size"),8)
  for(const key of ["['wind',0,1]","['strike',0,1]","null"])assert.equal(run("authoredElfPose("+u+","+axis+","+key+")"),null)
 }
})
test('Glass Fang axial uses eight separate green boss frames, never ordinary golden scorpion',()=>{
 const run=setup();const u="{boss:true}"
 for(const n of ['glass-fang-front-walk','glass-fang-rear-walk']){
  assert.equal(run("!!authoredAtlas('"+n+"')"),true)
  run('authoredAtlas("'+n+'").naturalWidth=912;authoredAtlas("'+n+'").naturalHeight=456')
 }
 for(const axis of [2,3]){
  assert.equal(run("new Set(Array.from({length:16},(_,i)=>authoredGlassWalk("+u+",{id:2},"+axis+",['walk',i,1]))).size"),8)
  assert.equal(run("authoredGlassWalk({boss:false},{id:2},"+axis+",['walk',7,1])"),null)
  assert.equal(run("authoredGlassWalk("+u+",{id:5},"+axis+",['walk',7,1])"),null)
  assert.equal(run("authoredGlassWalk("+u+",{id:2},"+axis+",['strike',1,1])"),null)
 }
})
