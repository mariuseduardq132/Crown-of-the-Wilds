const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm')
test('opening orders distinguish optional goals and stay out of side missions',()=>{
 const src=fs.readFileSync('js/council.js','utf8')
 const run=(level,sideMission=-1,session='Story')=>vm.runInNewContext(src.slice(src.indexOf('function openingHint'),src.indexOf('function showBook'))+';openingHint()',{level,sideMission,session})
 const tips=Array.from({length:6},(_,i)=>run(i))
 assert.equal(new Set(tips).size,6)
 for(const tip of tips)assert.ok(tip&&fs.readFileSync('js/language.js','utf8').includes(tip))
 for(const args of [[6],[0,1],[0,-1,'Tutorial']])assert.equal(run(...args),'')
})
test('Dawn keeps its original index and stronghold',()=>{
 const s=fs.readFileSync('js/campaign.js','utf8')
 assert.ok(s.startsWith("const factions=['Kingdom of Dawn'"))
 assert.ok(s.includes("places=[['Down Keep'"))
})
