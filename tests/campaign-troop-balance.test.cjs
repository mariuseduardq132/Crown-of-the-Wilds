const test=require('node:test'),assert=require('node:assert/strict')
const {makeHarness}=require('./wilds-balance-audit.cjs')
test('native and guild company prices/statistics are finite; the exceptionally efficient ranged guild troop is priced closer to its peers',()=>{
 const rows=makeHarness().unitProfiles()
 assert.equal(rows.length,92)
 assert(rows.every(r=>[r.cost,r.hp,r.attack,r.radius,r.speed].every(x=>Number.isFinite(x)&&x>0)))
 for(let n=0;n<8;n++){
  const guild=rows.filter(r=>r.n===n&&!r.realm),skink=guild.find(r=>r.role===4)
  assert.deepEqual(guild.map(r=>r.cost),[100,100,180,180,140,200,300])
  assert(skink.attackPerCoin<.30,`realm ${n} attack/coin ${skink.attackPerCoin}`)
  assert(skink.radius===33&&skink.hp>=119&&skink.count===7)
 }
})
test('Ironpeak retains its heavy front and demolition identity; Tideborn retains its durable guard without a dominant hit profile',()=>{
 const rows=makeHarness().unitProfiles(),native=n=>rows.filter(r=>r.n===n&&r.realm)
 const iron=native(4),tide=native(5),other=rows.filter(r=>r.realm&&r.role===0&&r.n!==4)
 assert.equal(iron[0].cost,100);assert.equal(iron[0].hp,126)
 assert.equal(iron[0].speed,29);assert.equal(iron[0].attack,18.9)
 assert(other.every(r=>r.speed>iron[0].speed))
 assert(iron[1].wallHitPerCoin>Math.max(...rows.filter(r=>r.realm&&r.role===1&&r.n!==4).map(r=>r.wallHitPerCoin)))
 assert.equal(iron[2].speed,21);assert.equal(tide[2].speed,21)
 assert.equal(tide[2].tier,2);assert(tide[2].attackPerCoin>.156&&tide[2].attackPerCoin<.187)
 assert.equal(tide[2].hp,185)
})
test('actual player and opponent guild purchases charge the same new cost and retain the company size',()=>{
 const result=makeHarness().guildPurchaseCost()
 assert.deepEqual(result,{player:{cost:140,count:7},opponent:{cost:140,count:7}})
})
