const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const src=name=>fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8')
function harness(){
 class Node{
  constructor(tag){this.tag=tag;this.dataset={};this.children=[];this.textContent='';this.classList={toggle:(name,value)=>this[name]=value,add:name=>this[name]=true}}
  append(...children){this.children.push(...children)}
  replaceChildren(){this.children=[]}
  get firstChild(){return this.children[0]}
  get lastChild(){return this.children.at(-1)}
  setAttribute(k,v){this[k]=v}
  getContext(){return {drawImage:img=>{this.rendered=img}}}
 }
 const ctx=vm.createContext({
  Image:class{},Path2D:class{},document:{createElement:tag=>new Node(tag),createTextNode:text=>({textContent:text})},shop:new Node('shop'),tr:v=>v,portrait(){},recruitBoost:t=>1+.12*(t-1),siegeStats:[[42,12,76,19],[32,11,86,18],[35,12,73,23],[36,14,70,19],[49,12,71,16],[34,11,79,22],[38,14,74,16],[39,11,81,20]],ray(){},pulse(){},dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),session:'Story',faction:0,enemy:1,level:0,house:0,team:[],nodes:[],state:{foe:999},stock:[999,0],sel:0,
  units:[['Swordsman','Longbow','Knight'],['Ice Lancer','Elf Archer','Frost Guard'],['Dune Blade','Sand Sniper','Scorpion'],['Goblin Rogue','Warlock','Orc Chief'],['Axeman','Gunner','Ironbreaker'],['Corsair','Tide Hunter','Shellguard'],['Drake Scout','Fire Mage','Lava Golem'],['Sky Lancer','Sun Priest','Paladin']],
  siegeNames:['Oakheart','Frostglass','Sunclaw','Voidfang','Ironforge','Tidecall','Embermaw','Starfall'],roster:['Slime','Goblin','Magic Wolf','Orc','Lizardfolk','Mage','Dragon'],
  blood:()=>ctx.house,houseUnits:[[],['Sapling','Thorncaller','Elder Oak']],stats:i=>({hp:11,atk:3,speed:30,range:17}),costText:()=>'',decree:()=>false,
  squadCount:()=>0,squadLimit:()=>9,unlockedAt:()=>true,dirty:false,ui(){},chosen:0,picked:new Set(),mode:'Recruit',
  prices:[100,100,180,180,120,200,300],powers:['Regenerate','Plunder','Frost bite','Siege rage','Venom','Chain lightning','Flame nova'],showCost:(el,[n])=>el.textContent='● '+n,run:false,time:0,grouping:false,transfer:false,choosing:false,architecture:a=>a.o===1?ctx.faction:a.realm??ctx.enemy
 })
 const get=s=>vm.runInContext(s,ctx)
 get(src('army').slice(0,src('army').indexOf('function selectUnits')))
 get(src('nations'))
 get(src('strongholds').slice(0,src('strongholds').indexOf('function expandMap')).replace('const unlockedAt=(a,i)=>available(i)',''))
 get(src('tactics').slice(0,src('tactics').indexOf('function captureBonus')))
 get('function equipRecruit(u,a){u.trainingTier=a.tier;u.hp=u.max=Math.round(u.max*recruitBoost(a.tier));u.atk*=recruitBoost(a.tier)};function enter(u,a){u.inside=nodes.indexOf(a)};function selectUnits(){};function closeMarket(){};function levy(i){purchase(i,true)}')
 get(src('stars').slice(0,src('stars').indexOf('function readRecord')))
 get(src('tactics').slice(src('tactics').indexOf('const traits='),src('tactics').indexOf('function enemyPriority')))
 get('function specialist(u){trainSpecialist(u,faction)}')
 get(src('tiers').slice(src('tiers').indexOf('function siegeRecruit'),src('tiers').indexOf('const tierCost')))
 get(src('campaign').slice(src('campaign').indexOf('function factionBonus'),src('campaign').indexOf('let held=')))
 get(src('heritage').slice(src('heritage').indexOf('function lineage'),src('heritage').indexOf('function specialArt')))
 get(src('heraldry').split('function insignia')[0])
 get('seal=(role,nation,tier)=>({role,nation,tier})')
 get(src('commands').slice(0,src('commands').indexOf('function ui')))
 get(src('companies').slice(0,src('companies').indexOf('function readyCompanies')))
 return {ctx,get}
}
test('fifth native support recruitment is a normal atomic purchase with existing roles and save-safe identity',()=>{
 const {ctx,get}=harness()
 const titles=[['Monks','Zealots'],['Frost Troll','Ancient Frost Troll'],['Ninja','Ninja'],['Undead Samurai','Undead Samurai']],classes=[7,5,0,0]
 for(let n=0;n<4;n++)for(let tier of [2,3]){
  ctx.faction=n;ctx.nodes=[{o:1,tower:true,tier,x:30,y:40}];ctx.team=[];ctx.stock=[500,0]
  assert.equal(get('allows(nodes[0],4,true)'),true)
  get('purchase(4,true)')
  assert.equal(ctx.team.length,n===1?1:5)
  assert.equal(ctx.stock[0],320)
  assert.equal(new Set(ctx.team.map(u=>u.squad)).size,1)
  assert(ctx.team.every(u=>u.initialSize===(n===1?1:5)&&u.assigned&&u.inside===0&&u.trainingTier===tier&&u.role===4&&u.guard&&u.nation===n&&u.i<13))
  assert.equal(get('troopTitle(team[0])'),titles[n][tier-2])
  assert.equal(get('classOf(team[0])'),classes[n])
  assert.equal(get('troopTitle(JSON.parse(JSON.stringify(team[0])))'),titles[n][tier-2])
  assert.equal(get('squadSize(team[0])'),n===1?1:5)
  if(n===1){assert(ctx.team[0].max>=50&&ctx.team[0].atk>=20);assert.equal(ctx.team[0].range,44)}
 }
})
test('support slot is locked at level I and excluded from DLC, tutorial and dynasty lineages; invalid purchases are no-ops',()=>{
 const {ctx,get}=harness()
 const check=(f,session,house,tier)=>{ctx.faction=f;ctx.session=session;ctx.house=house;ctx.nodes=[{o:1,tower:true,tier,x:30,y:40}];ctx.team=[];ctx.stock=[500,0];assert.equal(get('allows(nodes[0],4,true)'),false);get('purchase(4,true)');assert.equal(ctx.team.length,0);assert.equal(ctx.stock[0],500)}
 check(0,'Story',0,1);check(4,'Story',0,3);check(0,'Tutorial',0,3);check(0,'Custom Battle',1,3);check(0,'Custom Battle',0,3)
 ctx.faction=0;ctx.session='Story';ctx.house=0;ctx.nodes=[{o:1,tier:2,ruin:true,x:30,y:40}];ctx.team=[];ctx.stock=[500,0]
 assert.equal(get('allows(nodes[0],4,true)'),false)
 get('purchase(4,true)');assert.equal(ctx.team.length,0);assert.equal(ctx.stock[0],500)
})

