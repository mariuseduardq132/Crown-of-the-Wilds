const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const read=name=>fs.readFileSync(__dirname+'/../js/'+name+'.js','utf8')
test('return to baked preset keeps ground, zoom cache and tracks, then a real change rebuilds once',()=>{
 const src=read('terrain')
 for(const initial of ['High','Medium','Low']){
  let change,close,clears=0
  const quality={value:initial,addEventListener(_,fn){change=fn}}
  const options={open:true,addEventListener(_,fn){assert(!close);close=fn}}
  const ground={bakedQuality:initial},detailTile={},tracks=[1]
  const c={quality,options,ground,detailTile,tracks,groundBase:{},cachedScenery:{},landKey:'a',fadingGround:null,propCache:{clear(){clears++}}}
  vm.runInNewContext(src.slice(src.indexOf("quality.addEventListener('change',"),src.indexOf('// At overview scale')),c)
  const other=initial==='High'?'Medium':'High'
  quality.value=other;change();quality.value=initial;change()
  options.open=false;close();close=null
  assert.equal(clears,0);assert.equal(c.ground,ground);assert.equal(c.detailTile,detailTile);assert.equal(tracks.length,1)
  options.open=true;quality.value=other;change();assert.equal(clears,0)
  options.open=false;close();assert.equal(clears,1);assert.equal(c.ground,null)
 }
})
test('lava frames inherit basalt alpha once and use the rock footprint on both facings',()=>{
 const mask={},masks=[],draws=[],flips=[]
 const c={quality:{value:'High'},WildsTextures:{},pilotMotion:()=>true,
  basaltFrame:n=>{assert.equal(n,6);return mask},basaltFlipped:x=>x===10,
  WildsSurfaceArt:{prepareLiquidAnimation:()=>({frames:Array.from({length:8},()=>({width:8,emissive:{data:new Uint8ClampedArray(256).fill(255)}}))})},
  document:{createElement:()=>({getContext:()=>({createImageData:()=>({data:new Uint8ClampedArray(256)}),putImageData(){},
   drawImage(img){assert.equal(this.globalCompositeOperation,'destination-in');assert.equal(img,mask);if(arguments[1]===0&&arguments[2]===0)masks.push(img)}})})}}
 vm.runInNewContext(read('procedural-scene'),c)
 for(const x of [10,20])c.registerProceduralLava(x,30,5,6)
 c.prepareProceduralLava();c.prepareProceduralLava();assert.equal(masks.length,8)
 const g={save(){},restore(){},globalAlpha:1,translate(){},scale(x){flips.push(x)},drawImage(_,x,y,w,h){draws.push([x,y,w,h])}}
 c.paintProceduralLava(g,0)
 assert.deepEqual(draws,Array(2).fill([-8.125,-10.4,16.25,12.35]))
 assert.deepEqual(flips,[-1,1])
})
