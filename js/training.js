// A separate practice match. Lessons read the actual game state, not click counts.
const lesson=document.createElement('div')
lesson.id='lesson';lesson.hidden=true
lesson.innerHTML='<div class="lessonTop"><span></span><button type="button" aria-label="Exit tutorial">Exit</button></div><h3></h3><p aria-live="polite"></p><progress max="9"></progress><button id="graduate" hidden>Start Game</button>'
game.append(lesson)
const lessonExit=lesson.querySelector('button'),graduateBtn=lesson.querySelector('#graduate')
const foldLesson=foldPanel(lesson,lessonExit,'tutorial')
let trainingContext=null,lessonStep=-1,highlight=null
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
lessonExit.onclick=()=>exitBattle(false)
graduateBtn.onclick=()=>{exitBattle(false);start.click()}
function lessonTarget(){
 const homeBase=nodes[0],target=nodes[3]
 const findCard=label=>[...shop.children].find(b=>b.querySelector('div')?.textContent===tr(label))
 if(target.o===1&&!target.rebuilding)return [9,'Ready for battle','Your squad secured Frostford. In a campaign, capture every site. Beat the clock and protect every village for extra stars. Open Esc → Manage → Field Guide for class counters.',graduateBtn]
 if(target.o===1)return [8,'Hold the village','Your soldiers entered the ruins. Keep them inside to rebuild the walls. Garrisoned troops regain health once repairs finish.']
 if(target.ruin)return [7,'Secure the ruins','The walls have fallen. Keep your squad nearby until the village changes hands.']
 if(team.some(u=>u.o===1&&u.dest===target))return [6,'March and siege','Your soldiers follow the road and attack automatically. Watch the wall bar beneath Frostford. Use the speed button to march faster.']
 if(!built(homeBase,5)){
 if(marketSite===homeBase&&mode==='Build')return [1,'Build a House','Click House. It costs ' + plotCosts[5][0] + ' coins and increases your limit from four squads to five. Mines produce coins and Sanctums produce mana.',findCard('House')]
 return [0,'Prepare your keep','Select the glowing + beside Crown Keep. Castles have three plots, villages and towers have two.']
 }
 if(!team.some(u=>u.o===1)){
 if(marketSite===homeBase&&mode==='Realm')return [3,'Recruit a squad','Click Swordsman. One purchase hires nine soldiers. They wait inside the castle until you give an order.',findCard('Swordsman')]
 return [2,'Open Crown Keep','Your army now has five squad slots. Click the highlighted castle to see its troops. Villages and mage towers have smaller rosters.']
 }
 if(!selected)return [4,'Select your soldiers','Click the sword above Crown Keep to select the entire squad. The colored ring shrinks as soldiers fall.']
 if(!selected.stance)return [5,'Choose a formation','Click Lv 1 · Ranks below to form a shield wall. It reduces incoming damage by 20% and slows the march by 20%.',stanceBtn]
 return [6,'Take Frostford','Select the highlighted enemy village to cross the river and attack.']
}
function coach(){
 if(!trainingContext||paused)return
 const [step,name,tip,button]=lessonTarget()
 if(step===9)run=false
 if(highlight!==button){highlight?.classList.remove('lessonFocus');highlight=button;button?.classList.add('lessonFocus')}
 if(lessonStep===step&&lesson.querySelector('h3').textContent===tr(name))return
 lessonStep=step
 lesson.querySelector('span').textContent=step===9?'TRAINING COMPLETE':'FIELD TRAINING  ·  '+(step+1)+' / 9'
 lesson.querySelector('h3').textContent=tr(name)
 lesson.querySelector('p').textContent=tr(tip)
 lesson.querySelector('progress').value=step===9?9:step
 graduateBtn.hidden=step!==9
 lessonExit.textContent=step===9?'Main Menu':'Exit'
 if(step===9)foldLesson(false)
 lesson.classList.toggle('finished',step===9)
}
function guidePoint(){
 if(lessonStep===0){
 const lot=lots.find(p=>p.a===nodes[0])
 return {x:lot.x,y:lot.y-6,r:13}
 }
 if(lessonStep===2)return {x:nodes[0].x,y:nodes[0].y-12,r:30}
 if(lessonStep===4){
 const b=badges.find(b=>b.unit.o===1)
 return b&&{x:b.x,y:b.y,r:12}
 }
 if(lessonStep>=6&&lessonStep<9)return {x:nodes[3].x,y:nodes[3].y-8,r:23}
}
function guideLight(){
 const p=guidePoint()
 if(!p||paused)return
 const phase=quieterMotion.matches?0:Math.sin(performance.now()*.005)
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
 else if(lessonStep===6&&selected&&siteAt(p)===nodes[3])dispatchClick(nodes[3])
 coach()
}
game.addEventListener('click',e=>{
 if(!trainingContext||paused)return
 const b=e.target.closest('button')
 if(!b||lesson.contains(b)||b.closest('header'))return
 if(b!==highlight){e.stopImmediatePropagation();return}
},true)
