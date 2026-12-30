// A separate practice match. Lessons read the actual game state, not click counts.
const lesson=document.createElement('div')
lesson.id='lesson';lesson.hidden=true
lesson.innerHTML='<div class="lessonTop"><span></span><button type="button" aria-label="Exit tutorial">Exit</button></div><h3></h3><p aria-live="polite"></p><progress max="9"></progress><button id="graduate" hidden>Start Game</button>'
game.append(lesson)
const lessonExit=lesson.querySelector('button'),graduateBtn=lesson.querySelector('#graduate')
const foldLesson=foldPanel(lesson,lessonExit,'tutorial')
let trainingContext=null,lessonStep=-1,highlight=null,campaignGuide=false,campaignGuideTarget=-1
const campaignGuideKey=()=>faction===0?'wilds.dawn.guide':'wilds.realm.guide.'+faction
function startCampaignGuide(){
 if(session!=='Story'||faction>=4||level!==0||sideMission>=0||progress[faction]>0)return
 try{if(campaignStore.getItem(campaignGuideKey())==='1')return}catch{}
 campaignGuide=true;prepareGuideTarget();lessonStep=-1;game.classList.add('campaignGuide');lesson.hidden=false;foldLesson(false);coach()
}
function endCampaignGuide(remember=true){
 if(!campaignGuide)return
 campaignGuide=false;campaignGuideTarget=-1;lessonStep=-1;highlight?.classList.remove('lessonFocus');highlight=null;lesson.hidden=true;game.classList.remove('campaignGuide')
 if(remember)try{campaignStore.setItem(campaignGuideKey(),'1')}catch{}
}
function guideHome(){return campaignGuide?nodes[state.origin]:nodes[0]}
function guideTarget(){
 if(!campaignGuide)return nodes[3]
 // The level layout itself does not change. Use the existing village on the
 // original road nearest the home gate; its location survives a conquest.
 return nodes[campaignGuideTarget]||nodes[3]
}
function prepareGuideTarget(){
 const i=state.origin,frontier=[...new Set(paths[i].map(route=>route.p.find(v=>nodes.includes(v)&&v.o!==1)).filter(Boolean))]
 const ordered=frontier.sort((a,b)=>Number(a.castle||a.tower)-Number(b.castle||b.tower)||paths[i][nodes.indexOf(a)].d-paths[i][nodes.indexOf(b)].d)
 campaignGuideTarget=nodes.indexOf(ordered[0])
}
const guideText=(en,ro)=>gameLocale.value==='ro'?ro:en

