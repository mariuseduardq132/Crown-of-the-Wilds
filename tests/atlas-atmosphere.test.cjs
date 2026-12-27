const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const source=fs.readFileSync(path.join(__dirname,'../js/campaign.js'),'utf8')
const code=source.slice(source.indexOf('// Ambient details follow'),source.indexOf('async function paintConquests'))
const {atlasAtmospherePlan,atlasPaintedWater,atlasAmbienceClaimed}=new Function(code+'\nreturn {atlasAtmospherePlan,atlasPaintedWater,atlasAmbienceClaimed}')()
const rgba=(r,g,b)=>[r,g,b,255]
function makeLayer(f,dry=true,claim=false){
 const w=720,h=405,cols=360,rows=203
 function painting(){const data=new Uint8ClampedArray(w*h*4);for(let j=0;j<data.length;j+=4)data.set(rgba(138,113,80),j);return {data}}
 const base=painting(),land=painting()
 const masks=[{left:0,top:0,width:cols,height:rows,alpha:new Uint8Array(cols*rows).fill(1)}]
 if(!dry)for(let y=79;y<96;y++)for(let x=225;x<280;x++)base.data.set(rgba(30,148,171),(y*w+x)*4)
 return {f,w,h,base,land,masks,cols,rows,owners:new Uint8Array(cols*rows).fill(1),claimed:[claim]}
}
test('dry pixels never receive animated water glints',()=>{
 assert.equal(atlasPaintedWater([135,105,82]),false)
 assert.equal(atlasPaintedWater([188,202,209]),false)
 assert.equal(atlasPaintedWater([32,134,168]),true)
 assert.deepEqual(atlasAtmospherePlan(makeLayer(0)).ripples,[])
})
test('ripples are bounded, deterministic and only follow matching visible water',()=>{
 const layer=makeLayer(0,false)
 const art=atlasAtmospherePlan(layer)
 assert(art.ripples.length>0&&art.ripples.length<=32)
 assert.deepEqual(art,atlasAtmospherePlan(layer))
 for(const [x,y,w] of art.ripples)assert(x-w>=225&&x+w<280&&y>=79&&y<96)
 assert.deepEqual(atlasAtmospherePlan({...layer,claimed:[true]}).ripples,[])
})
test('smoke only originates at anchors of the visible painting',()=>{
 assert(atlasAtmospherePlan(makeLayer(0)).smoke.length>0)
 assert.deepEqual(atlasAtmospherePlan(makeLayer(0,true,true)).smoke,[])
 const shore=makeLayer(4,true,true)
 assert(atlasAmbienceClaimed(shore,125,36))
 assert(atlasAtmospherePlan(shore).smoke.length>0)
 assert.deepEqual(atlasAtmospherePlan({...shore,claimed:[false]}).smoke,[])
})
test('mixed ownership uses current cell, including the two-pixel mask boundary',()=>{
 const layer=makeLayer(3,false,false)
 layer.claimed=[false,true]
 for(let y=0;y<layer.rows;y++)for(let x=0;x<layer.cols;x++)layer.owners[y*layer.cols+x]=x>=125?2:1
 assert.equal(atlasAmbienceClaimed(layer,249.99,85),false)
 assert.equal(atlasAmbienceClaimed(layer,250,85),true)
 const {ripples}=atlasAtmospherePlan(layer)
 assert(ripples.every(([x,y,r])=>x+r<250))
})
test('ambience is replaced behind trails, stays decorative and honours reduced motion',()=>{
 let removed=0,after=[]
 const atlas={querySelector:s=>{assert.equal(s,'.atlasAtmosphere');return {remove(){removed++}}}}
 const document={createElementNS:(ns,tag)=>({ns,tag,attributes:{},classList:{add(c){this.value=c}},setAttribute(k,v){this.attributes[k]=v}})}
 const paint=new Function('atlas','document',code+'return paintAtlasAtmosphere')(atlas,document)
 const layer=makeLayer(0,false)
 layer.surface={after(svg){after.push(svg)}}
 paint(layer);paint(layer)
 assert.equal(removed,2);assert.equal(after.length,2)
 assert.equal(after[1].attributes['aria-hidden'],'true');assert.equal(after[1].attributes.viewBox,'0 0 720 405')
 assert.match(after[1].innerHTML,/atlasRipple/);assert.match(after[1].innerHTML,/atlasSmoke/)
 const css=fs.readFileSync(path.join(__dirname,'../css/campaign.css'),'utf8')
 assert.match(css,/#atlas \.atlasAtmosphere\{[^}]*pointer-events:none/)
 assert.match(css,/\.stillMenus #atlas \.atlasAtmosphere\{display:none\}/)
 assert.doesNotMatch(css,/@media\(prefers-reduced-motion:reduce\)\{#atlas \.atlasAtmosphere\{display:none\}\}/) // effective class honours explicit On
})
