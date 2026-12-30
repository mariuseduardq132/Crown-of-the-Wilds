const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
const source=fs.readFileSync(__dirname+'/../js/commands.js','utf8'),legions=fs.readFileSync(__dirname+'/../js/legions.js','utf8'),html=fs.readFileSync(__dirname+'/../index.html','utf8'),css=fs.readFileSync(__dirname+'/../css/continents.css','utf8')
const setup=()=>{const c=vm.createContext({sheltered:u=>u.inside>=0,visible:u=>!!u.visible});vm.runInContext(source.slice(source.indexOf('function bossHudCandidate'),source.indexOf('let bossHudLast')),c);return c}
test('screen boss bar selects a visible, living hostile named encounter deterministically and never exposes fogged HP',()=>{
 const c=setup(),boss=(id,extra={})=>({id,boss:true,hp:20,max:40,o:2,inside:-1,visible:true,...extra});c.list=[boss(11),boss(10),boss(1,{visible:false}),boss(2,{hp:0}),boss(3,{inside:0}),boss(4,{o:1})]
 assert.equal(vm.runInContext('bossHudCandidate(list,visible).id',c),10);c.list.push(boss(30,{royalBoss:true}));assert.equal(vm.runInContext('bossHudCandidate(list,visible).id',c),30);assert.equal(vm.runInContext('bossHudCandidate(list,visible,true)',c),null);c.list=c.list.filter(v=>!v.visible);assert.equal(vm.runInContext('bossHudCandidate(list,visible)',c),null)
})
test('HUD is non-interactive, bar updates proportionally, death/menu hidden and old objective HP leak removed',()=>{
 assert.match(html,/id=bossHealth hidden/);assert.match(html,/id=bossHealthTrack role=progressbar/);assert.match(css,/pointer-events:none!important/);assert.match(css,/body:has\(dialog\[open\]\)/);assert.match(source,/hp\/u.max/);assert.match(source,/game.hidden\|\|game.inert\|\|document.hidden\|\|end/);assert.doesNotMatch(source,/team.find\(v=>v.boss\).hp/);assert.match(legions,/u.id!==hudBoss/)
})
