const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs')
const src=fs.readFileSync('js/systems.js','utf8')
const make=new Function('easy',`
let time=0,state={},difficulty={selectedIndex:easy?0:1},nodes=[{o:1,n:20},{o:1,n:10}],team=[]
const dist=()=>999,sheltered=()=>true
`+src.slice(src.indexOf('function emberPresent'),src.indexOf('function prepareEscortChallenge'))+`
const q=newEmber(0,1)
return {q,team,nodes,step(dt){time+=dt;return emberTick(q,dt)},choose(i){emberChoice(q,i)},place(){team.push({o:1,hp:10,inside:1})}}
`)
test('ward requires a real company and channel stops without it',()=>{
 const h=make(false);h.step(1);assert.equal(h.q.phase,1)
 h.place();h.step(1);assert.equal(h.q.phase,2)
 for(let i=0;i<2;i++){h.choose(h.q.target);h.step(6)}
 assert.equal(h.q.phase,3);h.choose(2);h.step(4)
 h.team[0].hp=0;h.step(1);assert.equal(h.q.hp,30)
 h.place();for(let i=0;i<4;i++)h.step(1)
 assert.equal(h.step(1),true)
})
test('wrong seals fail, easy survives two misses, timeout and lost territory end the trial',()=>{
 for(const easy of [true,false]){
  const h=make(easy);h.place();h.step(1)
  for(let i=0;i<2;i++){h.choose(1-h.q.target);assert.equal(h.step(9),i&&!easy?false:null)}
 }
 const h=make(false);assert.equal(h.step(90),false)
 const g=make(false);g.nodes[1].o=2;assert.equal(g.step(.05),false)
})
test('marked settlement loses strength once at expiry, never during warning or under the matching seal',()=>{
 const h=make(false);h.place();h.step(.05)
 const target=h.q.target,first=h.nodes[target],other=h.nodes[1-target],initial=first.n,safe=other.n
 h.step(5.99);assert.equal(first.n,initial)
 h.step(.02);assert.equal(first.n,initial-6)
 h.choose(1-target);h.step(6.01);assert.equal(other.n,safe)
 assert.equal(first.n,initial-6)
})
