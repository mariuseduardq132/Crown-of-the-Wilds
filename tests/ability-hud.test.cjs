const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict')
const read=n=>fs.readFileSync(path.join(__dirname,'../js/'+n+'.js'),'utf8')
const exists=fs.existsSync(path.join(__dirname,'../js/abilities.js'))
function build(){
 assert.ok(exists,'Ability HUD module absent')
 function el(){const targets={};return {hidden:false,disabled:false,dataset:{},classList:{add(){},toggle(){}},style:{setProperty(k,v){this[k]=v}},getAttribute(k){return this[k]},setAttribute(k,v){this[k]=v},innerHTML:'',querySelector(k){return targets[k]||(targets[k]=el())},textContent:''}}
 const magic=el(),hint=el(),skillAction=el(),fieldTools={append(){},insertBefore(){}},stock=[100,18],team=[]
 const context=vm.createContext({document:{createElement:el},magic,hint,fieldTools,stock,selected:null,team,nodes:[],cue(){},end:false,paused:false,faction:0,time:0,readyAt:0,casting:false,transfer:false,state:{},gameLocale:{value:'en'},ui(){},run:false,dirty:false,dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)})
 vm.runInContext(read('abilities'),context)
 const src=read('terrain'),a=src.indexOf('const spells='),b=src.indexOf('function cursor(')
 // Reuse the shipped spell implementation with its original state and expansion data.
 vm.runInContext(src.slice(a,b).replace('let readyAt=0,casting=false,pointer=null,wave=null','var pointer=null,wave=null')+"\nspells.push('Forge Fire','Tidal Hymn','Tailwind','Starfall');spellTips.push('Deal 15 siege damage to enemy buildings','Heal allies and cleanse poison and frost','Allied squads move and attack faster for 10s','Damage and briefly stun enemy troops');const powers=['Regenerate','Plunder','Frost bite','Siege rage','Venom','Chain lightning','Flame nova'];\n"+read('heritage').slice(read('heritage').indexOf('function activeSkill()'))+"\ninitAbilityHUD();",context)
 return {context,magic,stock,team,skill:vm.runInContext('squadAbilityButton',context),run:s=>vm.runInContext(s,context)}
}
test('all eight faction spells have unique original medallions and accessible labels',()=>{
 const {context,magic,run}=build(),icons=new Set(),names=new Set()
 for(let f=0;f<8;f++){
  context.faction=f;run('spellUI()')
  assert.match(magic.innerHTML,/<svg\b/);assert.match(magic['aria-label'],/18 mana/);assert.equal(magic.disabled,false)
  icons.add(magic.innerHTML);names.add(magic['aria-label'])
 }
 assert.equal(icons.size,8);assert.equal(names.size,8)
})
test('spell displays cooldown, low mana, paused/end and pressed target/cancel state while keeping same targeting handler',()=>{
 const {context,magic,stock,run}=build()
 run('spellUI();magic.onclick();spellUI()');assert.equal(context.casting,true);assert.equal(magic['aria-pressed'],'true');assert.match(magic['aria-label'],/Cancel/);assert.match(run('hint.textContent'),/Royal Blessing/)
 run('magic.onclick();spellUI()');assert.equal(context.casting,false);assert.equal(magic['aria-pressed'],'false')
 context.readyAt=8.2;run('spellUI()');assert.equal(magic.disabled,true);assert.match(magic['aria-label'],/9s/)
 context.readyAt=0;stock[1]=17;run('spellUI()');assert.equal(magic.disabled,true);assert.match(magic['aria-label'],/Not enough mana/)
 stock[1]=18;context.paused=true;run('spellUI()');assert.equal(magic.disabled,true)
 context.paused=false;context.end=true;run('spellUI()');assert.equal(magic.disabled,true)
})
test('existing seven squad skills are individually recognizable and shortcut uses original cost/effect/cooldown',()=>{
 const {context,skill,stock,team,run}=build(),icons=new Set()
 assert.equal(skill.hidden,true)
 for(let i=0;i<7;i++){
  context.selected={i,o:1,hp:20,x:0,y:0};run('spellUI()');assert.equal(skill.hidden,false);assert.equal(skill.disabled,false);icons.add(skill.innerHTML);assert.match(skill['aria-label'],/8 mana/)
 }
 assert.equal(icons.size,7)
 context.selected={i:1,o:1,hp:20,x:0,y:0};stock[1]=8;run('spellUI();squadAbilityButton.onclick();spellUI()')
 assert.equal(stock[0],118);assert.equal(stock[1],0);assert.equal(context.selected.cool,16);assert.equal(skill.disabled,true);assert.match(skill['aria-label'],/16s/)
 run('squadAbilityButton.onclick()');assert.equal(stock[0],118)
 context.selected.guard=true;run('spellUI()');assert.equal(skill.hidden,true)
 context.selected={i:1,o:1,hp:20};context.casting=true;stock[1]=8;run('spellUI();squadAbilityButton.onclick()');assert.equal(skill.disabled,true);assert.equal(stock[1],8)
})
test('Romanian language labels are provided and shield retains a unique icon',()=>{
 const {context,magic,run}=build();context.gameLocale.value='ro';run('spellUI()');assert.match(magic['aria-label'],/Binecuvântare regală/);assert.match(magic['aria-label'],/18 mană/)
 const shield=run("abilityIcon('shield')");assert.match(shield,/<svg\b/);assert.notEqual(shield,run("abilityIcon('spell0')"))
})

