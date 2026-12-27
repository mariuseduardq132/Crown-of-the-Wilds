const test=require('node:test'),assert=require('node:assert/strict')
const {makeHarness}=require('./wilds-balance-audit.cjs')
test('all 192 existing fields preserve authored geometry; base campaigns start in a compact connected territory',()=>{
 const revised=makeHarness(),original=makeHarness(undefined,true);let reduced=0;const changedRealms=new Set()
 for(let faction=0;faction<8;faction++)for(let level=0;level<24;level++){
  const id=[faction,level],base=JSON.stringify(id)
  original.setup(faction,level);const before=original.snapshot()
  revised.setup(faction,level);const after=revised.snapshot()
  for(const key of ['geometry','links','lanes','deadline','origin','forts','enemyForts'])assert.deepEqual(after[key],before[key],base+' '+key)
  assert.equal(after.owners[after.origin][0],1,base);assert(after.income>0,base)
  if(faction>=4||level>=12||level<2)assert.equal(after.wallet,before.wallet,base)
  else assert(after.wallet>=before.wallet&&after.wallet-before.wallet<=55,base+' bounded supply')
  const changed=after.owners.map((a,i)=>a[0]!==before.owners[i][0]?i:-1).filter(i=>i>=0)
  if(faction<4&&level<12){
   assert(after.player>=1&&after.player<=((after.geometry.length>=11&&(level===8||faction===1&&level===5))?3:2),base)
   if(changed.length)reduced++
   for(const i of changed){assert.equal(before.owners[i][0],1,base);assert(after.owners[i][0]>1,base);assert(!after.geometry[i][2],base)}
   const reached=new Set([after.origin]);for(const a of reached)for(const e of after.links){if(!e.includes(a))continue;const b=e[e[0]===a?1:0];if(after.owners[b][0]===1)reached.add(b)}
   assert.equal(reached.size,after.player,base+' contiguous')
  }else{
   assert(changed.length<=1,base)
   if(level<2||before.player<4)assert.equal(changed.length,0,base)
   if(!changed.length)continue
   changedRealms.add(faction)
   const [i]=changed,side=after.owners[i][0]
   assert.equal(before.owners[i][0],1,base);assert(side>1,base)
   assert(!after.geometry[i][2]&&!after.geometry[i][3],base)
   assert.equal(after.player,before.player-1,base)
   assert.equal(after.enemy,before.enemy+1,base)
   assert(after.player>=3,base)
   assert(before.links.some(e=>e.includes(i)&&before.owners[e[e[0]===i?1:0]][0]===side),base)
  }
 }
 assert(reduced>=10,'opening cap applied');assert(changedRealms.size>=4,'legacy expansions keep original curated transfers')
})
test('six royal finales have one castle and a single opposing nation with a larger starting territory',()=>{
 const h=makeHarness()
 for(const [f,j,e,count] of [[0,11,3,2],[1,11,3,1],[2,11,3,1],[3,9,0,1],[3,10,1,2],[3,11,2,2]]){h.setup(f,j);const a=h.snapshot();assert.equal(a.player,count);assert.equal(a.forts,1);assert.equal(a.enemyForts,1);assert(a.enemy>a.player);assert(a.owners.every(([side,nation])=>side===1&&nation===f||side===2&&nation===e),[f,j])}
})
