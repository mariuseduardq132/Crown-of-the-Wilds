const {test}=require('node:test')
const assert=require('node:assert/strict')
const src=require('node:fs').readFileSync('js/campaign.js','utf8')
const contacts=new Function('nodes','team','side','const sheltered=u=>u.inside>=0;'+src.slice(src.indexOf('function strategyContacts('),src.indexOf('function commander('))+'return strategyContacts(side)')
const unit=(x,o=1,inside=-1,hp=10)=>({x,y:0,o,inside,hp})
test('each realm uses its own living scouts and respects the sight edge',()=>{
 const a=unit(73),b=unit(74),c=unit(180)
 const roster=[a,b,c,unit(0,2),unit(181,3),unit(179,2,0),unit(178,2,-1,0)]
 assert.deepEqual(contacts([],roster,2),[a])
 assert.deepEqual(contacts([],roster,3),[c])
})
test('keep radius reveals living field contacts but never hidden garrison rosters',()=>{
 const a=unit(98),base={x:0,y:0,o:2,castle:true}
 const roster=[a,unit(99),unit(50,1,0),unit(49,1,-1,0)]
 assert.deepEqual(contacts([base],roster,2),[a])
 assert.deepEqual(contacts([{...base,castle:false}],roster,2),[])
})