test('original global spell cast still deducts 18 mana and recharges in 22 or 16 seconds with mastery',()=>{
 const {context,magic,stock,team,run}=build()
 team.push({o:1,x:0,y:0,hp:3,max:30})
 run('spellUI();magic.onclick();cast({x:0,y:0});spellUI()')
 assert.equal(stock[1],0);assert.equal(team[0].hp,17);assert.equal(context.readyAt,22);assert.equal(context.casting,false);assert.equal(magic.disabled,true)
 context.time=22;context.state={branch:2,mastery:true};stock[1]=18
 run('spellUI();magic.onclick();cast({x:0,y:0});spellUI()')
 assert.equal(stock[1],0);assert.equal(team[0].hp,30);assert.equal(context.readyAt,38);assert.match(magic['aria-label'],/16s/)
})

test('cooldown ring uses the original 22/16s durations and never changes the mana badge',()=>{
 const {context,magic,run}=build()
 run('spellUI()')
 assert.match(magic.innerHTML,/ability-meter/)
 assert.equal(magic.style['--ability-progress'],'360.0deg')
 context.readyAt=22;context.time=0;run('spellUI()');assert.equal(magic.style['--ability-progress'],'0.0deg')
 context.time=11;run('spellUI()');assert.equal(magic.style['--ability-progress'],'180.0deg')
 context.state={branch:2,mastery:true};context.readyAt=27;run('spellUI()');assert.equal(magic.style['--ability-progress'],'0.0deg')
 context.time=19;run('spellUI()');assert.equal(magic.style['--ability-progress'],'180.0deg')
})
test('target and effect painter preserves exact boundaries, finite arcs and reduced motion',()=>{
 const {context,run}=build(),radii=[]
 context.g={save(){},restore(){},beginPath(){},arc(x,y,r){assert.ok([x,y,r].every(Number.isFinite)&&r>=0);radii.push(r)},fill(){},stroke(){},moveTo(){},lineTo(){}}
 context.p={x:100,y:140}
 run("drawAbilityField(g,p,'spell1',true,0,1,false,false,48)")
 assert.equal(radii[0],48);assert.ok(radii.every(r=>r<=48))
 radii.length=0;run("drawAbilityField(g,p,'spell1',true,0,3,false,false,48)")
 assert.equal(radii[0],48);assert.ok(radii.every(r=>r<=48))
 radii.length=0;run("drawAbilityField(g,p,'spell3',false,.3,1,false,false,48)")
 assert.equal(radii[0],48);assert.ok(radii.length>2&&radii.every(r=>r<=48))
 radii.length=0;run("drawAbilityField(g,p,'skill2',false,.3,1,true,false,55)")
 assert.deepEqual(radii,[55])
 radii.length=0;run("drawAbilityField(g,p,'spell1',false,1,1,false,false,48)")
 assert.deepEqual(radii,[]);assert.deepEqual(context.p,{x:100,y:140})
})
test('spell boundary remains inclusive and nothing outside it changes',()=>{
 const {context,stock,team,run}=build()
 team.push({o:1,x:48,y:0,hp:3,max:30},{o:1,x:48.01,y:0,hp:3,max:30})
 run('cast({x:0,y:0})')
 assert.deepEqual(team.map(u=>u.hp),[17,3]);assert.equal(stock[1],0)
 assert.equal(run('wave.radius'),48);assert.equal(run('wave.key'),'spell0')
})
