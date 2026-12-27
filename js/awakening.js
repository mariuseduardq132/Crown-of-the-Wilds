// Preserve the original 27ms-per-character cadence, but append the text
// once per visible frame. Catch up after a dropped frame instead of building
// a queue of layout-changing interval callbacks.
function createStoryTyping(write,complete){
 let frame=0,value='',count=0,elapsed=0,lastAt=0,active=false
 function pause(){if(frame)cancelAnimationFrame(frame);frame=0}
 function stop(){pause();active=false}
 function finish(){
  if(!active)return
  stop()
  if(count<value.length)write(value.slice(count))
  count=value.length;complete()
 }
 function step(now){
  frame=0
  if(!active||document.hidden)return
  elapsed+=Math.max(0,now-lastAt);lastAt=now
  const next=Math.min(value.length,Math.floor(elapsed/27))
  if(next>count){write(value.slice(count,next));count=next}
  if(count===value.length){finish();return}
  frame=requestAnimationFrame(step)
 }
 function resume(){
  if(!active||frame||document.hidden)return
  lastAt=performance.now();frame=requestAnimationFrame(step)
 }
 function start(text,immediate=false){
  stop();value=text;count=elapsed=0;active=true
  if(immediate||!value.length)finish()
  else resume()
 }
 return {start,stop,pause,resume,finish}
}
// The first number is the last completed mission. The archive follows the existing save.
const wildChronicle=(()=>{
 const pages=[
 ['A Land of Peace','Un ținut pașnic','For centuries, the kingdoms of the Wilds lived in peace, protected by an ancient magic that guarded the lands against the darkness beneath.','Veacuri întregi, regatele din The Wilds au trăit în pace. O magie străveche le păzea de întunericul din adâncuri.'],
 ['The Forgotten Evil','Răul uitat','But beneath the mountains, an ancient civilization remained imprisoned, forgotten by history... yet never truly defeated.','Dar sub munți zăcea încătușată o civilizație străveche, uitată de istorie… și totuși niciodată învinsă.'],
 ['The Awakening','Trezirea','On the night of the Crimson Moon, the ancient seals shattered. The Forsaken had awakened.','În noaptea Lunii Stacojii, vechile peceți s-au sfărâmat. Cei Uitați se treziseră.'],
 ['The Monster King','Regele monștrilor','Led by Varkhul, the Hollow King, the monsters emerged from the depths to reclaim a world they once ruled.','Sub porunca lui Varkhul, Regele Vidului, monștrii au ieșit din adâncuri să-și ia înapoi lumea pe care o stăpâniseră cândva.'],
 ['The Invasion','Invazia','Village after village fell. The northern defenses collapsed, and the shadow of the Forsaken spread across the Wilds.','Satele au căzut unul câte unul. Apărarea nordului a cedat, iar umbra Celor Uitați s-a întins peste The Wilds.'],
 ['The Last Hope','Ultima speranță','With the kingdoms divided and their armies scattered, the fate of the Wilds now rests in your hands, Commander.','Regatele sunt dezbinate și oștile risipite. Soarta ținuturilor e acum în mâinile tale, comandante.'],
 ['The Bell Keeper','Păzitoarea clopotului','General Morga rang the abbey bell three times. Her soldiers lowered their spears. Long ago, three strokes had called her children home.','Generala Morga a tras de trei ori clopotul abației. Ostașii ei au coborât sulițele. Demult, trei bătăi îi chemau copiii acasă.'],
 ['A Crossing','Trecerea','“The king ordered me to take the bridge,” Morga told the last fleeing child. “He said nothing about the hour.” She waited until dusk.','„Regele mi-a poruncit să iau podul”, i-a spus Morga ultimului copil care fugea. „A uitat să spună la ce oră.” A așteptat până la amurg.'],
 ['The Keeper of Names','Păstrătorul numelor','General Seneth counted every house his army burned. A mapmaker before the exile, he remembered the names of the families beneath each foundation.','Generalul Seneth număra fiecare casă arsă de oastea lui. Cartograf înainte de exil, încă știa numele familiilor îngropate sub fiecare temelie.'],
 ['The First City','Primul oraș','He scraped the lime from the abbey wall. Beneath the portraits of human kings stood the first people of the Wilds, building our capital. The Forsaken.','A răzuit varul de pe zidul abației. Sub portretele regilor oamenilor, primii locuitori din The Wilds ridicau capitala noastră. Cei Uitați.'],
 ['The Stolen Kingdom','Regatul furat','The human founders stole their kingdom. They sealed its people beneath the mountains and taught their children to call the prison a shield.','Întemeietorii regatelor oamenilor le-au furat țara. I-au închis sub munți și și-au învățat copiii să numească temnița scut.'],
 ['The Hollow King','Regele Vidului','“I will give them our thousand years below,” vowed Varkhul. Morga broke ranks. “I came home so no child would grow up in the dark.”','„Le voi da mia noastră de ani în beznă”, a jurat Varkhul. Morga a rupt rândurile. „M-am întors ca niciun copil să nu mai crească în întuneric.”'],
 ['The Broken Crown','Coroana frântă','Varkhul fell. At the open gate, Morga rang the bell three times. From deep in the mountain, a thousand little bells answered.','Varkhul a căzut. La poarta deschisă, Morga a tras de trei ori clopotul. Din inima muntelui i-au răspuns mii de clopoței.'],
 ['The Second Seal','A doua pecete','Seneth unfolded his oldest chart. A second prison lay beneath the sea. That night, its seal opened like an eye.','Seneth și-a desfăcut cea mai veche hartă. Sub mare se afla o a doua temniță. În noaptea aceea, pecetea ei s-a deschis ca un ochi.'],
 ]
 const intros=[
 [0,'Banners of the Dawn','Stindardele zorilor','The ancient watchfires have gone dark. The Forsaken march from Nightfall. You command the Dawn: reclaim your villages, restore the roads, and carry the Crown to the Hollow King.','Vechile focuri de veghe s-au stins. Cei Uitați pornesc din Nightfall. Comanzi Regatul Zorilor: recucerește satele, refă drumurile și poartă Coroana până la Regele Vidului.'],
 [1,'The Frostward Seal','Pecetea gheții','The ice wardens hear a voice beneath the mountains. The Forsaken have broken the southern seal. Protect the frozen keeps and lead your people from the snowfields to Nightfall.','Străjerii gheții aud o voce sub munți. Cei Uitați au frânt pecetea sudică. Apără cetățile înghețate și condu poporul din câmpiile înzăpezite până la Nightfall.'],
 [5,'Guardians of the Wells','Paznicii fântânilor','The shadow of Nightfall reaches the desert roads. Sunspire’s caravans can no longer reach their wells. Rally the Scorpions, reclaim the oases and end the Hollow King’s advance.','Umbra din Nightfall ajunge pe drumurile deșertului. Caravanele din Sunspire nu mai pot ajunge la fântâni. Adună scorpionii, recucerește oazele și oprește înaintarea Regelui Vidului.'],
 [3,'Return from the Deep','Întoarcerea din adâncuri','The old seal breaks and the Forsaken step into daylight again. Their kingdom was taken long ago. Claim Nightfall, then journey to the three rival crowns and forge a new age.','Vechea pecete se rupe, iar Cei Uitați pășesc din nou în lumină. Regatul le fusese luat cu mult timp în urmă. Revendică Nightfall, apoi pornește spre cele trei coroane rivale și întemeiază o epocă nouă.']
 ]
 const epilogues=[
 [0,'The Crown at Dawn','Coroana zorilor','The bells of Down Keep rang in a clear morning. With the Hollow King defeated, the human banners returned to the hilltops. The Crown decreed that the roads would belong to every traveler; beneath the open gates, rebuilding began.','Clopotele din Down Keep au răsunat într-o dimineață senină. După înfrângerea Regelui Vidului, steagurile oamenilor au revenit pe coline. Coroana a declarat drumurile deschise tuturor călătorilor; sub porțile larg deschise, reconstrucția a început.'],
 [1,'The Thawing Oath','Jurământul dezghețului','The last shadow left the ice. Frostveil’s wardens sealed the ruined passages, not to imprison a people, but to keep the sleeping magic safe. In the first blue dawn, their crystal lanterns shone across the rebuilt kingdom.','Ultima umbră a părăsit gheața. Străjerii din Frostveil au pecetluit trecerile ruinate, nu ca să închidă un popor, ci ca să păzească magia adormită. În primii zori albaștri, felinarele de cristal au luminat regatul reconstruit.'],
 [5,'A Sun on the Horizon','Soare la orizont','From Sunspire’s terraces the Scorpions watched the first caravans return. The wells and golden roads were theirs again. They laid down their banners beside the gates, promising that the next generation would know the desert as home, not as a battlefield.','De pe terasele din Sunspire, scorpionii au privit primele caravane întorcându-se. Fântânile și drumurile aurii le aparțineau din nou. Și-au așezat steagurile lângă porți, promițând că următoarea generație va cunoaște deșertul drept casă, nu câmp de luptă.'],
 [3,'The Returned Kingdom','Regatul întors','The three crowns had fallen, and the Forsaken stood beneath a sky their ancestors had never seen. Varkhul’s throne was reclaimed, but the children of the depths asked for light, not another prison. The new age began with an open gate.','Cele trei coroane căzuseră, iar Cei Uitați stăteau sub un cer pe care strămoșii lor nu-l văzuseră. Tronul lui Varkhul fusese recâștigat, dar copiii adâncurilor au cerut lumină, nu o altă temniță. Noua epocă a început cu o poartă deschisă.']
 ]
 const marks=[0,3,7,11,12],starts=[0,6,8,10,12,14]
 const root=document.createElement('section')
 root.id='awakening';root.hidden=true
 root.innerHTML='<div class="folio"><div class="scene"><img alt=""><aside></aside></div><article><small></small><h2></h2><p></p><button class="advance"></button></article></div><button class="omit"></button>'
 document.body.append(root)
 const [folio,scene,firstImage,mist,article,count,title,body,next,skip]=['.folio','.scene','img','aside','article','small','h2','p','.advance','.omit'].map(s=>root.querySelector(s))
 const score=new Audio('assets/awakening/score.mp3'),paper=new Audio('assets/awakening/paper.mp3')
 function syncFolioSound(){
  score.muted=!+volume.value;score.volume=(+volume.value||0)*.0083
  paper.muted=!+effects.value;paper.volume=(+effects.value||0)*.0055
  if(paper.muted)paper.pause()
 }
 volume.addEventListener?.('input',syncFolioSound)
 effects.addEventListener?.('input',syncFolioSound)

 score.loop=true
 const ro=()=>gameLocale.value==='ro'
 const word=(en,r)=>ro()?r:en
 const key=()=> 'wilds.tale.'+faction
 let index,end,complete,text,turn,short,chapter,textNode,img=firstImage,prepared=null,ending=false,opening=false
 const typing=createStoryTyping(s=>textNode.appendData(s),done)
 function done(){
  if(index===end-1)next.textContent=opening||!ending&&chapter===0?word('BEGIN CAMPAIGN','ÎNCEPE CAMPANIA'):word('RETURN TO MAP','ÎNAPOI LA HARTĂ')
 }
 function preparePage(target){
  const image=new Image()
  image.alt='';image.decoding='async'
  const ready=new Promise(resolve=>{
   let started=false
   const loaded=()=>{
    if(started)return
    started=true
    if(!image.naturalWidth){resolve(false);return}
    // Decode before placing the illustration on the moving leaf. Older
    // browsers without decode() can use the completed loaded image.
    if(typeof image.decode==='function'){
     try{Promise.resolve(image.decode()).then(()=>resolve(true),()=>resolve(false))}catch{resolve(false)}
    }else resolve(true)
   }
   image.addEventListener('load',loaded,{once:true})
   image.addEventListener('error',()=>resolve(false),{once:true})
   image.src='assets/awakening/'+target+'.webp'
   if(image.complete)loaded()
  })
  return {target,image,ready}
 }
 function prepareNext(){prepared=!short&&index+1<end?preparePage(index+1):null}
 function renderImage(image=null){
  if(image){
   img.replaceWith(image);img=image
  }else img.src='assets/awakening/'+(opening?intros[faction][0]:ending?epilogues[faction][0]:index)+'.webp'
  scene.classList.toggle('fire',[2,4,10,11].includes(index))
 }
 function renderText(start=true){
  const p=opening?intros[faction].slice(1):ending?epilogues[faction].slice(1):pages[index]
  count.textContent=opening?word('PROLOGUE','PROLOG'):ending?word('EPILOGUE','EPILOG'):word('THE AWAKENING','TREZIREA')+'   ·   '+(index+1)+' / '+end
  title.textContent=p[+ro()]
  text=p[2+Number(ro())]
  textNode=document.createTextNode('');body.replaceChildren(textNode)
  next.textContent=word('Continue ›','Continuă ›')
  if(start)typing.start(text,short)
 }
 function render(){renderImage();renderText();prepareNext()}
 function cancelTurn(){
  const active=turn;turn=null
  if(active){
   clearTimeout(active.timeout)
   if(active.animation){
    active.animation.onfinish=active.animation.oncancel=null
    active.animation.cancel()
   }
   active.leaf?.remove()
  }
  next.removeAttribute('aria-disabled')
 }
 function close(){
  if(root.hidden)return
  typing.stop();cancelTurn();prepared=null
  root.hidden=true;score.pause();score.currentTime=0
  for(const el of [world,game,campaigns,home])el.inert=false
  try{if(opening)campaignStore.setItem('wilds.intro.'+faction,'1');else if(ending)campaignStore.setItem('wilds.epilogue.'+faction,'1');else campaignStore.setItem(key(),Math.max(chapter,Number(campaignStore.getItem(key())??-1)))}catch{};ending=opening=false
  complete();resumeMusic()
 }
 function landPage(active){
  if(turn!==active||root.hidden)return
  // Move the very same decoded image from the leaf onto the left page
  // before removing the leaf, in one frame. No decode flash or blank back.
  renderImage(active.page.image)
  cancelTurn()
  typing.start(text,short)
  prepareNext()
 }
 function beginTurn(active,ready){
  if(turn!==active||root.hidden||active.started)return
  active.started=true;clearTimeout(active.timeout)
  // If an image cannot be decoded quickly, progress directly rather than
  // stalling the story or flipping a blank sheet.
  if(!ready||!active.page.image.naturalWidth||typeof folio.animate!=='function'){
   index=active.page.target;cancelTurn();render();return
  }
  const leaf=document.createElement('div'),front=article.cloneNode(true),back=document.createElement('div')
  leaf.className='leaf';leaf.setAttribute('aria-hidden','true');leaf.inert=true
  front.classList.add('leaf-front');front.querySelector('button').tabIndex=-1
  back.className='leaf-back scene';back.append(active.page.image)
  leaf.append(front,back);folio.append(leaf);active.leaf=leaf
  // Underlying right page appears as the leaf turns. Keep the left image
  // and the next typewriter untouched until the reverse face lands.
  index=active.page.target;renderText(false)
  try{
   active.animation=leaf.animate([{transform:'rotateY(0deg)'},{transform:'rotateY(-180deg)'}],
    {duration:640,easing:'cubic-bezier(.38,.06,.28,1)',fill:'both'})
   active.animation.onfinish=active.animation.oncancel=()=>landPage(active)
   if(document.hidden)active.animation.pause()
  }catch{landPage(active)}
 }
 function advance(){
  if(turn||root.hidden)return
  if(body.textContent!==text){typing.finish();return}
  const target=index+1
  if(target>=end){close();return}
  syncFolioSound();if(!paper.muted){paper.currentTime=0;paper.play().catch(()=>{})}
  if(short){index=target;render();return}
  const page=prepared?.target===target?prepared:preparePage(target)
  const active={page,started:false,leaf:null,animation:null,timeout:0}
  turn=active;next.setAttribute('aria-disabled','true')
  active.timeout=setTimeout(()=>beginTurn(active,false),1200)
  page.ready.then(ready=>beginTurn(active,ready),()=>beginTurn(active,false))
 }
 function open(n,after,replay=false){
  if(faction>=4||session!=='Story'||!marks.includes(n))return after()
  let seen=-1
  try{seen=Number(campaignStore.getItem(key())??-1)}catch{}
  if(!replay&&seen>=n)return after()
  typing.stop();cancelTurn();prepared=null
  chapter=n;complete=after;ending=opening=false
  const i=marks.indexOf(n)
  index=replay?0:starts[i];end=starts[i+1]
  short=menuMotion.value==='off'||(menuMotion.value==='system'&&matchMedia('(prefers-reduced-motion: reduce)').matches)
  root.classList.toggle('still',short)
  root.hidden=false
  for(const el of [world,game,campaigns,home])el.inert=true
  mist.replaceChildren()
  if(!short)for(let j=0;j<14;j++){
   const spark=document.createElement('i')
   spark.style.cssText='left:'+j*7+'%;animation-delay:-'+j*.43+'s'
   mist.append(spark)
  }
  skip.textContent=word('Skip','Sari peste')
  player.pause();syncFolioSound();score.play().catch(()=>{})
  render();next.focus()
 }
 function intro(after){
  if(faction>=4||session!=='Story'||progress[faction]>0)return after()
  try{if(campaignStore.getItem('wilds.intro.'+faction)==='1')return after()}catch{}
  typing.stop();cancelTurn();prepared=null;opening=true;ending=false;chapter=0;index=0;end=1;complete=after
  short=menuMotion.value==='off'||(menuMotion.value==='system'&&matchMedia('(prefers-reduced-motion: reduce)').matches)
  root.classList.toggle('still',short);root.hidden=false
  for(const el of [world,game,campaigns,home])el.inert=true
  mist.replaceChildren();skip.textContent=word('Skip','Sari peste');player.pause();score.pause();render();next.focus()
 }
 function epilogue(after){
  if(faction>=4||session!=='Story'||progress[faction]<12)return after()
  try{if(campaignStore.getItem('wilds.epilogue.'+faction)==='1')return after()}catch{}
  typing.stop();cancelTurn();prepared=null;ending=true;opening=false;chapter=12;index=0;end=1;complete=after
  short=menuMotion.value==='off'||(menuMotion.value==='system'&&matchMedia('(prefers-reduced-motion: reduce)').matches)
  root.classList.toggle('still',short);root.hidden=false
  for(const el of [world,game,campaigns,home])el.inert=true
  mist.replaceChildren();skip.textContent=word('Skip','Sari peste');player.pause();score.pause();render();next.focus()
 }
 root.onclick=e=>e.target===skip?close():advance()
 document.addEventListener('keydown',e=>{
  if(root.hidden)return
  e.stopImmediatePropagation()
  if(e.key==='Escape'){e.preventDefault();close()}
  else if(['Enter',' ','ArrowRight'].includes(e.key)){e.preventDefault();if(!e.repeat)(document.activeElement===skip?close():advance())}
 },true)
 document.addEventListener('visibilitychange',()=>{
  if(root.hidden)return
  if(document.hidden){typing.pause();turn?.animation?.pause();score.pause()}
  else{typing.resume();turn?.animation?.play();if(!ending&&!opening)score.play().catch(()=>{})}
 })
 return {open,intro,epilogue,replay:()=>open(marks.filter(n=>n<=progress[faction]).at(-1),()=>{},true)}
})()
