const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const source=fs.readFileSync(path.join(__dirname,'../js/legions.js'),'utf8')
function harness(){
 const c=vm.createContext({Image:class {constructor(){this.naturalWidth=2816;this.naturalHeight=768}},session:'Story',classOf:()=>0,Math,tones:[],wildsNative:u=>u.guard&&!u.boss&&u.nation>=0&&u.nation<4&&u.skin===(u.role===4?[79,86,89,96][u.nation]:18+u.nation*3+u.role)})
 vm.runInContext(source.slice(0,source.indexOf('function drawRanks')),c)
 return {c,get:s=>vm.runInContext(s,c)}
}
test('original sprite atlas maps all 11 native skins, not generic or old frost squads',()=>{
 const {get}=harness()
 const ids=[26,28,29,27,20,19,79,22,89,96,86]
 for(let i=0;i<ids.length;i++)assert.equal(get('wildsArtColumn('+ids[i]+')'),i)
 assert.equal(get('wildsArtColumn(18)'),-1)
 assert.equal(get('wildsUnitArt({guard:false,nation:0,role:4,skin:79})'),-1)
 assert.equal(get('wildsUnitArt({guard:true,nation:1,role:4,skin:86})'),-1)
 assert.equal(get('wildsUnitArt({guard:true,nation:1,role:4,skin:86,frostTroll:true})'),10)
 assert.equal(get('wildsUnitArt({guard:true,nation:3,role:1,skin:28})'),1)
 assert.equal(get('session="Tutorial";wildsArtColumn(20)'),-1)
})
test('right, left, front and back use the original fixed atlas cells, and missing art falls back',()=>{
 const {get}=harness()
 const got=get(`(()=>{const calls=[],g={save(){},restore(){},translate(...v){calls.push(v)},scale(...v){calls.push(v)},drawImage(_, ...v){calls.push(v)}};for(let axis=0;axis<4;axis++)drawWildsArt(g,3,axis,-37,-37,74);return JSON.stringify(calls)})()`)
 assert.deepEqual(JSON.parse(got),[[37,0],[-1,1],[768,0,256,256,0,-37,74,74],[768,0,256,256,-37,-37,74,74],[768,512,256,256,-37,-37,74,74],[768,256,256,256,-37,-37,74,74]])
 assert.equal(get('wildsSpecialists.naturalWidth=0;drawWildsArt({},0,1,0,0,74)'),false)
 const asset=fs.readFileSync(path.join(__dirname,'../assets/models/units/wilds-specialists.webp'))
 assert.equal(asset.toString('ascii',8,12),'WEBP');assert(asset.length<900000)
})
