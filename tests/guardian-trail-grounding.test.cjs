const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs')
const src=fs.readFileSync(__dirname+'/../js/guardian.js','utf8')
test('guardian trail uses local road pigment, shared grain and dry faceted irregular shoulders without changing its route',()=>{
 const start=src.indexOf('function guardianTrailArt'),end=src.indexOf('let guardianSprite',start)
 const moves=[],lines=[],widths=[],stops=[],pebbles=[],flecks=[]
 const g={globalAlpha:1,save(){},restore(){},beginPath(){},moveTo(...p){moves.push(p)},lineTo(...p){lines.push(p)},stroke(){widths.push(this.lineWidth)},ellipse(){},fill(){},createLinearGradient(){return{addColorStop(...p){stops.push(p)}}}}
 const guardian={x:160,y:120,anchor:{x:100,y:100},chest:{x:175,y:120},approach:{x:145,y:112}}
 const geology=Array.from({length:8},()=>['#917349','#515045','#b4ac8b','#586a26','#bec75e'])
 const c=vm.createContext({Math,g,state:{guardian},seed:739,geology,roadMetals:['#c8a576','#b4cbd7','#dda85e','#9a778e'],landAt:x=>x<138?0:3,onRoadAt:(x,y)=>x<109,waterY:()=>310,lakeWidth:()=>0,surfaceGrain:()=>({grain:true}),groundFleck:(_g,...v)=>flecks.push(v),sceneryPebble:(_g,...v)=>pebbles.push(v)})
 vm.runInContext(src.match(/function guardianHome\(g\)\{[^\n]*\}/)[0]+'\n'+src.slice(start,end),c)
 const snapshot=JSON.stringify(guardian)
 vm.runInContext('guardianTrailArt(g)',c)
 assert.equal(JSON.stringify(guardian),snapshot);assert.equal(c.seed,739)
 assert.deepEqual(moves[0],[100,100]);assert.deepEqual(lines[0],[175,120])
 assert(widths.includes(17)&&widths.includes(8));assert(widths.every(w=>w<=17))
 assert(stops.some(p=>String(p[1]).startsWith('#c8a576'))&&stops.some(p=>String(p[1]).startsWith('#9a778e')))
 assert(pebbles.length>0&&flecks.length>0)
 assert(pebbles.every(v=>v[0]>109&&v[1]<299));assert(flecks.every(v=>v[0]>109&&v[1]<299))
 // When there is no dry shoulder, the existing spur centerline stays in
 // place but no additional grain chips or rocky decorations are painted.
 c.waterY=()=>114;c.lakeWidth=()=>50;pebbles.length=flecks.length=0;vm.runInContext('guardianTrailArt(g)',c)
 assert(pebbles.length===0&&flecks.length===0)
})
