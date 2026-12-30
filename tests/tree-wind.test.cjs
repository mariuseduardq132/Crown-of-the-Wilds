const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const src=fs.readFileSync(__dirname+'/../js/settlements.js','utf8'),terrain=fs.readFileSync(__dirname+'/../js/terrain.js','utf8')
function harness(){
 const c=vm.createContext({Math,Map,WeakMap,Uint8ClampedArray,Uint8Array,quality:{value:'High'},treeSway:()=>.038,clamp:(v,a,b)=>Math.max(a,Math.min(b,v))})
 vm.runInContext(src.slice(src.indexOf('const treeCanopyLimits'),src.indexOf('function treeFrame')),c)
 return c
}
test('all tree species keep lower trunk/root rows exactly static, with spatially varying branch and leaf motion',()=>{
 const c=harness()
 for(let s=0;s<16;s++){
  const at=(x,y)=>vm.runInContext(`treeCanopyWeight(${s},${x},${y})`,c)
  for(const x of [.05,.2,.4,.5,.75,.9])assert.equal(at(x,.72),0)
  assert(at(.24,.12)>0);assert(at(.70,.12)>0)
  assert.notEqual(at(.24,.18),at(.70,.18))
 }
 assert.equal(vm.runInContext('treeCanopyWeight(8,.32,.38)',c),0,'palm trunk remains planted below fronds')
 assert.equal(vm.runInContext('treeCanopyWeight(14,.46,.39)',c),0,'bare central trunk does not drift')
})
test('actual warped RGBA retains each fixed root pixel exactly including transparency; only canopy changes',()=>{
 const c=harness(),w=52,h=52,pad=3,data=new Uint8ClampedArray(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let k=(y*w+x)*4;data[k]=x*4;data[k+1]=y*4;data[k+2]=120;data[k+3]=x>5&&x<46?255:0}
 c.data=data;c.w=w;c.h=h;c.pad=pad
 const out=vm.runInContext('treeWindPixels(data,w,h,pad,0,6)',c),neutral=vm.runInContext('treeWindPixels(data,w,h,pad,0,0)',c)
 const stride=(w+pad*2)*4
 assert.notDeepEqual(out.slice(0,stride*25),neutral.slice(0,stride*25))
 assert.deepEqual(out.slice(stride*36),neutral.slice(stride*36))
 assert.deepEqual(neutral.slice(stride*36+pad*4,stride*36+pad*4+w*4),data.slice(w*36*4,w*37*4))
})
test('both actual tree render paths use canopy frames, not a whole-sprite shear',()=>{
 assert.doesNotThrow(()=>new vm.Script(terrain))
 assert(!/transform\(1,0,treeSway/.test(terrain))
 assert.match(terrain,/treeArt\(c,p,true,wind\)/)
 assert.match(terrain,/paintTreeWind\(c,tree,/)
})
test('cold material treatment accents only local leaf/bark pixels, never changes alpha, and is bounded',()=>{
 const c=harness(),w=16,h=16,d=new Uint8ClampedArray(w*h*4)
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){let k=(y*w+x)*4;d.set(y<6?[60+x*4,120+x*4,43,255]:y<12?[95+x*3,70+x*2,43,255]:[120,120,120,255],k)}
 c.d=d;c.w=w;c.h=h;const original=d.slice();vm.runInContext('treeMaterialPixels(d,w,h,0)',c)
 assert.notDeepEqual(d.slice(0,12*w*4),original.slice(0,12*w*4))
 for(let i=0;i<d.length;i++){if(i%4===3)assert.equal(d[i],original[i]);else assert(Math.abs(d[i]-original[i])<=7)}
 assert.deepEqual(d.slice(13*w*4),original.slice(13*w*4))
})
test('restricted-canvas fallback never shears lower trunk and roots, uses at most nine bounded blits',()=>{
 const c=harness(),draws=[],transforms=[];c.source={width:100,height:100};c.g={setTransform(...a){transforms.push(a)},drawImage(...a){draws.push(a)}}
 vm.runInContext('treeWindFallback(g,source,8,6,5)',c)
 assert.equal(draws.length,9);assert.deepEqual(transforms.at(-1),[1,0,0,1,0,0]);assert(draws.at(-1)[2]<=24,'entire palm trunk below fronds is static')
 assert.deepEqual(draws.at(-1).slice(5),[5,draws.at(-1)[2],100,100-draws.at(-1)[2]])
})