test('real recruitment panel shows fifth card at proper tier and routes card clicks to atomic purchase',()=>{
 const {ctx,get}=harness()
 const names=['Monks','Frost Troll','Ninja','Undead Samurai']
 for(let n=0;n<4;n++){
  ctx.faction=n;ctx.nodes=[{o:1,tower:true,tier:1,x:30,y:40}];ctx.stock=[500,0];ctx.team=[]
  get('panel()')
  const native=ctx.shop.children.filter(b=>b.dataset.kind==='native')
  assert.equal(native.length,3)
  assert.equal(ctx.shop.children.filter(b=>b.dataset.kind==='guild').length,2)
  const support=native[1]
  assert.equal(support.children[1].textContent,names[n])
  assert.equal(support.children[2].textContent,'Unlock · Lv 2')
  assert.equal(support.can(),false)
  support.onclick();assert.equal(ctx.team.length,0)
  ctx.nodes[0].tier=2
  get('panel()')
  const active=ctx.shop.children.find(b=>b.dataset.kind==='native'&&b.dataset.role==='4')
  assert.equal(active.can(),true)
  active.onclick();assert.equal(ctx.team.length,n===1?1:5);assert.equal(ctx.stock[0],320)
  assert.equal(get('troopTitle(team[0])'),names[n])
 }
 ctx.faction=4;ctx.nodes=[{o:1,castle:true,tier:3}];get('panel()');assert.equal(ctx.shop.children.filter(b=>b.dataset.kind==='native').length,4);assert.equal(ctx.shop.children.filter(b=>b.dataset.kind==='guild').length,5)
 ctx.faction=0;ctx.session='Tutorial';get('panel()');assert.equal(ctx.shop.children.filter(b=>b.dataset.kind==='native').length,4);assert.equal(ctx.shop.children.filter(b=>b.dataset.kind==='guild').length,5)
})
test('human support heals an existing wounded ally through the current fieldMedicine mechanic',()=>{
 const {ctx,get}=harness()
 ctx.faction=0;ctx.nodes=[{o:1,tower:true,tier:2,x:30,y:40}];ctx.team=[];ctx.stock=[500,0]
 get('purchase(4,true);field=team;for(const u of field)u.inside=-1;field[1].hp=field[1].max/2')
 const old=get('field[1].hp')
 get('fieldMedicine(field[0])')
 assert(get('field[1].hp')>old)
 assert.equal(get('field[0].mendAt'),2.5)
 const hp=get('field[1].hp')
 get('fieldMedicine(field[0])');assert.equal(get('field[1].hp'),hp)
})
test('explicit enemy company recruitment uses its nation rather than the player and charges the normal budget',()=>{
 const {ctx,get}=harness()
 ctx.faction=4;ctx.enemy=3;ctx.nodes=[{o:2,tower:true,tier:2,x:40,y:40,realm:3}];ctx.team=[]
 assert.equal(get('raiseCompany(nodes[0],3,4,true,state,"foe").length'),5)
 assert.equal(ctx.state.foe,819)
 assert(ctx.team.every(u=>u.o===2&&u.banner===3&&u.nation===3&&u.role===4))
 assert.equal(get('troopTitle(team[0])'),'Undead Samurai')
 ctx.nodes[0].realm=4
 assert.equal(get('raiseCompany(nodes[0],4,4,true,state,"foe").length'),0)
 assert.equal(ctx.state.foe,819)
})

