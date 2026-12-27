const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8'),source=read('campaign')
function harness(values=[0,0,0,0],realm=0,owned=true){
 const progress=[...values,0,0,0,0],factions=['Humans','Ice Elves','Scorpions','Monsters','Dwarves','Sirens','Eagles','Owls'],tones=Array(8).fill('#fff'),shades=tones
 const buttons=[],classes=()=>({add(){},toggle(){}}),flags={replaceChildren(){buttons.length=0},classList:classes(),append(b){buttons.push(b)}}
 const continents={children:[{classList:classes()},{classList:classes()}]},opened=[]
 const document={createElement(){let html='';const attrs={};return {classList:classes(),style:{},attrs,setAttribute(k,v){attrs[k]=v},get innerHTML(){return html},set innerHTML(value){html=value.replace(/class=portrait/g,'class="portrait"')}}}}
 const code=source.slice(source.indexOf('function wildsCampaignLocked('),source.indexOf('function missionLabel(j)'))
 const draw=new Function('progress','factions','tones','shades','flags','continents','document','expansion','wildChronicle','warmRealm','screenOf','campaigns','pageRealm','tr','showWorld','let faction=0;'+code+';return selectRealm;')
 const select=draw(progress,factions,tones,shades,flags,continents,document,{owned:()=>owned},{open:()=>opened.push(1)},()=>{},()=>{},null,realm,s=>s,()=>opened.push(1))
 select()
 return{buttons,opened,progress,select}
}
const requirements=['Complete 6 Human levels','Complete 6 Ice Elf levels','Complete 6 Scorpion levels']
test('each subsequent Wilds faction unlocks at exactly six victories by its immediate predecessor',()=>{
 for(let i=1;i<4;i++)for(const n of [0,5,6]){
  const progress=[0,0,0,0];for(let j=0;j<i-1;j++)progress[j]=6;progress[i-1]=n
  const h=harness(progress);assert.equal(h.buttons.length,4)
  assert.equal(h.buttons[i].disabled,n<6,'gate '+[i,n])
  for(let j=i+1;j<4;j++)assert.equal(h.buttons[j].disabled,true,'later faction must stay locked')
  const b=h.buttons[i]
  if(n<6){
   assert.match(b.innerHTML,/campaignLockIcon/);assert.match(b.innerHTML,new RegExp(requirements[i-1]+' · '+n+'/6'));assert.match(b.attrs['aria-label'],new RegExp(requirements[i-1]+' · '+n+'/6'));b.onclick();assert.equal(h.opened.length,0)
   h.progress[i-1]=6;h.select();assert.equal(h.buttons[i].disabled,false)
   // An old locked node's handler must recheck the current canonical gate.
   h.buttons[i].onclick();assert.equal(h.opened.length,1)
  }else{assert.doesNotMatch(b.innerHTML,/campaignLockIcon/);b.onclick();assert.equal(h.opened.length,1)}
  assert.equal(h.progress[i],0)
 }
})
test('grandfather only campaigns with real prior progress, not unused factions from the former Human 12 gate',()=>{
 assert.deepEqual(harness([12,0,0,0]).buttons.map(b=>!!b.disabled),[false,false,true,true])
 assert.deepEqual(harness([0,1,2,3]).buttons.map(b=>!!b.disabled),[false,false,false,false])
 assert.deepEqual(harness([0,0,6,0]).buttons.map(b=>!!b.disabled),[false,true,false,false])
 assert.deepEqual(harness([6,5,1,0]).buttons.map(b=>!!b.disabled),[false,false,false,true])
 assert.deepEqual(harness([6,6,6,0]).buttons.map(b=>!!b.disabled),[false,false,false,false])
 assert.deepEqual(harness([0,0,0,0],1).buttons.map(b=>!!b.disabled),[false,false,false,false],'DLC independent')
})
test('saved canonical progress reloads unchanged and reconstructs the same gate states',()=>{
 const saved=new Map([['wilds.quest0','6'],['wilds.quest1','5'],['wilds.quest2','2'],['wilds.quest3','0']])
 const readProgress=new Function('factions','campaignStore',source.slice(source.indexOf('let progress='),source.indexOf('function screenOf'))+'return progress')
 const values=readProgress(Array(8).fill(''),{getItem:k=>saved.get(k)})
 assert.deepEqual(values,[6,5,2,0,0,0,0,0])
 assert.deepEqual(harness(values.slice(0,4)).buttons.map(b=>!!b.disabled),[false,false,false,true])
 assert.deepEqual([...saved.values()],['6','5','2','0'])
})
test('all predecessor requirements have Romanian translations and keep numeric progress',()=>{
 const lang=read('language'),ctx=vm.createContext({document:{getElementById:()=>({value:'ro'})},localStorage:{getItem:()=> 'ro'}})
 vm.runInContext(lang.slice(lang.indexOf('const romanian='),lang.indexOf('function createUiLabelTranslator')),ctx)
 for(const req of requirements){const translated=vm.runInContext('tr('+JSON.stringify(req+' · 5/6')+')',ctx);assert.equal(translated,['Termină 6 niveluri ale oamenilor','Termină 6 niveluri ale elfilor de gheață','Termină 6 niveluri ale scorpionilor'][requirements.indexOf(req)]+' · 5/6')}
})
test('restoration reconstructs an already-saved later campaign battle even when that faction is locked for a new story',()=>{
 const saves=read('saves'),restore=saves.slice(saves.indexOf('function migrateSaveWorld(d)'),saves.indexOf(' d.nodes.forEach((v,i)=>Object.assign'))
 const run=new Function(`
 let session,faction,custom,route,pageRealm,chapter,legacyFull,legacyAtlas,oldBorders,legacyRoads,oldLayout,progress=Array(8).fill(0)
 const compactMissions=[],baseSites=()=>4,sideFields=[],validateSave=d=>d,needsShores=()=>false,importMedals=()=>{},expansion={testing:()=>false}
 let called=null
 function battle(n,side,resume){called={faction,n,side,resume}}
 `+restore+`
 return called}
 return d=>restore(d)
 `)()
 const h=harness([0,0,0,0]);assert.equal(h.buttons[3].disabled,true)
 assert.deepEqual(run({session:'Story',faction:3,custom:{},route:[],level:0,worldWidth:640,nodes:Array.from({length:4},()=>({})),roads:6,atlas:3,version:7}),{faction:3,n:0,side:-1,resume:true})
})
test('the sixth actual victory immediately opens the next faction and saves only the predecessor progress',()=>{
 const finishSource=source.slice(source.indexOf('function finish(won)'),source.indexOf('start.onclick=',source.indexOf('function finish(won)')))
 const lockSource=source.slice(source.indexOf('function wildsCampaignLocked('),source.indexOf('function selectRealm()'))
 const run=new Function(`
 let session='Story',faction,level=5,progress,sideMission=-1,chapter=0,arrival,victory,end
 let writes=[]
 const queueMicrotask=()=>{},ambience=()=>{},overlay=()=>{},report=()=>'',factions=Array(8).fill(''),enemy=1,campaignStore={setItem:(k,v)=>writes.push([k,v])}
 `+lockSource+finishSource+`
 return (n,won)=>{faction=n;progress=Array(8).fill(0);for(let i=0;i<n;i++)progress[i]=6;progress[n]=5;writes=[];const before=wildsCampaignLocked(n+1);finish(won);return {before,after:wildsCampaignLocked(n+1),progress:progress.slice(),writes:writes.slice()}}
 `)()
 for(let f=0;f<3;f++){
  const loss=run(f,false);assert(loss.before&&loss.after);assert.equal(loss.progress[f],5);assert.deepEqual(loss.writes,[])
  const win=run(f,true);assert(win.before&&!win.after);assert.equal(win.progress[f],6);assert.equal(win.progress[f+1],0);assert.deepEqual(win.writes,[['wilds.quest'+f,6]])
 }
})
