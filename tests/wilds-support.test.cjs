const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path')
const src=name=>fs.readFileSync(path.join(__dirname,'../js',name+'.js'),'utf8')
function harness(){
 class Node{
  constructor(tag){this.tag=tag;this.children=[];this.textContent='';this.classList={toggle:(name,value)=>this[name]=value,add:name=>this[name]=true}}
  append(...children){this.children.push(...children)}
  replaceChildren(){this.children=[]}
  get firstChild(){return this.children[0]}
  get lastChild(){return this.children.at(-1)}
  getContext(){return {}}
 }
 const ctx=vm.createContext({
  Image:class{},document:{createElement:tag=>new Node(tag)},shop:new Node('shop'),tr:v=>v,portrait(){},recruitBoost:t=>1+.12*(t-1),siegeStats:[[42,12,76,19],[32,11,86,18],[35,12,73,23],[36,14,70,19],[49,12,71,16]],ray(){},pulse(){},dist:(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),session:'Story',faction:0,enemy:1,level:0,house:0,team:[],nodes:[],state:{foe:999},stock:[999,0],sel:0,
  units:[['Swordsman','Longbow','Knight'],['Ice Lancer','Elf Archer','Frost Guard'],['Dune Blade','Sand Sniper','Scorpion'],['Goblin Rogue','Warlock','Orc Chief'],['Axeman','Gunner','Ironbreaker']],
  siegeNames:['Oakheart','Frostglass','Sunclaw','Voidfang','Ironforge'],roster:['Slime','Goblin','Magic Wolf','Orc','Lizardfolk','Mage','Dragon'],
  blood:()=>ctx.house,houseUnits:[[],['Sapling','Thorncaller','Elder Oak']],stats:i=>({hp:11,atk:3,speed:30,range:17}),costText:()=>'',decree:()=>false,
  squadCount:()=>0,squadLimit:()=>9,unlockedAt:()=>true,dirty:false,ui(){},chosen:0,picked:new Set(),mode:'Realm',
  prices:[100,100,180,180,120,200,300],run:false,time:0,grouping:false,transfer:false,choosing:false,architecture:a=>a.o===1?ctx.faction:a.realm??ctx.enemy
 })
 const get=s=>vm.runInContext(s,ctx)
 get(src('army').slice(0,src('army').indexOf('function selectUnits')))
 get(src('nations'))
 get(src('strongholds').slice(0,src('strongholds').indexOf('function expandMap')).replace('const unlockedAt=(a,i)=>available(i)',''))
 get(src('tactics').slice(0,src('tactics').indexOf('function captureBonus')))
 get('function equipRecruit(u,a){u.trainingTier=a.tier};function enter(u,a){u.inside=nodes.indexOf(a)};function selectUnits(){};function closeMarket(){};function levy(i){purchase(i,true)}')
 get(src('commands').slice(0,src('commands').indexOf('function ui')))
 get(src('companies').slice(0,src('companies').indexOf('function readyCompanies')))
 return {ctx,get}
}
test('fifth native support recruitment is a normal atomic purchase with existing roles and save-safe identity',()=>{
 const {ctx,get}=harness()
 const titles=[['Monks','Zealots'],['Acolytes','Wizards'],['Assassins','Assassins'],['Undying Assassins','Shades']],classes=[7,5,0,0]
 for(let n=0;n<4;n++)for(let tier of [2,3]){
  ctx.faction=n;ctx.nodes=[{o:1,castle:true,tier,x:30,y:40}];ctx.team=[];ctx.stock=[500,0]
  assert.equal(get('allows(nodes[0],4,true)'),true)
  get('purchase(4,true)')
  assert.equal(ctx.team.length,5)
  assert.equal(ctx.stock[0],320)
  assert.equal(new Set(ctx.team.map(u=>u.squad)).size,1)
  assert(ctx.team.every(u=>u.initialSize===5&&u.assigned&&u.inside===0&&u.trainingTier===tier&&u.role===4&&u.guard&&u.nation===n&&u.i<13))
  assert.equal(get('troopTitle(team[0])'),titles[n][tier-2])
  assert.equal(get('classOf(team[0])'),classes[n])
  assert.equal(get('troopTitle(JSON.parse(JSON.stringify(team[0])))'),titles[n][tier-2])
  assert.equal(get('squadSize(team[0])'),5)
 }
})
test('support slot is locked at level I and excluded from DLC, tutorial and dynasty lineages; invalid purchases are no-ops',()=>{
 const {ctx,get}=harness()
 const check=(f,session,house,tier)=>{ctx.faction=f;ctx.session=session;ctx.house=house;ctx.nodes=[{o:1,castle:true,tier,x:30,y:40}];ctx.team=[];ctx.stock=[500,0];assert.equal(get('allows(nodes[0],4,true)'),false);get('purchase(4,true)');assert.equal(ctx.team.length,0);assert.equal(ctx.stock[0],500)}
 check(0,'Story',0,1);check(4,'Story',0,3);check(0,'Tutorial',0,3);check(0,'Custom Battle',1,3);check(0,'Custom Battle',0,3)
 ctx.faction=0;ctx.session='Story';ctx.house=0;ctx.nodes=[{o:1,tier:2,ruin:true,x:30,y:40}];ctx.team=[];ctx.stock=[500,0]
 assert.equal(get('allows(nodes[0],4,true)'),false)
 get('purchase(4,true)');assert.equal(ctx.team.length,0);assert.equal(ctx.stock[0],500)
})

