const folk=new Image()
folk.src='assets/models/units/houses.webp'
const houses=['Native kingdom','Verdant Court','Ashen Dominion','Stonefang Clans','Drake Dynasty','Veil Legion']
const houseTech=['','Heartwood','Infernal pact','Blood oath','Sunfire','Ethereal veil']
const houseLore=['Use your kingdom’s own warriors and castle.','Forest monsters · +45% health, −20% speed','Demons · +45% damage, −20% health','Orcs · +40% melee power, shorter range','Dragons · +40% reach, slower attacks','Spirits · +40% speed, −15% health']
const houseUnits=[[],['Sapling','Thorncaller','Elder Oak'],['Imp','Hellbinder','Infernal'],['Raider','Slinger','Warchief'],['Drake','Firewing','Sky Tyrant'],['Wisp','Oracle','Soul Keeper']]
const blood=()=>session=='Story'?0:custom.house||0
function lineage(u){
 const h=blood()
 if(!h||u.o!=1)return
 if(h==1){u.hp*=1.45;u.speed*=.8}
 if(h==2){u.atk*=1.45;u.hp*=.8}
 if(h==3){if(u.range<26)u.atk*=1.4;u.range*=.86}
 if(h==4)u.range*=1.4
 if(h==5){u.speed*=1.4;u.hp*=.85}
 u.hp=u.max=Math.round(u.hp)
 u.skin=12+h
}
function specialArt(g,id,x,y,w){
 if(id==17){g.save();g.filter='hue-rotate(95deg) brightness(1.35)';portrait(g,12,x,y,w);g.restore();return}
 if(folk.naturalWidth)g.drawImage(folk,(id-13)*443.5+3,439,436,440,x,y,w,w)
}
function castleArt(g,x,y,w){
 let h=blood()
 if(h==5){g.save();g.filter='hue-rotate(80deg)';g.drawImage(newArt,1331,0,437,420,x,y,w,w);g.restore()}
 else if(folk.naturalWidth)g.drawImage(folk,(h-1)*443.5,0,440,417,x,y,w,w)
}
const missions=[
 ['Greenwatch','Map the first pass before the enemy closes it.'],
 ['The Toll','The outpost has fallen silent. Find the missing patrol.'],
 ['Salt Wind','We need a defensible shore for our fleet.'],
 ['Ember Line','Hold the western line against their counterattack.'],
 ['Black Pines','Bring every hidden village into view.'],
 ['The Bells','Hold their gate while the bells ring.'],
 ['Red Quarry','Seize the mine to cut their supply route.'],
 ['Breaking Dawn','Hold the citadel until dawn.'],
 ['Long Winter','We must keep the hearth burning.'],
 ['Ice Lanterns','Our scouts need safe passage beyond the ice.'],
 ['Seven Fires','Light the beacons along the route.'],
 ['The Crossing','We must land before the strait freezes.'],
 ['Last Watch','Keep the ice gate standing.'],
 ['Starlit Trail','Chart the old paths through the dark.'],
 ['White Banner','Break their defenses and plant our banner.'],
 ['Clear Skies','Drive the last invaders from our coast.']
]
function chapterQuest(){
 state.task='Conquest'
 if(session!='Story')return
 if(faction<2&&level<8){
 const i=faction*8+level
 state.variant=i
 if([0,2,4,9,10,13].includes(i))state.task='Explore'
 if([3,8,12].includes(i))state.task='Defend'
 }
 if(state.task=='Defend')state.keep=sel
 if(journal[level-1]?.choice==1){state.rep=1;stock[2]+=12}
 if(journal[level-1]?.choice==2){state.rep=-1;stock[0]+=20}
}
function checkTask(){
 if(state.task=='Defend'){
 if(nodes[state.keep].o!=1){finish(false);return true}
 if(time>=90&&!team.some(u=>u.boss)){finish(true);return true}
 }
 if(state.task=='Explore'&&visited.filter(Boolean).length==nodes.length&&!team.some(u=>u.boss)){finish(true);return true}
 return false
}
function activeSkill(){
 let u=selected
 if(!u||u.i>=7||u.guard||time<(u.cool||0)||stock[3]<8)return
 const near=team.filter(v=>dist(v,u)<55)
 if(u.i==0)u.regen=time+10
 if(u.i==1)stock[0]+=18
 if(u.i==2)near.filter(v=>v.o==2).forEach(v=>v.frozen=time+4)
 if(u.i==3){u.protect=time+7;u.haste=time+6}
 if(u.i==4)near.filter(v=>v.o==2).forEach(v=>v.poison=10)
 if(u.i==5||u.i==6)near.filter(v=>v.o==2).forEach(v=>v.hp-=u.i==5?6:9)
 stock[3]-=8;u.cool=time+16;wave={x:u.x,y:u.y,start:time};run=true
}
