const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const fs = require('node:fs')
const path = require('node:path')
const source = fs.readFileSync(path.join(__dirname, '../js/stars.js'), 'utf8')

// Run the actual game script, with the same localStorage-shaped data the game reads.
function loadMedals(saved, history, completed) {
  const records = new Map([
    ['wilds.medals0', JSON.stringify(saved)],
    ['wilds.notes0', JSON.stringify(history)]
  ])
  const ctx = vm.createContext({
    factions: Array(8).fill('nation'),
    progress: [completed, ...Array(7).fill(0)],
    gates: [0, 0, 1, 2, 3, 4, 5],
    campaignStore: { getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) }
  })
  vm.runInContext(source, ctx)
  return JSON.parse(records.get('wilds.medals0'))
}

test('loads incomplete saved medal record and recovers stars from campaign history', () => {
  const result = loadMedals({ gifts: [true,true,false,false,false,false,false], paid: [], edicts: [] }, { 1: { stars: 3 } }, 2)
  assert.equal(result.scores.length, 24)
  assert.deepEqual(result.scores.slice(0, 4), [1, 3, 0, 0])
})

test('preserves best stars and refunds only the retired Wolf purchase during startup', () => {
  const record = {scores: [3, 2, ...Array(22).fill(0)], gifts: [true,true,true,true,false,false,false], paid: [2], edicts: [0]}
  assert.deepEqual(loadMedals(record, { 1: { stars: 1 } }, 2), {...record,paid:[]})
})


test('corrupt medal fields recover valid entries without making the star balance invalid', () => {
  const result = loadMedals({scores: [99, 'bad', 2, -4], gifts: [true,false], paid: [2,2,7,'bad',5], edicts: [0,0,9,'bad']}, {1: {stars:3}}, 2)
  assert.deepEqual(result.scores.slice(0,4), [3,3,2,0])
  assert.equal(result.gifts.length,7)
  assert.equal(result.gifts[0],true)
  assert.deepEqual(result.paid,[5])
  assert.deepEqual(result.edicts,[0])
})

test('non-array legacy purchase fields recover safely', () => {
  const result=loadMedals({scores:[1],gifts:{0:true},paid: {},edicts:'invalid'}, {}, 1)
  assert.deepEqual(result.scores.slice(0,2),[1,0])
  assert.deepEqual(result.paid,[])
  assert.deepEqual(result.edicts,[])
  assert.equal(result.gifts.length,7)
})


test('valid purchased national ranks survive startup; corrupt or unaffordable ranks cannot mint star value',()=>{
 const base={scores:[3,3,3,...Array(21).fill(0)],gifts:Array(7).fill(false),paid:[],edicts:[]}
 assert.equal(loadMedals({...base,abilityRank:3},{},0).abilityRank,3)
 assert.equal(loadMedals({...base,scores:[3,...Array(23).fill(0)],abilityRank:3},{},0).abilityRank,2)
 assert.equal(loadMedals({...base,paid:[6],abilityRank:3},{},0).abilityRank,undefined)
 assert.equal(loadMedals({...base,abilityRank:'3'},{},0).abilityRank,undefined)
})

test('paid Wolf refund is derived once; gifts and replayed old purchases never mint extra stars',()=>{
 const records=new Map([['wilds.medals0',JSON.stringify({scores:[3,3,...Array(22).fill(0)],gifts:[true,true,true,true,false,false,false],paid:[2,3],edicts:[]})]])
 const ctx=vm.createContext({factions:Array(8).fill('nation'),progress:Array(8).fill(0),gates:[0,0,1,2,3,4,5],faction:0,expansion:{testing:()=>true},courtCost:()=>0,validCourt:()=>true,decrees:[],clamp:(n,a,b)=>Math.max(a,Math.min(b,n)),campaignStore:{getItem:k=>records.get(k)??null,setItem:(k,v)=>records.set(k,v)}})
 vm.runInContext(source,ctx)
 const run=s=>vm.runInContext(s,ctx)
 assert.equal(run('balance(0)'),3);assert.equal(run('licensed(0,0)||licensed(0,2)'),false)
 assert.deepEqual(JSON.parse(records.get('wilds.medals0')).paid,[3])
 run('spendStar(2);spendStar(0)');assert.equal(run('balance(0)'),3)
 run(`let old={records:Array.from({length:8},()=>[null,null,null]),progress:Array(8).fill(0),medals:JSON.parse(JSON.stringify(medals))};old.medals[0].paid.push(2);importMedals(old);importMedals(old)`)
 assert.equal(run('balance(0)'),3);assert.deepEqual(JSON.parse(records.get('wilds.medals0')).paid,[3])
 // A gift-only legacy record pays nothing and therefore receives no refund.
 assert.equal(run('balance(1)'),0)
})
