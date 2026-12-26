const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path')
const source=fs.readFileSync(path.join(__dirname,'../js/campaign.js'),'utf8')
function harness(humans,other=0,realm=0){
 const progress=[humans,other,other,other,0,0,0,0],factions=['Humans','Elves','Scorpions','Monsters','Dwarves','Sirens','Eagles','Owls'],tones=Array(8).fill('#fff'),shades=tones
 const buttons=[],classes=()=>({add(){},toggle(){}}),flags={replaceChildren(){buttons.length=0},classList:classes(),append(b){buttons.push(b)}}
 const continents={children:[{classList:classes()},{classList:classes()}]},opened=[]
 const document={createElement(){let html='';return {classList:classes(),style:{},setAttribute(){},get innerHTML(){return html},set innerHTML(value){html=value.replace(/class=portrait/g,'class="portrait"')}}}}
 const start=source.indexOf('function selectRealm(){'),end=source.indexOf('function missionLabel(j)')
 const helper=source.indexOf('function wildsCampaignLocked('),code=source.slice(helper>=0?helper:start,end)
 const draw=new Function('progress','factions','tones','shades','flags','continents','document','expansion','wildChronicle','warmRealm','screenOf','campaigns','pageRealm','tr','let faction=0;const showWorld=()=>{};'+code+';return selectRealm;')
 const select=draw(progress,factions,tones,shades,flags,continents,document,{owned:()=>true},{open:()=>opened.push(1)},()=>{},()=>{},null,realm,s=>s)
 select()
 return{buttons,opened,progress,select}
}
test('only Humans is selectable until their twelfth completed mission',()=>{
 for(const level of [0,11]){
 const h=harness(level,8);assert.equal(h.buttons.length,4)
 assert.deepEqual(h.buttons.map(b=>!!b.disabled),[false,true,true,true])
 for(const b of h.buttons.slice(1)){assert.match(b.innerHTML,/campaignLockIcon/);assert.match(b.innerHTML,/Complete 12 Human levels/);assert.match(b.innerHTML,new RegExp(level+'/12'));b.onclick?.()}
 assert.equal(h.opened.length,0);h.buttons[0].onclick();assert.equal(h.opened.length,1)
 h.progress[0]=12;h.select();assert.deepEqual(h.buttons.map(b=>!!b.disabled),[false,false,false,false]);assert.equal(h.progress[1],8)
 }
})
test('unlocked and DLC factions remain accessible, no save mutation',()=>{
 assert.deepEqual(harness(12).buttons.map(b=>!!b.disabled),[false,false,false,false])
 assert.deepEqual(harness(0,0,1).buttons.map(b=>!!b.disabled),[false,false,false,false])
})
