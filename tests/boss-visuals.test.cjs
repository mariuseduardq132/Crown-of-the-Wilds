const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const src=fs.readFileSync(__dirname+'/../js/legions.js','utf8'),systems=fs.readFileSync(__dirname+'/../js/systems.js','utf8'),heraldry=fs.readFileSync(__dirname+'/../js/heraldry.js','utf8')
function setup(){const c=vm.createContext({Math,Map,Set,Float32Array,Uint8ClampedArray,Image:class{},clamp:(n,a,b)=>Math.max(a,Math.min(b,n))});vm.runInContext(src.slice(0,src.indexOf('function drawRanks')),c);return {c,run:s=>vm.runInContext(s,c)}}
test('all real named wardens and royal champions resolve distinct visual profiles, ordinary units and unknown bosses untouched',()=>{
 const {run}=setup(),titles=[...new Set([...systems.match(/const wardens=\[(.*?)\]/)[1].matchAll(/'([^']+)'/g)].map(x=>x[1]).concat(['Morga','Seneth','Varkhul']))]
 assert.equal(titles.length,11);const ids=titles.map(t=>run(`bossVisual({boss:true,title:${JSON.stringify(t)}}).id`));assert.equal(new Set(ids).size,11)
 for(const title of titles)assert.equal(run(`bossVisual({title:${JSON.stringify(title)}})`),null)
 assert.equal(run('bossVisual({boss:true,title:"legacy unknown"})'),null)
 assert.match(src,/named-boss:\$\{design.id\}:\$\{axis\}:\$\{side\}/)
})
test('named material treatment is deterministic, local and preserves all source alpha and untouched border pixels',()=>{
 const {c,run}=setup(),w=28,h=28,colors=[[110,110,110],[130,80,150],[170,120,45],[70,160,100],[80,115,180],[180,80,55],[220,220,220]],d=new Uint8ClampedArray(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const rgb=colors[x%colors.length],k=(y*w+x)*4;d.set([...rgb,x===0?0:255],k)}
 c.w=w;c.h=h;const fingerprints=new Set()
 for(let id=0;id<11;id++){
  c.d=d.slice();c.id=id;run('bossMaterialPixels(d,w,h,Object.values(bossVisuals).find(p=>p.id===id))');const a=c.d.slice();assert.notDeepEqual(a,d,`material ${id}`)
  for(let i=0;i<d.length;i+=4){assert.equal(a[i+3],d[i+3]);if(d[i+3]===0||i<4*w)assert.deepEqual(a.slice(i,i+4),d.slice(i,i+4))}
  c.d=d.slice();run('bossMaterialPixels(d,w,h,Object.values(bossVisuals).find(p=>p.id===id))');assert.deepEqual(a,c.d);fingerprints.add(Buffer.from(a).toString('base64'))
 }
 assert.equal(fingerprints.size,11)
})
test('only known boss sprites use the separate cached atlas and planted footprint, no gameplay modifications',()=>{
 assert.match(src,/if\(design&&drawBossAtlas\(g,design,axis\)\)return finishBossMiniature/)
 assert.match(src,/if\(design\)namedBossShadow\(c,u,z,light,bossFrame,quality.value\)/)
 assert.match(heraldry,/function footedActor\(u\).*bossVisual\(u\)/)
 assert.match(heraldry,/const namedBoss=typeof bossVisual==='function'&&bossVisual\(u\),rig=namedBoss\?null:jointPlan\(u\)/)
 assert.match(heraldry,/const axial=!namedBoss&&!plan/)
 assert.doesNotThrow(()=>new vm.Script(src));assert.doesNotThrow(()=>new vm.Script(heraldry))
})

test('only named champions grow at overview and royal size; ordinary and unknown legacy sizes and markers are unchanged',()=>{
 const {run}=setup();for(const title of run('Object.keys(bossVisuals)')){
 assert.equal(run(`troopDisplaySize({boss:true,title:${JSON.stringify(title)}},0)`),25);assert.equal(run(`troopDisplaySize({boss:true,royalBoss:true,title:${JSON.stringify(title)}},0)`),35)
 }
 assert.equal(run('troopDisplaySize({boss:true,title:"unknown"},0)'),19);assert.equal(run('troopDisplaySize({boss:true,royalBoss:true},0)'),27);assert.equal(run('troopDisplaySize({},0)'),11.5);assert.equal(run('troopMarkerSize({boss:true,title:"Varkhul"})'),19)
})
test('modeled boss form preserves alpha and existing border, with bounded local bevel light',()=>{
 const {c,run}=setup(),w=32,h=32,d=new Uint8ClampedArray(w*h*4);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4,v=80+(x%4)*24;d.set([v,v+6,v+9,x<3||x>28?0:255],k)}c.w=w;c.h=h;c.d=d.slice();run('bossFormPixels(d,w,h,bossVisuals.Thornheart)');assert.notDeepEqual(c.d,d);for(let i=0;i<d.length;i++){if(i%4===3)assert.equal(c.d[i],d[i]);else assert(Math.abs(c.d[i]-d[i])<=30)}
})
test('champion finishing preserves the original painted material and does not stamp overlapping geometric overlays',()=>{
 const s=fs.readFileSync(require.resolve('../js/legions.js'),'utf8'),finish=s.slice(s.indexOf('function finishBossMiniature'),s.indexOf('// Anatomical masks',s.indexOf('function finishBossMiniature')));assert.match(finish,/bossMaterialPixels/);assert.match(finish,/bossFormPixels/);assert.doesNotMatch(finish,/bossRelief\(g,design,axis/)
})
test('isolated faint atlas specks are removed, but original opaque pixels and edge antialias remain',()=>{
 const s=fs.readFileSync(require.resolve('../js/legions.js'),'utf8'),start=s.indexOf('function cleanBossMatte'),end=s.indexOf('function finishBossMiniature',start);assert(start>=0&&end>start);const ctx=vm.createContext({Math,Uint8ClampedArray});vm.runInContext(s.slice(start,end),ctx);const w=12,h=12,a=new Uint8ClampedArray(w*h*4);a[(6*w+6)*4+3]=255;a[(6*w+7)*4+3]=10;a[(1*w+1)*4+3]=12;ctx.a=a;vm.runInContext('cleanBossMatte(a,12,12)',ctx);assert.equal(a[(6*w+6)*4+3],255);assert.equal(a[(6*w+7)*4+3],10);assert.equal(a[(1*w+1)*4+3],0)
})