test('real recruitment panel shows fifth card at proper tier and routes card clicks to atomic purchase',()=>{
 const {ctx,get}=harness()
 const names=['Monks','Acolytes','Assassins','Undying Assassins']
 for(let n=0;n<4;n++){
  ctx.faction=n;ctx.nodes=[{o:1,castle:true,tier:1,x:30,y:40}];ctx.stock=[500,0];ctx.team=[]
  get('panel()')
  assert.equal(ctx.shop.children.length,5)
  const support=ctx.shop.children[3]
  assert.equal(support.children[1].textContent,names[n])
  assert.equal(support.children[2].textContent,'Unlock · Lv 2')
  assert.equal(support.can(),false)
  support.onclick();assert.equal(ctx.team.length,0)
  ctx.nodes[0].tier=2
  get('panel()')
  const active=ctx.shop.children[3]
  assert.equal(active.can(),true)
  active.onclick();assert.equal(ctx.team.length,5);assert.equal(ctx.stock[0],320)
  assert.equal(get('troopTitle(team[0])'),names[n])
 }
 ctx.faction=4;ctx.nodes=[{o:1,castle:true,tier:3}];get('panel()');assert.equal(ctx.shop.children.length,4)
 ctx.faction=0;ctx.session='Tutorial';get('panel()');assert.equal(ctx.shop.children.length,4)
})
test('human support heals an existing wounded ally through the current fieldMedicine mechanic',()=>{
 const {ctx,get}=harness()
 ctx.faction=0;ctx.nodes=[{o:1,castle:true,tier:2,x:30,y:40}];ctx.team=[];ctx.stock=[500,0]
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
 ctx.faction=4;ctx.enemy=3;ctx.nodes=[{o:2,castle:true,tier:2,x:40,y:40,realm:3}];ctx.team=[]
 assert.equal(get('raiseCompany(nodes[0],3,4,true,state,"foe").length'),5)
 assert.equal(ctx.state.foe,819)
 assert(ctx.team.every(u=>u.o===2&&u.banner===3&&u.nation===3&&u.role===4))
 assert.equal(get('troopTitle(team[0])'),'Undying Assassins')
 ctx.nodes[0].realm=4
 assert.equal(get('raiseCompany(nodes[0],4,4,true,state,"foe").length'),0)
 assert.equal(ctx.state.foe,819)
})