test('role4 purchase and direct enlist reject castles and villages at every tier; hidden card cannot be purchased',()=>{ 
 const {ctx,get}=harness()
 for(const n of [0,1,2,3])for(const castle of [true,false])for(const tier of [1,2,3]){
 ctx.faction=n;ctx.nodes=[{o:1,castle,tier,x:30,y:40}];ctx.team=[];ctx.stock=[500,0]
 assert.equal(get('allows(nodes[0],4,true)'),false)
 assert.equal(get('enlist(nodes[0],faction,4)'),null)
 get('levy(4);panel()')
 assert.equal(ctx.team.length,0);assert.equal(ctx.stock[0],500)
 assert(!ctx.shop.children.filter(b=>b.dataset.kind==='native').some(b=>['Monks','Zealots','Frost Troll','Ancient Frost Troll','Ninja','Undead Samurai'].includes(b.children[1].textContent)))
 }
})
test('Ice Troll upgrades increase stats, while five-unit legacy saves preserve original stats and names',()=>{
 const {ctx,get}=harness()
 ctx.faction=1;ctx.nodes=[{o:1,tower:true,tier:2,x:30,y:40}];ctx.team=[];ctx.stock=[500,0]
 get('levy(4)');const junior=JSON.parse(JSON.stringify(ctx.team[0]))
 ctx.nodes[0].tier=3;get('levy(4)');const ancient=JSON.parse(JSON.stringify(ctx.team[1]))
 assert.equal(ctx.team.length,2);assert(ancient.hp>junior.hp);assert(ancient.atk>junior.atk)
 assert.equal(get('troopTitle(team[1])'),'Ancient Frost Troll')
 const legacy={...junior,initialSize:5,hp:11,max:11,atk:5,title:'Acolytes',trainingTier:2};delete legacy.frostTroll
 ctx.legacy=legacy
 assert.equal(get('squadSize(legacy)'),5);assert.equal(get('troopTitle(legacy)'),'Acolytes')
 assert.equal(get('classOf(legacy)'),5);assert.equal(get('classOf(team[1])'),5)
 assert.equal(legacy.hp,11);assert.equal(legacy.atk,5)
})

test('enemy tower recruits one Frost Troll and rejects castle requests without spending',()=>{
 const {ctx,get}=harness()
 ctx.faction=3;ctx.enemy=1;ctx.nodes=[{o:2,castle:true,tier:3,x:40,y:40,realm:1}];ctx.team=[]
 assert.equal(get('raiseCompany(nodes[0],1,4,true,state,"foe").length'),0)
 assert.equal(ctx.state.foe,999)
 ctx.nodes[0].castle=false;ctx.nodes[0].tower=true
 assert.equal(get('raiseCompany(nodes[0],1,4,true,state,"foe").length'),1)
 assert.equal(ctx.state.foe,819)
 assert.equal(get('troopTitle(team[0])'),'Ancient Frost Troll')
 assert.equal(ctx.team[0].initialSize,1)
})

test('one Recruit tab exposes both native and guild cards, preserves roles and locked recruits',()=>{
 const {ctx,get}=harness()
 ctx.mode='Recruit';ctx.faction=0;ctx.nodes=[{o:1,castle:true,tier:3,x:30,y:40}];ctx.stock=[999,0]
 ctx.unlockedAt=(_,i)=>i<2
 get('panel()')
 const native=ctx.shop.children.filter(b=>b.dataset.kind==='native')
 const guild=ctx.shop.children.filter(b=>b.dataset.kind==='guild')
 assert.equal(native.length,4);assert.equal(guild.length,5)
 assert.equal(new Set([...native,...guild].map(b=>b.dataset.kind+':'+b.dataset.role)).size,9)
 assert.equal(guild[1].can(),false);assert.match(guild[1].children[2].textContent,/Unlock/)
 guild[1].onclick();assert.equal(ctx.team.length,0);assert.equal(ctx.stock[0],999)
 native[0].onclick();assert.equal(ctx.team.length,9);assert.equal(ctx.stock[0],899)
 assert(ctx.team.every(u=>u.guard&&u.role===0))
 guild[0].onclick();assert.equal(ctx.team.length,18);assert.equal(ctx.stock[0],799)
 assert(ctx.team.slice(9).every(u=>!u.guard&&u.i===1&&u.nation===0))
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8')
 assert.doesNotMatch(html,/<button>Realm<\/button>/)
 assert.match(html,/<button>Recruit<\/button><button>Build<\/button>/)
})

