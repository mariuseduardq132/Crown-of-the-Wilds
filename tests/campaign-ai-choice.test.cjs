const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const src=fs.readFileSync(path.join(__dirname,'../js/campaign.js'),'utf8')
function probe({urgent=false,level=3,difficulty=1,unsafe=false,occupied=false,mode='Story'}={}){
 const nodes=[{o:2,castle:true,ready:0},{o:2,ready:1},{o:2,castle:true,ready:0},{o:1}]
 const paths=nodes.map((a,i)=>nodes.map((b,j)=>({d:i===j?0:100,p:[a,b]})))
 paths[0][2].d=160;paths[1][2].d=80
 if(unsafe)paths[1][2].p=[nodes[1],nodes[3],nodes[2]]
 if(occupied)nodes[1].risk=2
 const from=src.indexOf('function competitiveSource('),to=src.indexOf('function commander(',from)
 assert(from>=0&&to>from,'competitive source helper is present')
 const choose=new Function('nodes','paths','session','difficulty','level','operational','readyCompanies','risk','urgent','source','danger',src.slice(from,to)+'\nreturn competitiveSource(nodes.filter(n=>n.o===2),source,danger,urgent,risk)')
 return nodes.indexOf(choose(nodes,paths,mode,{selectedIndex:difficulty},level,n=>!n.ruin,n=>Array(n.ready).fill(null),n=>n.risk||0,urgent,nodes[0],nodes[2]))
}
test('prepared game company can use an existing, connected settlement instead of waiting at an empty keep',()=>{
 assert.equal(probe(),1)
 assert.equal(probe({urgent:true}),1)
})
test('improvement does not recruit through hostile sites or drain a threatened donor',()=>{
 assert.equal(probe({urgent:true,unsafe:true}),0)
 assert.equal(probe({urgent:true,occupied:true}),0)
 assert.equal(probe({occupied:true}),0)
})
test('tutorial, easiest mode, opening missions and custom battle retain the previous source selection',()=>{
 for(const options of [{level:0},{level:1},{difficulty:0},{mode:'Tutorial'},{mode:'Custom Battle'}])assert.equal(probe(options),0)
})