training.onclick=()=>{
 trainingContext={session,custom,route,faction,enemy,level,rate,pageRealm}
 session='Tutorial';custom={rich:1,land:0,house:0,count:1}
 route=Array(15).fill(1);faction=0
 game.classList.add('training');lesson.hidden=false
 battle(0)
}
function resetLesson(){
 foldLesson(false)
 lessonStep=-1;ai=Infinity;rate=1;speed.textContent='1×'
 nodes[0].place='Crown Keep';nodes[3].place='Frostford'
}
function leaveLesson(){
 highlight?.classList.remove('lessonFocus');highlight=null
 lesson.hidden=true;game.classList.remove('training')
 ;({session,custom,route,faction,enemy,level,rate,pageRealm}=trainingContext)
 speed.textContent=rate+'×';trainingContext=null;lessonStep=-1
}
lessonExit.onclick=()=>campaignGuide?endCampaignGuide():exitBattle(false)
graduateBtn.onclick=()=>{if(campaignGuide){endCampaignGuide();return}exitBattle(false);startStory()}
function lessonTarget(){
 const homeBase=guideHome(),target=guideTarget()
 const findCard=label=>[...shop.querySelectorAll('button')].find(b=>b.querySelector('div')?.textContent===tr(label))
 if(campaignGuide){
  if(target.o===1&&!target.rebuilding)return [9,guideText('Your first capture','Prima cucerire'),guideText('Capture every hostile site to win. Use + plots for mines (gold) or houses (more squads). Watch the enemy!','Cucerește toate așezările inamice pentru victorie. Folosește + pentru mine (aur) sau case (mai multe trupe). Atenție la inamic!'),graduateBtn]
  if(target.o===1)return [8,guideText('Restore the village','Reconstruiește satul'),guideText('Leave troops near the captured village until its walls are rebuilt.','Lasă trupe lângă satul cucerit până se refac zidurile.')]
  if(target.ruin)return [7,guideText('Secure the ruins','Asigură ruinele'),guideText('Hold your squad near the ruins until control changes.','Ține trupa lângă ruine până se schimbă proprietarul.')]
  if(team.some(u=>u.o===1&&u.dest===target))return [6,guideText('March and siege','Marș și asediu'),guideText('Units follow the road and fight automatically. Watch the wall bar.','Trupele urmează drumul și atacă automat. Urmărește bara zidurilor.')]
  if(!team.some(u=>u.o===1)){
   if(marketSite===homeBase&&mode==='Recruit')return [3,guideText('Choose your first squad','Alege prima trupă'),guideText('Choose the highlighted troop for 100 gold. Recruits wait inside until ordered out.','Alege trupa evidențiată pentru 100 aur. Recruții așteaptă în castel până le dai ordin.'),shop.querySelector('button[data-kind="native"][data-role="0"]')]
   return [2,guideText('Recruit your first squad','Recrutează prima trupă'),guideText('Capture all enemy settlements to win. Tap your glowing castle; you have 100 gold for your first squad.','Cucerește toate așezările inamice pentru victorie. Apasă castelul evidențiat; ai 100 aur pentru prima trupă.')]
  }
  if(!selected)return [4,guideText('Select your soldiers','Selectează soldații'),guideText('Tap the troop symbol above your castle to select the whole squad.','Apasă simbolul trupei deasupra castelului pentru a selecta întreaga trupă.')]
  return [5,guideText('Capture the first settlement','Cucerește prima așezare'),guideText('Tap the highlighted enemy settlement to send your squad. Combat is automatic.','Apasă pe așezarea inamică evidențiată ca să trimiți trupa. Lupta este automată.')]
 }
 if(target.o===1&&!target.rebuilding)return [9,'Ready for battle','Your squad secured Frostford. In a campaign, capture every site. Beat the clock and protect every village for extra stars.',graduateBtn]
 if(target.o===1)return [8,'Hold the village','Your soldiers entered the ruins. Keep them inside to rebuild the walls. Garrisoned troops regain health once repairs finish.']
 if(target.ruin)return [7,'Secure the ruins','The walls have fallen. Keep your squad nearby until the village changes hands.']
 if(team.some(u=>u.o===1&&u.dest===target))return [6,'March and siege','Your soldiers follow the road and attack automatically. Watch the wall bar beneath Frostford. Use the speed button to march faster.']
 if(!built(homeBase,5)){
 if(marketSite===homeBase&&mode==='Build')return [1,'Build a House','Click House. It costs ' + plotCosts[5][0] + ' coins and increases your limit from four squads to five. Mines produce coins and Sanctums produce mana.',findCard('House')]
 return [0,'Prepare your keep','Select the glowing + beside Crown Keep. Castles have three plots, villages and towers have two.']
 }
 if(!team.some(u=>u.o===1)){
 if(marketSite===homeBase&&mode==='Recruit')return [3,'Recruit a squad','Click Swordsman. One purchase hires nine soldiers. They wait inside the castle until you give an order.',findCard('Swordsman')]
 return [2,'Open Crown Keep','Your army now has five squad slots. Click the highlighted castle to see its troops. Villages and mage towers have smaller rosters.']
 }
 if(!selected)return [4,'Select your soldiers','Click the sword above Crown Keep to select the entire squad. The colored ring shrinks as soldiers fall.']
 return [5,'Take Frostford','Select the highlighted enemy village to cross the river and attack.']
}
function coach(){
 if((!trainingContext&&!campaignGuide)||paused)return
 const [step,name,tip,button]=lessonTarget()
 if(step===9&&!campaignGuide)run=false
 if(highlight!==button){highlight?.classList.remove('lessonFocus');highlight=button;button?.classList.add('lessonFocus')}
 if(lessonStep===step&&lesson.querySelector('h3').textContent===tr(name))return
 lessonStep=step
 lesson.querySelector('span').textContent=campaignGuide?(step===9?guideText('FIRST CAPTURE','PRIMA CUCERIRE'):guideText('FIELD GUIDE','GHID DE LUPTĂ')+' · '+Math.min(4,Math.max(1,step-1))+' / 4'):step===9?'TRAINING COMPLETE':'FIELD TRAINING  ·  '+(step+1)+' / 9'
 lesson.querySelector('h3').textContent=tr(name)
 lesson.querySelector('p').textContent=tr(tip)
 lesson.querySelector('progress').max=campaignGuide?4:9
 lesson.querySelector('progress').value=campaignGuide?Math.min(4,Math.max(0,step-2)):step===9?9:step
 graduateBtn.hidden=step!==9
 lessonExit.textContent=campaignGuide?guideText('Skip guide','Sari peste'):step===9?'Main Menu':'Exit'
 graduateBtn.textContent=campaignGuide?guideText('Continue mission','Continuă nivelul'):'Start Game'
 if(step===9)foldLesson(false)
 lesson.classList.toggle('finished',step===9)
}
function guidePoint(){
 if(lessonStep===0){
 const lot=lots.find(p=>p.a===guideHome());if(!lot)return null
 return {x:lot.x,y:lot.y-6,r:13}
 }
 if(lessonStep===2)return {x:guideHome().x,y:guideHome().y-12,r:30}
 if(lessonStep===4){
 const b=badges.find(b=>b.unit.o===1)
 return b&&{x:b.x,y:b.y,r:12}
 }
 if(lessonStep>=5&&lessonStep<9)return {x:guideTarget().x,y:guideTarget().y-8,r:23}
}
function guideLight(){
 const p=guidePoint()
 if(!p||paused)return
 const phase=!pilotMotion()?0:Math.sin((typeof ambientClock==='function'?ambientClock():time)*5)
 c.save();c.translate(p.x,p.y);c.lineWidth=1.1;c.strokeStyle='#ffdf77'
 c.shadowColor='#ffb528';c.shadowBlur=10
 c.beginPath();c.arc(0,0,p.r+phase,0,Math.PI*2);c.stroke()
 c.translate(0,-p.r-4+phase*1.6);c.fillStyle='#ffed87';c.strokeStyle='#5e310d'
 c.beginPath();c.moveTo(-5,-6);c.lineTo(0,0);c.lineTo(5,-6);c.lineTo(0,-4);c.closePath();c.fill();c.stroke();c.restore()
}
function lessonClick(p){
 if(lessonStep===0&&lotAt(p)?.a===nodes[0])dispatchClick(p)
 else if(lessonStep===2&&siteAt(p)===nodes[0])dispatchClick(nodes[0])
 else if(lessonStep===4&&guidePoint()&&dist(guidePoint(),p)<20)dispatchClick(guidePoint())
 else if(lessonStep===5&&selected&&siteAt(p)===nodes[3])dispatchClick(nodes[3])
 coach()
}
game.addEventListener('click',e=>{
 if(!trainingContext||paused)return
 const b=e.target.closest('button')
 if(!b||lesson.contains(b)||b.closest('header'))return
 if(b!==highlight){e.stopImmediatePropagation();return}
},true)
