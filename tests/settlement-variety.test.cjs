const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
const part=(n,a,b)=>{const s=read(n),i=s.indexOf(a);return s.slice(i,b?s.indexOf(b,i):undefined)}
const source=`let nodes,session='Story',grove,woodPlan,districts,fadingGround,lastRadar,level,enemy,route,faction,oldLayout=false,sideMission=-1;const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);`+read('plots')+read('army')+part('battle','function stats','function strike')+read('routes')+read('navigation')+part('terrain','const ROAD','function landscape')+part('strongholds','function expandMap','function ruin')+part('chronicle','const frontierOrders')+part('campaign','function expedition','function battle')+`let team,time,run,badges,arrived=0,tries=0,marchRate=.58;
return {setup(f,n,resume=false){session='Story';sideMission=-1;faction=f;level=n;enemy=campaignEnemy(n,f);plan(resume);makeGrid();layoutPlots();return {positions:nodes.map(a=>[a.x,a.y]),roles:nodes.map(a=>[!!a.castle,!!a.tower,a.o]),bases:campaignBases(),links:links.map(e=>e.slice()),lanes:lanes.map(l=>l.map(p=>[p.x,p.y])),crossings:crossings.map(p=>[p.x,p.y]),lots:lots.map(p=>[nodes.indexOf(p.a),p.x,p.y])}}}`
const h=new Function(source)()
test('only eligible larger fresh missions specialize one ordinary site, preserving all roads and capitals',()=>{
 let changed=0
 for(let n=0;n<24;n++)for(let f=0;f<8;f++){
  const old=h.setup(f,n,true),fresh=h.setup(f,n,false)
  for(const key of ['positions','bases','links','lanes','crossings'])assert.deepEqual(fresh[key],old[key],`${key} ${f}/${n}`)
  const extra=fresh.roles.map((a,i)=>a[1]&&!old.roles[i][1]?i:-1).filter(i=>i>=0)
  assert(extra.length<=1)
  assert.deepEqual(fresh.roles.map(a=>a[0]),old.roles.map(a=>a[0]))
  assert.deepEqual(fresh.roles.map(a=>a[2]),old.roles.map(a=>a[2]))
  for(const i of extra){assert(!old.roles[i][0]&&!old.roles[i][1]);assert(!old.bases.includes(i));assert([5,9,13,19,21].includes(n));assert(fresh.roles.length>=10);changed++}
  // Re-running identical fresh missions is deterministic.
  assert.deepEqual(h.setup(f,n,false).roles,fresh.roles)
 }
 assert.equal(changed,14,'only the curated Normal/Hard checked maps gain towers')
 assert.equal(h.setup(0,5).roles.filter(a=>a[1]).length,2,'the shown large icy-front example gains a tower')
})
test('resume uses legacy geometry and does not invent a tower on a saved village',()=>{
 assert.match(read('core'),/function init\(resumeSaved=false\)\{plan\(resumeSaved\)/)
 assert.match(read('campaign'),/screenOf\(game\);init\(resumeSaved\)/)
 assert.equal(h.setup(0,5,true).roles.filter(a=>a[1]).length,1)
})
test('castle art varies by stable map location and mission; tiers still progress distinctly',()=>{
 const s=read('landscape'),start=s.indexOf('function castleVariant('),end=s.indexOf('function castleMaterialDetail(',start)
 assert(start>=0&&end>start)
 const x=vm.createContext({Math});vm.runInContext(s.slice(start,end),x)
 const run=(n,f,i,t)=>vm.runInContext(`castleVariant(${n},${f},${i},${t},'Story')`,x)
 for(let f=0;f<8;f++)for(let i=0;i<8;i++){
  const styles=new Set();for(let n=2;n<24;n++){
   const first=run(n,f,i,1),second=run(n,f,i,2),third=run(n,f,i,3)
   assert([-1,0,1].includes(first.design));assert([0,1].includes(second.design));assert.equal(third.design,-1)
   assert(first.design!==second.design);assert.equal(run(n,f,i,1).material,first.material);styles.add(first.design)
  }assert.equal(styles.size,3,'three visibly different designs over campaign')
 }
 assert.equal(run(0,0,0,1).design,-1)
})

test('new masonry patina modifies opaque neutral stone only and preserves alpha / fallback',()=>{
 const s=read('landscape'),start=s.indexOf('function castleMaterialDetail('),end=s.indexOf('function settlementFrame(',start)
 const cx=vm.createContext({Math});vm.runInContext(s.slice(start,end),cx)
 const pixels=new Uint8ClampedArray(424*424*4),k=(100*424+120)*4,m=(101*424+122)*4
 for(let i=0;i<pixels.length;i+=4){pixels[i]=135;pixels[i+1]=130;pixels[i+2]=122;pixels[i+3]=255}
 pixels.set([255,0,180,255],k);pixels.set([135,130,122,31],m)
 const old=pixels.slice(),image={data:pixels};let writes=0
 cx.g={getImageData(){return image},putImageData(){writes++}};vm.runInContext('castleMaterialDetail(g,0,2)',cx)
 assert.equal(writes,1);assert.deepEqual(pixels.slice(k,k+4),old.slice(k,k+4));assert.deepEqual(pixels.slice(m,m+4),old.slice(m,m+4))
 assert.notDeepEqual(pixels,old);for(let i=3;i<pixels.length;i+=4)assert.equal(pixels[i],old[i])
 cx.g={getImageData(){throw Error('file origin')}};assert.doesNotThrow(()=>vm.runInContext('castleMaterialDetail(g,0,2)',cx))
 assert.match(s,/if\(castle&&cache.size>16\)cache.delete/);
})
