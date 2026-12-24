const contracts=[
 ['Scout both flanks','Survey every site','scout',1],
 ['Hold the road','Control settlements','land',3],
 ['Supply the fleet','Store mana','mana',90],
 ['Repair the ramparts','Reach settlement level','tier',3],
 ['Grove of silence','Keep casualties below','loss',3],
 ['The gilded key','Save coins','coin',350],
 ['Camp at the ford','Build training halls','train',1],
 ['Take the harbor','Control castles','fort',2],
 ['Icebound','Build a market','farm',1],
 ['Storm lanterns','Scout the entire valley','scout',1],
 ['The winter mint','Build a mint','mint',1],
 ['Longboats','Build two sawmills','wood',2],
 ['North wind','Win with high morale','morale',85],
 ['Whispering glacier','Craft equipment pieces','gear',2],
 ['Oath of the watch','Build an academy','academy',1],
 ['Snowfall','Control settlements','land',3],
 ['Dust runners','Win before 140 seconds','time',140],
 ['Venom harvest','Store mana','mana',75],
 ['At the wells','Maintain morale','morale',88],
 ['Copper trail','Build mines','mine',2],
 ['Sand mirrors','Build a sanctum','sanctum',1],
 ['Traces in the ash','Research levels','tech',2],
 ['Salt fortress','Raise towers','tower',2],
 ['Toll road','Save coins','coin',400],
 ['Moon watch','Train a veteran','veteran',1],
 ['Sons of the eclipse','Control settlements','land',5],
 ['The black reliquary','Craft the relic','relic',1],
 ['Spirit road','Construct portals','portal',2],
 ['Battle tested','Train a veteran','veteran',1],
 ['Last beacon','Build a mana altar','altar',1]
]
function contract(){
 const entry=contracts[(faction*14+level)%contracts.length]
 const count=n=>owned().filter(v=>v.extra.includes(n)).length
 const building=n=>owned().reduce((s,v)=>s+built(v,n),0)
 const current={scout:Number(visited.filter(Boolean).length==nodes.length),trade:+state.trade,mana:stock[1],tier:Math.max(0,...owned().map(v=>v.tier)),loss:state.loss,coin:stock[0],train:count(6),fort:owned().filter(v=>v.castle).length,farm:building(2),mint:building(0),wood:building(1),morale:state.morale,gear:state.gear.filter(Boolean).length,academy:count(1),rep:state.rep,time,peace:+!!state.pact,mine:count(3),sanctum:building(3),tech:state.tech,tower:count(5),friends:+state.allies,land:owned().length,relic:state.gear[3],portal:count(8),veteran:+team.some(u=>u.o===1&&u.veterancy),altar:count(7)}
 const [name,label,key,n]=entry,v=current[key],done=['loss','time'].includes(key)?v<n:v>=n
 return {done,name,atVictory:['loss','time','morale'].includes(key),text:name+' — '+label+' ('+Math.floor(v)+' / '+n+')'}
}
function sceneArt(){
 const high=quality.value!='Low'
 if(!high)return
 c.save()
 for(let n of nodes){
 if(n.tier>1){
 c.font='bold 7px Georgia';c.fillStyle='#ffe7a9';c.strokeStyle='#261622';c.lineWidth=2
 const name=['','','II','III','IV','V'][n.tier]
 c.strokeText(name,n.x-16,n.y+3);c.fillText(name,n.x-16,n.y+3)
 }
 if(n.rebuilt>time){
 const t=n.rebuilt-time;c.fillStyle='#fff4bc'
 for(let j=0;j<14;j++){let x=n.x+Math.sin(j*3.1)*20,y=n.y-38*(1-t/2)-j%4;c.font='8px Georgia';c.fillText('✦',x,y)}
 }
 }
 c.restore()
}
const frontierOrders=[
 ['The Cleaved Ridge','Control both mountain roads. The citadel has no northern gate.',[[50,142],[108,66],[108,213],[244,122],[382,75],[390,204],[435,138],[244,211]],'01 02 13 23 27 34 46 65 57 37'],
 ['The Long Ford','Cross in two columns. The garrison defends the upper ford.',[[54,130],[79,66],[85,210],[210,148],[400,66],[388,210],[426,143],[242,61],[286,194]],'01 02 03 17 74 37 38 28 85 56 64'],
 ['Red Steps','The south road leaves our east flank exposed.',[[52,138],[105,70],[119,211],[238,143],[404,73],[420,209],[321,193],[237,61],[238,216]],'01 02 17 23 37 74 36 64 65 28 86'],
 ['Vault of Glass','Drive a wedge through the center to divide their troops.',[[56,140],[77,68],[80,210],[250,132],[387,67],[390,210],[426,137],[221,65],[210,213],[153,131],[331,148]],'01 02 09 17 28 93 73 83 3a a6 74 85 46 56'],
 ['The Harbor Road','The center overlooks the road to both landing sites.',[[65,77],[413,206],[105,200],[360,65],[236,151],[193,65],[322,198]],'05 02 24 54 53 34 46 61 31'],
 ['Drowned Bells','Land on the near bank and send scouts across the lower bridge.',[[70,70],[414,198],[54,186],[392,65],[226,147],[145,213],[318,130],[216,63]],'02 25 54 46 61 63 07 73 74 51'],
 ['Star Pilgrims','Guard the three crossings. Our supply line runs to the east.',[[63,66],[413,205],[86,193],[391,77],[231,122],[155,85],[313,187],[193,210],[293,56]],'05 02 54 27 74 46 61 13 38 84 58 76'],
 ['Twin Watch','Their lookout posts can see the entire southern valley.',[[108,65],[388,206],[122,205],[377,73],[246,135],[236,61],[244,210],[52,126],[433,140]],'07 72 26 61 18 83 35 50 54 46 47 48'],
 ['The Hidden Port','The western pass is a trap. A reserve can hold the far bank.',[[52,143],[125,71],[115,200],[222,64],[406,75],[398,202],[310,140],[211,206]],'01 02 13 27 37 36 76 64 65 45'],
 ['Beacon of Ash','Destroy the guard at the crossroads before marching east.',[[56,140],[147,70],[151,207],[246,131],[351,74],[342,204],[419,140],[244,58],[237,213]],'01 02 13 23 34 35 46 56 17 74 28 85'],
 ['Root and Stone','One road circles the peak. Take it before the rains.',[[65,136],[75,67],[90,208],[195,119],[425,70],[407,210],[319,177],[224,208],[309,64]],'01 02 13 23 27 76 65 54 48 83 36'],
 ['The Last Cairn','The eastern loop leads behind their walls.',[[61,135],[100,69],[113,215],[239,154],[391,70],[390,208],[428,135],[241,65],[239,218],[149,137],[332,123]],'01 02 19 29 93 38 37 74 85 3a a4 a5 46 56'],
 ['The Watchers','The valley narrows beneath the old tower.',[[71,78],[399,197],[63,205],[392,64],[208,131],[266,62],[284,203]],'04 02 24 46 45 53 61 31'],
 ['Golden Causeway','Keep one detachment back to defend the northern ford.',[[72,66],[395,206],[76,197],[385,71],[243,164],[167,121],[329,129],[233,65]],'05 52 54 46 61 63 07 73 74 24'],
 ['March of the Flock','The enemy controls the middle road. Outflank them.',[[79,79],[417,191],[63,202],[400,60],[230,144],[160,104],[317,166],[176,211],[292,70]],'02 05 57 27 74 46 61 13 38 84 58 68'],
 ['The Silent Spire','Two long approaches lead to the heart of their city.',[[80,75],[403,202],[85,204],[406,69],[252,139],[228,68],[212,206],[145,139],[351,132]],'07 72 26 61 18 83 35 50 74 48 56']
]
function frontierLayout(){
 if(session!='Story'||faction<2||faction>3||level<2||level>9)return
 const [, ,points,roads]=frontierOrders[(faction-2)*8+level-2]
 nodes.forEach((v,i)=>{let [x,y]=points[i];v.x=faction==3?480-x:x;v.y=level>=6?274-y:y})
 links=roads.split(' ').map(pair=>[...pair].map(z=>parseInt(z,16)))
}

// A read-only campaign log, independent of any running battle.
function campaignJournal(){
 heading.textContent=factions[faction]+' · Journal'
 pages.replaceChildren();choices.replaceChildren();logline.textContent=''
 notes.textContent='Capture every site to win. Earn 3 stars within the first time limit, 2 within the second, or 1 for finishing. Larger maps allow more time.'
 const history=readRecord('wilds.notes'+faction,{})
 choices.style.display='block'
 for(let i=0;i<14;i++){
  const row=document.createElement('div'),stars=medals[faction].scores[i]
  const best=history[i]?.best
  row.className='record'
  const name=places[route[i+1]][(i+1)%2]
  const title=document.createElement('b'),result=document.createElement('span')
  title.textContent=(i+1)+' · '+name+(history[i]?.order?' ✓':'')
  result.textContent=i>progress[faction]?'Locked':!stars?'Available':(Number.isFinite(best)?clockText(best)+'  ':'')+'★'.repeat(stars)+'☆'.repeat(3-stars)
  row.append(title,result);choices.append(row)
 }
 book.showModal()
}
