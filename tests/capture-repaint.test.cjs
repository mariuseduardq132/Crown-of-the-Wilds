const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict')
const src=fs.readFileSync(__dirname+'/../js/territories.js','utf8')
function fixture(){
 const old={bakedQuality:'High'},nodes=[{o:1,realm:0},{o:2,realm:1}];let sync=0,steps=0,decorations=0,finish=0
 const c=vm.createContext({nodes,ground:old,quality:{value:'High'},time:12,run:true,paused:false,end:false,options:{open:false},book:{open:false},paintedBaseBiome:0,landKey:'0:0::Castle:yards-1:1::Castle:',lastPaintedBiomes:[0,1],previousPaintedBiomes:null,fadingGround:null,transitionTime:0,lastRadar:0,loop:{},seed:4,architecture:a=>a.realm,visualBiomeOf:a=>a.realm,siteName:()=> 'Castle',loadLand(){},landscape(){sync++;return {getContext(){}}},makeLandscapeJob(){let i=0; const canvas={bakedQuality:'High',getContext(){}};return {step(){steps++;return ++i===5},finish(){finish++;return canvas}}},decorate(){decorations++}})
 const start=src.includes('let captureLandJob')?src.indexOf('let captureLandJob'):src.indexOf('function refreshLands')
 vm.runInContext(src.slice(start,src.indexOf('function revealLand')),c)
 return {c,old,run:()=>vm.runInContext('refreshLands()',c),counts:()=>({sync,steps,decorations,finish})}
}
test('live ownership change advances one offscreen landscape stage per draw, and swaps the completed map once',()=>{
 const {c,old,run,counts}=fixture();c.nodes[1].o=1;c.nodes[1].realm=0;run();assert.equal(c.ground,old,'capture must not synchronously replace the visible ground');assert.deepEqual(counts(),{sync:0,steps:1,decorations:0,finish:0});for(let i=0;i<3;i++){run();assert.equal(c.ground,old)}run();assert.notEqual(c.ground,old);assert.equal(c.fadingGround,old);assert.deepEqual(counts(),{sync:0,steps:5,decorations:1,finish:1});run();assert.equal(counts().steps,5)
})
test('a second conquest replaces a pending job; an initial map or paused refresh is synchronous',()=>{
 const {c,old,run,counts}=fixture();c.nodes[1].o=1;c.nodes[1].realm=0;run();run();c.nodes[1].o=2;c.nodes[1].realm=2;run();assert.equal(c.ground,old);for(let i=0;i<4;i++)run();assert.equal(counts().steps,7);assert.equal(counts().finish,1)
 c.paused=true;c.nodes[1].o=1;c.nodes[1].realm=0;run();assert.equal(counts().sync,1)
})