test('merged rosters retain each settlement and mode eligibility across all eight factions',()=>{
 const {ctx,get}=harness()
 for(const session of ['Story','Tutorial','Custom Battle'])for(const faction of Array.from({length:8},(_,i)=>i))for(const type of ['castle','tower','village'])for(const tier of [1,2,3]){
  ctx.session=session;ctx.faction=faction;ctx.house=session==='Custom Battle'?1:0
  ctx.nodes=[{o:1,[type]:true,tier,x:30,y:40}];ctx.stock=[999,0];ctx.team=[]
  get('panel()')
  const native=ctx.shop.children.filter(x=>x.dataset.kind==='native'),guild=ctx.shop.children.filter(x=>x.dataset.kind==='guild')
  const expectedNative=type==='castle'?['0','1','2','3']:type==='tower'&&session==='Story'&&faction<4?['2','4','3']:type==='tower'?['2','3']:['0','2','3']
  const expectedGuild=type==='castle'?['1','3','4','5','6']:type==='tower'?['5','6']:['1']
  assert.deepEqual(native.map(x=>x.dataset.role),expectedNative)
  assert.deepEqual(guild.map(x=>x.dataset.role),expectedGuild)
  for(const card of native)assert.equal(card.can(),get('allows(nodes[0],'+card.dataset.role+',true)'))
  if(session==='Tutorial'&&faction===0&&type==='castle')assert.equal(native[0].children[1].textContent,'Swordsman')
  if(session==='Custom Battle'&&type==='castle')assert.equal(native[0].children[1].textContent,'Sapling')
 }
})

test('every available Recruit card draws the canonical field seal of the troop it buys',()=>{
 const {ctx,get}=harness()
 let checked=0
 for(const session of ['Story','Tutorial','Custom Battle'])for(let faction=0;faction<8;faction++)for(const tier of [1,2,3]){
  ctx.session=session;ctx.faction=faction;ctx.house=session==='Custom Battle'?1:0
  for(const type of ['castle','tower','village']){
   ctx.nodes=[{o:1,[type]:true,tier,x:30,y:40}];ctx.stock=[999,0];ctx.team=[]
   get('panel()')
   for(const card of ctx.shop.children.filter(b=>b.dataset.kind)){
    const visual=card.firstChild
    assert.equal(visual.className,'recruitSeal')
    assert.equal(visual['aria-hidden'],'true')
    assert(visual.rendered,'Recruit uses the shared canvas seal instead of an atlas portrait')
    assert.equal(visual.rendered.nation,faction)
    if(!card.can()){
     assert.equal(visual.rendered.tier,card.dataset.kind==='native'?Math.max(tier,get('realmRecruitTier('+card.dataset.role+')')):tier)
     continue
    }
    ctx.team=[];ctx.stock=[999,0]
    card.onclick()
    const recruited=ctx.team[0];assert(recruited)
    assert.equal(visual.rendered.role,get('badgeRole(team[0])'))
    assert.equal(visual.rendered.nation,recruited.nation??recruited.banner??faction)
    assert.equal(visual.rendered.tier,recruited.trainingTier)
    checked++
   }
  }
 }
 assert(checked>1000)
})

test('retired guild roles cannot recruit or charge player/AI in any of eight nations; native IDs remain distinct',()=>{
 const {ctx,get}=harness()
 for(const session of ['Story','Tutorial','Custom Battle','Sandbox','Survival','Endless'])for(let n=0;n<8;n++){
  ctx.session=session;ctx.faction=n;ctx.nodes=[{o:1,castle:true,tier:3,x:30,y:40}];ctx.team=[];ctx.stock=[1000,0]
  ctx.state.foe=1000
  get('purchase(0);purchase(2)')
  assert.equal(ctx.stock[0],1000);assert.equal(ctx.team.length,0)
  assert.equal(get('allows(nodes[0],0)||allows(nodes[0],2)'),false)
  assert.equal(get('allows(nodes[0],0,true)&&allows(nodes[0],2,true)'),true)
  ctx.nodes[0].o=2
  assert.equal(get('raiseCompany(nodes[0],faction,0,false).length+raiseCompany(nodes[0],faction,2,false).length'),0)
  assert.equal(ctx.state.foe,1000);assert.equal(ctx.team.length,0)
 }
})
