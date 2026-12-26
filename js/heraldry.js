const hosts=new Image()
hosts.onload=()=>{atlasCache.clear();dirty=true;if(!game.hidden)ui();if(guild.open)refreshGuild()}
hosts.src='assets/models/units/hosts.webp'
const sigils=[
 'M-3 3L4 -4L5 -5L4 -2L-2 4M-5 1L-1 5M-4 4L-5 5',
 'M-5 -3Q4 -6 3 5L-5 -3M-4 4L5 -5M2 -5H5V-2',
 'M-4 5L3 -3M1 -3L5 -5L3 -1Z M-1 -2L2 1',
 'M0 -5L5 -3Q5 3 0 5Q-5 3 -5 -3Z M0 -4V3',
 'M-3 -5C-10 8 10 8 3 -5L1 -4C6 4 -6 4 -1 -4Z',
 'M-4 5L1 -2M1 -2L0 -5L4 -5L5 -2L3 0Z M-4 -3H-2M-3 -4V-2',
 'M-5 2H5M-3 1L0 -3L3 1M-4 0L4 -5M-3 3a1 1 0 1 0 .1 0M3 3a1 1 0 1 0 .1 0M2 -5H5',
 'M-1.6 -5H1.6V-1.6H5V1.6H1.6V5H-1.6V1.6H-5V-1.6H-1.6Z',
 // Great helm with a split visor.
 'M-4.5 -1V-2Q-4 -5 0 -5Q4 -5 4.5 -2V-1H-4.5Z M-4.5 1H-1V5L-4.5 3Z M4.5 1H1V5L4.5 3Z',
 // Dragon profile, with swept horns and a parted jaw.
 'M-5.6 4.9L-4.8 1.2L-5.7 -1.3L-3.6 -1.2L-4.8 -5.8L-1.2 -3.4L.3 -5.6L1 -2.9L3.8 -2.8L5.8 -1.1L3.6 .4L.7 .05L2.4 1.6L5.5 1.7L4.3 3.3L1.3 3.2L-.1 4.8Z',
 // Original Wilds role marks: broad silhouettes remain legible on a 20px badge.
 'M-5 3L-3 1L-2 2L3 -4L5 -5L4 -2L0 4L1 5L-1 6Z', // sword
 'M-3 -4.8Q4 -4 4 0Q4 4 -3 4.8M-3 -4.8V4.8M-5 0H5M3 -2L5 0L3 2', // bow & arrow
 'M-5 5L2 -2L1 -3L5 -5L4 -1L3 -2L-4 6Z', // lance
 'M-5 -4L0 -5L5 -4L4 1L0 5L-4 1Z M-1 -3V2L0 3L1 2V-3Z', // shield (etched center)
 'M-5 3L-5 0L-3 -2L0 -2L1 -4L4 -5L3 -2L5 0L3 3L0 2L-1 5L-3 5Z', // cavalry
 'M0 5V-1M0 -5A2 2 0 1 0 0 -1A2 2 0 1 0 0 -5Z', // staff
 'M-5 2H4V3H-5Z M-4 -5L-2 -3L2 -4L2 -3L-2 -2L-1 1H3L1 2H-3Z M-3 3A1 1 0 1 0 -1 3A1 1 0 1 0 -3 3Z M2 3A1 1 0 1 0 4 3A1 1 0 1 0 2 3Z', // siege
 'M-1.3 -5H1.3V-1.3H5V1.3H1.3V5H-1.3V1.3H-5V-1.3H-1.3Z', // healer
 'M-4.9 5L-4.6 2.6Q-4.2 -.3 -2.6 -2.2L-2.9 -5.6L-.8 -4.2L.9 -5.5L1.1 -3.7Q3.2 -3 5.2 -.7L4.7 1L2.7 1.6L1.1 .2L.8 2.3L2.6 5Z', // mounted horse head
 'M-1 -3Q4 -6 4 -1L2 1L4 2L5 4L3 4L1 2L-1 2L-3 4L-5 4L-4 2L-2 1L-3 0L-3 -2L-1 -2L0 0L2 -1Q2 -4 -1 -3Z', // scorpion tail & pincers
 'M0 -5L1.7 -1.7L5 -1L2 1L3 5L0 2.8L-3 5L-2 1L-5 -1L-1.7 -1.7Z', // ninja star
 'M-4 4Q1 2 4 -5L5 -4Q3 2 -2 5L-3 6Z M-4 0L1 4L0 5L-5 1Z', // curved samurai blade
 'M-5 2L-3 -3L0 -5L3 -3L5 2L3 5L-3 5Z M-3 -1L-1 0L-2 1Z M3 -1L1 0L2 1Z', // troll face
 'M-5 -2H1L2 -3H5V0H1L0 4H-3L-2 1H-5Z', // frost gunsmith
 'M-5 -4Q0 -1 5 -4L4 -1L1 1L1 5H-1V1L-4 -1Z', // crossbow
 'M-5.2 4.2L-4.8 1.7Q-5.7 -.2 -4.3 -2.1L-4.5 -3.4L-3.2 -3.4L-2.4 -4.4L-1.4 -3.5L-.4 -3.9L.6 -2.6L5.8 -1.4L5.8 .6L4.7 1.7L1.2 1.7L-.6 4.3Z', // River Warden lizard head
 'M-5.1 -5.5L-2.1 -3.4L0 -4.1L2.1 -3.4L5.1 -5.5L4.4 -1.3L5 .3L3.7 .6L4 2.1L2.2 2.6L1.45 5.1L0 5.6L-1.45 5.1L-2.2 2.6L-4 2.1L-3.7 .6L-5 .3L-4.4 -1.3Z' // frontal wolf head
].map(d=>new Path2D(d))
// The archer badge uses a clear curved bow, string and arrow. The old
// generic faction pennant paths stay untouched; only the squad seal uses it.
const bowSeal=new Path2D('M-3.7 -5.2Q4 -4.5 3.6 0Q4 4.5 -3.7 5.2M-3.7 -5.2L-2.2 0L-3.7 5.2M-5.3 0H5.2M3.1 -1.85L5.2 0L3.1 1.85')
function badgeSigil(role){return role===1||role===11?bowSeal:sigils[role]}
const seals=new Map()
const rimColors=[
 ['#ffe3ae','#a26034','#fbc28c','#70381f','#df915a'],
 ['#ffffff','#718796','#e3f7ff','#384e66','#afc6e4'],
 ['#ffffd0','#cb8626','#fff590','#985119','#ffdd67']
]
function seal(role,n,tier=1){
 const key=role+sigils.length*(n+8*(tier-1))
 if(seals.has(key))return seals.get(key)
 const pic=document.createElement('canvas');pic.width=pic.height=100
 const g=pic.getContext('2d');g.translate(50,50);g.scale(5,5)
 const metal=g.createLinearGradient(0,-10,0,10)
 rimColors[tier-1].forEach((v,i)=>metal.addColorStop(i/4,v))
 const ink=g.createRadialGradient(-2,-4,0,0,0,9)
 ink.addColorStop(0,shades[n]);ink.addColorStop(1,'#100d17')
 for(const [r,k] of [[10,'#1b1010'],[9.6,metal],[8.6,'#281918'],[7,ink]]){
 g.fillStyle=k;g.beginPath();g.arc(0,0,r,0,7);g.fill()
 }
 // Etched facets and rivets are baked only once for each medal.
 for(let j=0;j<24;j++){
 const a=j*Math.PI/12
 g.beginPath();g.arc(0,0,9.12,a,a+.075);g.strokeStyle=j%2?'#ffffff99':'#331a1066';g.lineWidth=.55;g.stroke()
 }
 const mark=badgeSigil(role)
 g.lineCap=g.lineJoin='round';g.strokeStyle='#ffefbc';g.lineWidth=1.2
 if(role>=10&&role!==11&&role!==15){g.fillStyle='#fff0c3';g.fill(mark,'evenodd');g.lineWidth=.45;g.stroke(mark)}
 else g.stroke(mark)
 if(role===9){
  g.fillStyle='#ffedb1';g.fill(mark)
  g.fillStyle='#39161b';g.beginPath();g.moveTo(.45,-2.4);g.lineTo(2.25,-1.65);g.lineTo(.85,-.8);g.closePath();g.fill()
 }else if(role===18||role===25){
  // One dark eye keeps the compact animal profile recognisable. The lizard
  // has an elongated jaw and low crest, distinct from the horned drake.
  g.fillStyle='#351e24';g.beginPath();g.arc(role===18?1.65:-1.25,role===18?-2:-1.8,.66,0,7);g.fill()
  if(role===25){g.beginPath();g.arc(4.55,-.72,.3,0,7);g.fill();g.strokeStyle='#351e24';g.lineWidth=.52;g.beginPath();g.moveTo(.4,.62);g.lineTo(5.3,.35);g.stroke()}
 }else if(role===26){
  g.fillStyle='#351e24'
  for(const side of [-1,1]){g.beginPath();g.moveTo(side*3,-1.4);g.lineTo(side*.75,-.55);g.lineTo(side*1.4,.35);g.closePath();g.fill()}
  g.beginPath();g.moveTo(-1.25,1.65);g.lineTo(1.25,1.65);g.lineTo(0,2.9);g.closePath();g.fill()
 }
 if(role===7||role===8){g.fillStyle='#ffefbc';g.fill(mark)}
 g.fillStyle='#160f0c';g.strokeStyle=metal;g.lineWidth=.38
 g.beginPath();g.roundRect(-4.3,4.4,8.6,5.4,1.3);g.fill();g.stroke()
 g.textAlign='center';g.fillStyle=rimColors[tier-1][2];g.font='bold 5px Georgia'
 g.fillText(tierMark[tier],0,8.85,7.5)
 seals.set(key,pic);return pic
}
function badgeRole(u){
 const nation=u.nation??u.banner
 if(!u.engine&&u.i===6)return 9 // original Drake/Wyrm/Dragon recruit identity
 if(!u.boss&&u.guard&&u.skin===16&&u.role===0&&u.title==='Drake')return 9
 if(!u.guard&&!u.engine&&!u.boss){
  // Exact Human River Warden recruit (i=4, specialist skin78), not a
  // doctrine, a fortress warden, or another realm's lizard-like soldier.
  if(u.i===4&&(u.skin===78&&(nation==null||nation===0)||nation===0&&u.title==='River Warden'))return 25
  const wolfNation=(u.skin-76)/7
  if(u.i===2&&(Number.isInteger(wolfNation)&&wolfNation>=0&&wolfNation<8&&(nation==null||nation===wolfNation)||typeof u.title==='string'&&/(?:^| )Wolf$/.test(u.title)||u.skin==null&&!u.title))return 26
 }
 if(wildsNative(u)){
  if(u.role===4){
   if(u.nation===1&&u.frostTroll===true)return 22
   if(u.nation===2)return 20
   if(u.nation===3)return 21
  }
  if(u.nation===1&&u.role===1)return 23
  if(u.nation===0&&u.role===1&&u.trainingTier>=2)return 24
  if(u.nation===3&&u.role===1)return 11 // archer appearance, unchanged Mage combat class
  if((u.nation===0||u.nation===3)&&u.role===2)return 18 // actual mounted Knights / Horsemen
  if(u.nation===2&&u.role===2)return 19
  return 10+classOf(u)
 }
 return u.guard&&u.role===2&&(u.nation??u.banner)===0?8:classOf(u)
}
function insignia(b,u){
 const n=u.nation??u.banner??(u.o===1?faction:enemy)
 if(b.active){
 const grow=quieterMotion.matches?1.06:1.07+.04*Math.sin(performance.now()*.006)
 c.scale(grow,grow);c.strokeStyle='#fff9ae';c.lineWidth=.85;c.beginPath();c.arc(0,0,10.6,0,7);c.stroke()
 }
 c.drawImage(seal(badgeRole(u),n,u.trainingTier||1),-10,-10,20,20)
 c.strokeStyle=tones[n];c.lineWidth=1.32;c.beginPath();c.arc(0,0,7.77,2.18,2.18+5.06*b.fraction);c.stroke()
 if(u.o>1){c.fillStyle='#ff5949';c.beginPath();c.moveTo(-2,9);c.lineTo(2,9);c.lineTo(0,12);c.fill()}
 for(let j=0;j<(u.veterancy||0);j++){c.fillStyle='#ffdd67';c.fillRect(-3+j*2.35,-10,1.9,1.9)}
}
function drawFighter(u,img,x,y,z,role,walk,run,beat,thrust,wind,pace,rise,pose,nativeArt=typeof hasWildsArt==='function'&&hasWildsArt(u)){
 const stride=pose.stride,swing=pose.swing,hit=u.hit>0,defend=hit||u.protect>time
 const motion=u.engine?0:pose.idle*.016*(1-pose.blend)+pace*(stride*.045+(run?.13:.052))*pose.blend
 const lean=motion+(thrust-wind*.65)*[.25,-.14,.28,-.1,.19,-.22,.13,-.15][role]-clamp(u.hit/.15,0,1)*.16
 const breathe=u.engine||pose.quiet?0:(.009+.015*pose.blend)*swing
 const h=z*(1+breathe-(defend?.045:0)-wind*.05)
 c.save();c.translate(x,y)
 // Two offset support phases keep one boot planted under the hips.
 const vertical=u.heading==='north'||u.heading==='south'
 const legs=!nativeArt&&!u.engine&&(u.guard?u.skin!==26:![0,2,6].includes(u.i))
 if(walk&&legs&&quality.value!=='Low'){
 c.lineCap='round'
 for(const sign of [-1,1]){
 const foot=sign*stride*pace*z*(run?.25:.19)
 const lift=Math.max(0,sign*Math.cos(beat))*pace*z*.15
 const knee=foot*.48+z*.09+lift*.5
 c.strokeStyle=sign<0?'#281d19':'#50362a';c.lineWidth=z*.115
 c.beginPath();c.moveTo(sign*.07*z,-z*.32)
 if(vertical){
 const depth=foot*(u.heading==='north'?-.33:.33)
 c.lineTo(sign*z*.11,-z*.18-lift*.45)
 c.lineTo(sign*z*.135,rise-lift+depth-.36);c.stroke()
 c.fillStyle='#63402c';c.fillRect(sign*z*.135-.48,rise-lift+depth-.66,.96,.53)
 continue
 }
 c.lineTo(u.face*knee,-z*.17-lift*.45);c.lineTo(u.face*foot,rise-lift-.28)
 c.lineTo(u.face*(foot+z*.075),rise-lift-.28);c.stroke()
 }
 }
 if(u.engine){
 c.translate(-(u.dirX??u.face)*thrust*.8,-(u.dirY||0)*thrust*.8)
 }else if(vertical){
 c.rotate(swing*pace*.047)
 c.translate(0,(u.heading==='north'?-1:1)*(thrust*.36-wind*.22))
 }else c.rotate(u.face*lean)
 const crop=walk&&legs&&quality.value!=='Low'?pace*.105:0
 c.drawImage(img,0,0,img.width,img.height*(1-crop),-z*.5,-h,z,h*(1-crop))
 if(u.veterancy){c.fillStyle=u.veterancy===3?'#ffcd47':'#fae7ad';c.fillRect(-1,-h-1,2,.52)}
 if(!nativeArt&&!u.engine&&vertical&&role===1&&quality.value!=='Low'&&(wind||thrust)){
  c.save();c.translate(0,-h*.48);c.rotate(u.heading==='north'?-Math.PI/2:Math.PI/2)
  c.strokeStyle='#ffcb86';c.lineWidth=.48;c.beginPath();c.arc(1,0,2.4,-1.27,1.27);c.stroke()
  c.strokeStyle='#fff4dc';c.lineWidth=.22;c.beginPath();c.moveTo(1.7,-2.3);c.lineTo(1.7-wind*2.7,0);c.lineTo(1.7,2.3);c.stroke()
  c.restore()
 }
 if(!nativeArt&&!u.engine&&!vertical&&quality.value!=='Low'&&(thrust||wind||defend)){
 c.scale(u.face*z/8,z/8);c.translate(1.7-swing*pace*.43+(role===2?thrust*1.6:0),-3.3-wind*.43)
 c.lineCap='round'
 if((defend&&!thrust)||role===3){
 c.fillStyle=defend?'#ffdf89':'#af8552';c.strokeStyle='#4b352a';c.lineWidth=.32
 c.beginPath();c.moveTo(0,-1.7);c.lineTo(1.9,-1.4);c.lineTo(1.6,.6);c.lineTo(.9,1.5);c.lineTo(0,.5);c.closePath();c.fill();c.stroke()
 }else if(role===0||role===2){
 c.rotate((role===2?1.14:.36)+motion+thrust*(role===2?.33:1.55)-wind*(role===2?.22:.97))
 c.strokeStyle='#63351d';c.lineWidth=.65;c.beginPath();c.moveTo(0,.7);c.lineTo(0,-4);c.stroke()
 c.strokeStyle='#fff3c9';c.lineWidth=.46;c.beginPath();c.moveTo(0,role===2?-3:0);c.lineTo(0,role===2?-5:-3.7);c.stroke()
 }else if(role===1){
 c.strokeStyle='#ffc777';c.lineWidth=.39;c.beginPath();c.arc(-.5,0,2.1,-1.24,1.24);c.stroke()
 c.strokeStyle='#fff';c.lineWidth=.19;c.beginPath();c.moveTo(.2,-2);c.lineTo(-1.9*wind-.25*thrust,0);c.lineTo(.2,2);c.stroke()
 }else if(role===5||role===7){
 c.rotate(.28+thrust*.64-wind*.5)
 c.strokeStyle='#c48c4e';c.lineWidth=.35;c.beginPath();c.moveTo(0,1);c.lineTo(0,-3);c.stroke()
 c.fillStyle=role===5?'#edbbff':'#83ffbb'
 c.beginPath();c.arc(0,-3,.43+wind*.58+thrust*.29,0,7);c.fill()
 }else if(thrust){
 c.strokeStyle=['#fff','#fff','#fff','#fff','#ffda7c','#dcabff','#ff8a40','#95ffcb'][role];c.lineWidth=.64
 c.beginPath();c.arc(1,-1,1+thrust*2,-1.3,1.1);c.stroke()
 }
 }
 c.restore()
}
let orderMark=null,cameraTarget=null
function panCamera(dt){
 if(!cameraTarget)return
 const v=cameraTarget
 const blend=quieterMotion.matches?1:1-Math.exp(-dt*.019)
 view.z+=(v.z-view.z)*blend
 aim(view.x+(v.x-view.x)*blend,view.y+(v.y-view.y)*blend)
 if(Math.abs(view.z-v.z)+Math.abs(view.x-v.x)+Math.abs(view.y-v.y)<.012){
 view.z=v.z;aim(v.x,v.y);cameraTarget=null
 }
 if(typeof loop==="function")loop.still=false
}
function destinationArt(){
 if(!orderMark)return
 const {x,y,at,attack}=orderMark,t=time-at
 if(t>1.1||t<0){orderMark=null;return}
 c.save();c.translate(x,y);c.globalAlpha=1-t/1.1
 c.strokeStyle=attack?'#ff6e49':'#ffed94';c.lineWidth=1.2
 c.beginPath();c.ellipse(0,0,6+12*t,3+6*t,0,0,7);c.stroke()
 for(let j=0;j<4;j++){
 c.rotate(Math.PI/2);c.beginPath();c.moveTo(-2,10-5*t);c.lineTo(0,7-5*t);c.lineTo(2,10-5*t);c.stroke()
 }
 c.restore()
}
function pennant(a,w){
 if(!a.o||!operational(a)||!a.castle)return
 const n=architecture(a),t=quieterMotion.matches?0:time*4+a.x
 c.save();c.translate(a.x-w*.24,a.y-w*.52)
 c.fillStyle='#422512';c.fillRect(-.45,-13,.86,13)
 c.fillStyle='#ffdd83';c.fillRect(-.68,-13.6,1.36,1.36)
 for(let j=0;j<10;j++){
 const y=-12+.11*j*Math.sin(t-j*.55),h=5-(j>6?(n%2?j-6:0):0)
 c.fillStyle=j%4===0?tones[n]:shades[n];c.fillRect(j*.86,y,.98,h)
 c.fillStyle='#ffda78';c.fillRect(j*.86,y,.98,.46)
 }
 c.translate(3.5,-9.6);c.scale(.34,.34);c.strokeStyle='#fff2ac';c.lineWidth=2;c.stroke(sigils[n]);c.restore()
}
function sunAndRiver(){
 if(quality.value==='Low')return
 c.save()
 c.fillStyle=['#7098a008','#ffbb400b','#b6541a0a','#99ceff12'][seasonIndex()];c.fillRect(0,0,640,332)
 const dusk=sceneLighting(time,pilotMotion()).dusk
 c.fillStyle='rgba(38,33,68,'+dusk*.10+')';c.fillRect(0,0,640,332)
 if(pilotMotion()&&(pilot()||region.flow))currentArt()
 c.restore()
}
