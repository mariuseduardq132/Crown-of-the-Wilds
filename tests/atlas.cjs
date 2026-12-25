const fs=require('node:fs'),assert=require('node:assert/strict')
const routes=fs.readFileSync('js/routes.js','utf8'),campaign=fs.readFileSync('js/campaign.js','utf8')
const plan=new Function(routes.slice(routes.indexOf('const atlasRoads'),routes.indexOf('function localRivals'))+
 campaign.slice(campaign.indexOf('function conquestPlan'),campaign.indexOf('async function paintConquests'))+
 'return {campaignPins,conquestPlan}')()
for(let f=0;f<8;f++)for(let ch=0;ch<2;ch++){
 const at=plan.conquestPlan(f,ch)
 plan.campaignPins(f,ch).forEach(([x,y],i)=>assert.equal(at(x,y),i+1,'flag '+[f,ch,i]))
 const sizes=new Uint32Array(13)
 for(let y=0;y<=941;y+=2)for(let x=0;x<=1672;x+=2){
  const turn=at(x*100/1672,y*100/941)
  assert(turn>=1&&turn<=12)
  sizes[turn]++
 }
 assert(sizes.slice(1).every(v=>v>1000))
}
console.log('16 atlases, 192 flags, every sample assigned')
for(let f=0;f<4;f++){
 const at=plan.conquestPlan(f,0)
 const capital=at(78,76)
 for(let y=78;y<100;y++)for(let x=74;x<100;x++)assert.equal(at(x,y),capital,'Violet coast')
}
const villages=new Function(campaign.slice(campaign.indexOf('const atlasSettlements'),campaign.indexOf('function paintVillages'))+'return occupiedVillages')()
for(let f=0;f<8;f++)for(let ch=0;ch<2;ch++){
 const at=plan.conquestPlan(f,ch)
 const sites=n=>villages(f,ch,n,720,405,at)
 assert.equal(sites(0).length,0)
 const all=sites(12)
 assert.equal(all.length,(f>=4)!==!!ch?11:18)
 for(let n=1;n<=12;n++){
  assert.deepEqual(sites(n),all.filter(([x,y])=>at(x/7.2,y/4.05)<=n))
 }
}
console.log('Village ownership follows all 192 victories')
