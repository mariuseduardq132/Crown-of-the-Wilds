const fs=require('node:fs'),assert=require('node:assert/strict')
const routes=fs.readFileSync('js/routes.js','utf8'),campaign=fs.readFileSync('js/campaign.js','utf8')
const plan=new Function(routes.slice(routes.indexOf('const atlasRoads'),routes.indexOf('function localRivals'))+
 campaign.slice(campaign.indexOf('function conquestPlan'),campaign.indexOf('async function paintConquests'))+
 'return {campaignPins,conquestPlan}')()
for(let f=0;f<8;f++)for(let ch=0;ch<2;ch++){
 const at=plan.conquestPlan(f,ch)
 plan.campaignPins(f,ch).forEach(([x,y],i)=>assert.equal(at(x,y),i+1,'flag '+[f,ch,i]))
 const sizes=new Uint32Array(plan.campaignPins(f,ch).length+1)
 for(let y=0;y<=941;y+=2)for(let x=0;x<=1672;x+=2){
  const turn=at(x*100/1672,y*100/941)
  assert(turn>=1&&turn<sizes.length)
  sizes[turn]++
 }
 assert(sizes.slice(1).every(v=>v>1000))
}
console.log('16 atlases, 224 flags, every sample assigned')
for(let f=0;f<4;f++){
 const at=plan.conquestPlan(f,0)
 const capital=at(78,76)
 for(let y=78;y<100;y++)for(let x=74;x<100;x++)assert([capital,15].includes(at(x,y)),'Violet capital or optional coastal province')
}
const villages=new Function(campaign.slice(campaign.indexOf('const atlasSettlements'),campaign.indexOf('// Every sample'))+'return occupiedVillages')()
for(let f=0;f<8;f++)for(let ch=0;ch<2;ch++){
 const at=plan.conquestPlan(f,ch)
 const sites=n=>villages(f,ch,n,720,405,at)
 assert.equal(sites(0).length,0)
 const all=sites(16)
 assert.equal(all.filter(s=>s[3]==='castle').length,4)
 assert.equal(all.length,f>=4?11:18)
 for(let n=1;n<=16;n++){
  assert.deepEqual(sites(n),all.filter(([x,y])=>at(x/7.2,y/4.05)<=n))
 }
}
console.log('Village ownership follows all 224 victories')
const makeMasks=new Function(campaign.slice(campaign.indexOf('function provinceMasks'),campaign.indexOf('function applyProvinces'))+'return provinceMasks')()
for(let f=0;f<8;f++)for(let ch=0;ch<2;ch++){
 const at=plan.conquestPlan(f,ch),cols=360,rows=203
 const sites=villages(f,ch,16,720,405,at)
 const owners=Uint8Array.from({length:cols*rows},(_,i)=>at(i%cols*200/720,Math.floor(i/cols)*200/405))
 const coverage=new Uint8Array(cols*rows)
 const {masks}=makeMasks(owners,cols,rows,sites,720,405,f>=4?plan.campaignPins(f,ch):[])
 for(const m of masks){
  assert(m.alpha.some(a=>a>0))
  for(let y=0;y<m.height;y++)for(let x=0;x<m.width;x++)coverage[(y+m.top)*cols+x+m.left]+=m.alpha[y*m.width+x]
 }
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
  assert.equal(coverage[y*cols+x],1,'missing or duplicated province coverage')
 }
}
console.log('All 224 masks cover both continents exactly, including coasts')
