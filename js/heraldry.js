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
,
 'M-4.9 5L-5.3 2.9L-3.1 .7L-4.3 -.5L-2.8 -2L-1.6 -.8L3.8 -5.7L5 -5L3.6 -1.6L.2 1.8L1.3 3L-.1 4.2L-1.3 3L-3.5 5.3Z', // short sharp knife
 'M-5 4L-1.5 .5L-3 -1.8L-5 -3.2L-3.6 -5.1L.3 -3.8L2.7 -5.7L5 -3L3 -1.2L-.4 .3L-3.8 5.2Z', // broad axe
 'M-5 1L-3 -2L-2 -4L0 -5.5L2 -4L3 -2L5 1L4 4L1 5L-1 5L-4 4Z M-2.4 1.5L-1 0L1 0L2.4 1.5Z', // ooze / elemental crest
 'M-5 4L-1 0L-3.7 -1.5L-4 -5L-.3 -3.7L.5 -.9L4.9 -5L5.5 -4L1.4 .3L4.1 1L5 4.2L2 4.8L-.5 2L-4 5.1Z', // claws
 'M-4.8 4.9L-4.8 2L-2.2 -.5L-2.4 -3.7L0 -5.7L2.5 -3.7L2.3 -.5L4.8 2L4.8 4.9L2.6 3.8L0 5.4L-2.6 3.8Z', // guardian helm
 'M0 -5.5L1.5 -2L5 -2L2.5 .5L3.5 4L0 2.1L-3.5 4L-2.5 .5L-5 -2L-1.5 -2Z M0 4.5V5.8', // magic spark
 'M-5 4L-3.6 2.2L1.8 -3.5L.5 -4.7L5 -5.3L4.7 -.6L3.5 -1.7L-2.3 3.7L-4 5.4Z M-5 -1L-3.7 -2.2L1 2.5L-.3 3.7Z', // paired blade
 'M-5.2 4.7L-4.7 1.4L-2 -2.5L-1.4 -5.7L.8 -3L2.8 -5.4L3.5 -1.9L5.5 -.6L3.9 1.3L1.6 .8L2.8 4.2L.5 5.2L-1.1 2L-2.1 4.4Z' // armored beast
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
function seal(role,n,tier=1,identity=null){
 const key=identity?`${role}/${n}/${tier}/${identity.key}`:role+sigils.length*(n+8*(tier-1))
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
 const shape=identity?.shape??role,mark=badgeSigil(shape)
 g.save()
 if(identity){g.translate(0,-.55);g.scale(.88,.88)}
 g.lineCap=g.lineJoin='round';g.strokeStyle='#ffefbc';g.lineWidth=1.2
 if(shape>=10&&shape!==11&&shape!==15){g.fillStyle='#fff0c3';g.fill(mark,'evenodd');g.lineWidth=.45;g.stroke(mark)}
 else g.stroke(mark)
 if(shape===9){
  g.fillStyle='#ffedb1';g.fill(mark)
  g.fillStyle='#39161b';g.beginPath();g.moveTo(.45,-2.4);g.lineTo(2.25,-1.65);g.lineTo(.85,-.8);g.closePath();g.fill()
 }else if(shape===18||shape===25){
  // One dark eye keeps the compact animal profile recognisable. The lizard
  // has an elongated jaw and low crest, distinct from the horned drake.
  g.fillStyle='#351e24';g.beginPath();g.arc(shape===18?1.65:-1.25,shape===18?-2:-1.8,.66,0,7);g.fill()
  if(shape===25){g.beginPath();g.arc(4.55,-.72,.3,0,7);g.fill();g.strokeStyle='#351e24';g.lineWidth=.52;g.beginPath();g.moveTo(.4,.62);g.lineTo(5.3,.35);g.stroke()}
 }else if(shape===26){
  g.fillStyle='#351e24'
  for(const side of [-1,1]){g.beginPath();g.moveTo(side*3,-1.4);g.lineTo(side*.75,-.55);g.lineTo(side*1.4,.35);g.closePath();g.fill()}
  g.beginPath();g.moveTo(-1.25,1.65);g.lineTo(1.25,1.65);g.lineTo(0,2.9);g.closePath();g.fill()
 }
 if(shape===7||shape===8){g.fillStyle='#ffefbc';g.fill(mark)}
 g.restore()
 if(identity)troopSealCrests(g,identity)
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
// These are display identities only, never combat classes or recruitment ids.
// Realms share weapon families; each mark carries a distinct miniature nation
// crest plus a second role/rank rune. No portraits or troop art are redrawn.
const nativeSealShapes=[
 [10,11,18,16,7], [12,23,13,16,22], [33,11,19,16,20], [27,11,18,16,21],
 [28,23,13,16], [33,11,13,16], [9,15,31,16], [12,15,31,16]
]
const guildSealShapes=[29,27,26,28,25,15,9]
const houseSealShapes=[[10,15,30],[29,15,28],[33,32,34],[28,11,31],[9,34,30],[29,32,34]]
function troopBadgeIdentity(u,n){
 // Actual source identity, not text labels (which are localized or renamed
 // on tier upgrade). Houses retain the same family across nations.
 const realm=Math.max(0,Math.min(7,Number.isInteger(n)?n:0)),role=badgeRole(u)
 if(u.boss||u.neutral)return {key:`boss/${realm}/${u.skin??u.i}/${role}`,shape:role,crest:realm,rune:15}
 if(u.guard&&u.skin>=13&&u.skin<=17&&!u.engine){
  const house=u.skin-12,index=Math.max(0,Math.min(2,u.role??0))
  return {key:`house/${house}/${index}`,shape:houseSealShapes[house][index],crest:house-1,rune:12+index,house:true}
 }
 if(u.guard||u.engine){
  const index=u.engine?3:u.role??0
  let shape=nativeSealShapes[realm]?.[index]??role
  if(realm===0&&index===1&&u.trainingTier>=2)shape=24
  if(realm===1&&index===4&&u.frostTroll!==true)shape=15
  return {key:`native/${realm}/${index}/${shape}`,shape,crest:realm,rune:index}
 }
 if(Number.isInteger(u.i)&&u.i>=0&&u.i<7){
  const shape=u.i===4&&realm!==0?34:guildSealShapes[u.i]
  return {key:`guild/${realm}/${u.i}`,shape,crest:realm,rune:5+u.i}
 }
 return {key:`legacy/${realm}/${u.i}/${role}`,shape:role,crest:realm,rune:(u.i??0)%12}
}
// Heraldic geometric mini-runes occupy the left/right bottom shoulders,
// leaving the dominant weapon silhouette large, clean and legible at 20px.
const sealRunes=[
 '010111010', // cross
 '111101111', // ring
 '010101010', // diamond
 '101010101', // diagonal star
 '100100111', // corner
 '111010010', // hammer
 '101111010', // crown
 '111100110', // pennant
 '001010100', // slash
 '100010001', // reverse slash
 '110011010', // branch
 '010011110', // mirrored branch
 '101010111', // wings
 '010111101', // tower
 '111010111', // hourglass
 '110010011'  // wave
]
function troopSealCrests(g,id){
 // The tiny motifs are designed on a 3 × 3 pixel grid at battlefield
 // resolution, so a grayscale crest stays distinguishable on a 20px seal.
 // The bigger central icon remains a recognizable weapon or creature.
 const rune=(x,y,n)=>{
  g.fillStyle='#241a20';g.beginPath();g.arc(x,y,1.8,0,Math.PI*2);g.fill()
  g.fillStyle='#fff0c3'
  const motif=sealRunes[n%sealRunes.length]
  for(let i=0;i<9;i++)if(motif[i]==='1')g.fillRect(x+i%3-1.5,y+Math.floor(i/3)-1.5,1.04,1.04)
 }
 rune(-5,3.3,id.crest);rune(5,3.3,id.rune)
}
function troopSeal(u,n=u.nation??u.banner??(u.o===1?faction:enemy)){
 return seal(badgeRole(u),n,u.trainingTier||1,troopBadgeIdentity(u,n))
}
function insignia(b,u){
 const n=u.nation??u.banner??(u.o===1?faction:enemy)
 if(b.active){
 const grow=!pilotMotion()?1.06:1.07+.04*Math.sin((typeof ambientClock==='function'?ambientClock():time)*6)
 c.scale(grow,grow);c.strokeStyle='#fff9ae';c.lineWidth=.85;c.beginPath();c.arc(0,0,10.6,0,7);c.stroke()
 }
 c.drawImage(troopSeal(u,n),-10,-10,20,20)
 c.strokeStyle=tones[n];c.lineWidth=1.32;c.beginPath();c.arc(0,0,7.77,2.18,2.18+5.06*b.fraction);c.stroke()
 if(u.o>1){c.fillStyle='#ff5949';c.beginPath();c.moveTo(-2,9);c.lineTo(2,9);c.lineTo(0,12);c.fill()}
 for(let j=0;j<(u.veterancy||0);j++){c.fillStyle='#ffdd67';c.fillRect(-3+j*2.35,-10,1.9,1.9)}
}
// Joint coordinates on the finished miniature, in a 150 x 150 reference
// square. The same side art and cut lines are mirrored for both headings.
function limb(type,split,hip,...arm){return {type,split,hip,arm}}
const sidePlans=[
 limb('blade',76,121,67,90,55,99,64,110,109,150,129,150,86,94,75,81),
 limb('bow',71,107,71,56,59,64,97,80,139,69,117,47,85,51),
 limb('rider',69,103,71,59,63,67,85,82,101,73,93,63,77,53),
 limb('pike',72,125,69,88,59,100,106,149,125,149,91,101,74,81),
 limb('bow',61,115,70,62,64,76,127,66,128,36,97,41,85,57),
 limb('shield',69,113,72,77,55,95,81,122,113,105,110,39,94,47,89,60),
 limb('blade',74,126,69,92,61,105,111,141,139,135,104,115,78,86),
 limb('bow',72,122,76,73,82,87,99,95,90,147,139,146,144,18,106,25,99,74),
 limb('rider',58,115,102,69,95,78,107,92,149,60,148,4,94,8,95,52),
 limb('blade',66,107,59,72,50,85,134,119,140,99,74,77,65,64),
 limb('staff',71,103,84,68,76,76,109,79,88,123,141,133,145,9,100,11,109,67),
 limb('rider',77,111,72,68,67,78,94,86,99,70,82,58),
 limb('hammer',67,119,60,91,49,102,121,150,131,132,75,89,63,81),
 limb('bow',73,122,75,86,75,102,145,107,147,66,104,68,84,74),
 limb('hammer',63,113,62,88,59,104,91,109,99,144,150,143,139,65,99,68,86,86),
 limb('blade',63,119,62,93,56,105,111,143,130,135,79,93,68,85),
 limb('bow',75,120,78,79,76,94,99,102,80,144,133,144,151,12,104,30,102,82),
 limb('shield',62,109,73,79,65,95,103,141,137,99,117,65,96,55,82,78),
 limb('blade',77,113,68,91,58,111,100,115,135,95,143,68,103,90,79,95),
 limb('staff',73,122,73,79,69,93,85,98,60,150,71,150,100,94,150,21,150,0,105,0,88,71),
 limb('hammer',60,112,74,78,59,94,62,114,91,132,107,102,93,72),
 limb('pike',64,123,56,92,48,107,129,150,135,135,69,87,61,80),
 limb('staff',75,129,74,65,66,80,76,88,60,148,72,148,94,86,143,15,99,0,79,53),
 limb('shield',61,112,72,73,66,93,89,130,121,120,122,57,92,46,83,66)
]
const supportPlans={
 79:limb('staff',71,130,81,56,76,67,93,69,88,136,98,136,119,6,94,8,92,52),
 86:limb('staff',71,120,80,67,76,80,92,85,78,132,90,130,139,14,110,20,95,63),
 89:limb('blade',79,107,78,79,71,91,130,115,130,98,90,78,80,70),
 96:limb('blade',75,116,86,73,80,87,124,111,131,89,97,73,92,66)
}

const carts=[
 [34,109,15,19,91,122,15,18],[32,110,15,18,89,122,15,18],
 [30,108,15,18,86,122,14,17],[34,108,14,16,91,122,14,16],
 [31,109,15,17,92,121,15,17],[31,110,16,17,91,123,15,17],
 [30,109,14,17,92,123,15,17],[35,112,17,19,99,123,16,18]
].map(wheels=>({...limb('carriage',0,0,87,77,74,84,42,59,0,53,0,0,89,0,86,49,100,68),wheels}))
function jointPlan(u){
 if(u.engine)return carts[u.nation??u.banner]||null
 if(!u.guard){
  if(u.skin!=null&&(u.skin<74||u.skin>129))return null
  return recruitPlans[u.i]||legacyPlans[u.i-7]||null
 }
 if(u.skin>=13&&u.skin<=17)return dynastyPlans[u.skin-13]
 return sidePlans[u.skin-18]||supportPlans[u.skin]||null
}
// Anticipation, release and opposing arm swing. The signed overshoot
// returns smoothly to neutral as the existing attack envelope expires.
const jointArcs={
 wing:[.32,-.28,.37],blade:[-.85,.57,-.29],bow:[-.29,.19,-.14],staff:[-.52,.38,-.22],
 shield:[.28,-.34,-.17],rider:[-.36,.26,-.17],carriage:[-.24,.47,0],
 hammer:[-.68,.44,-.24],pike:[-.42,.31,-.16]
}
function jointAngle(type,step,wind,hit,idle){
 const a=jointArcs[type]
 return a[0]*wind+a[1]*hit*(1-2.12*(1-hit))+a[2]*(step+idle*.29)
}
// Recruitment uses the same seven silhouette families in all eight palettes.
// The slime's lower edge ripples instead of walking. Wing hinges sit on the back.
const recruitPlans=[
 limb('shield',76,118,57,94,30,69,5,84,23,137,73,133,72,95),
 limb('blade',75,109,88,91,76,104,96,124,150,80,145,51,106,89),
 limb('rider',76,106,41,81,52,70,0,43,0,100,31,99),
 limb('hammer',75,109,74,87,58,106,97,112,150,124,150,37,106,36,96,81),
 limb('pike',75,116,87,84,69,99,107,112,150,31,150,0,125,8,97,80),
 limb('staff',78,128,89,75,80,87,97,93,80,143,105,143,138,10,86,10,100,65),
 limb('wing',78,111,71,68,61,37,92,1,0,3,0,102,36,100,65,78)
]
const dynastyPlans=[
 limb('hammer',75,109,93,86,101,105,150,98,150,49,121,59,113,78),
 limb('pike',73,111,88,74,77,92,150,81,150,44,103,67),
 recruitPlans[3],recruitPlans[6],recruitPlans[5]
]
const legacyPlans=[recruitPlans[1],recruitPlans[2],recruitPlans[3],recruitPlans[4],recruitPlans[6],recruitPlans[5]]
const jointSheets=new Map()
let jointBytes=0
function cutJoints(img,plan,face){
 const found=jointSheets.get(img)
 if(found&&found.plan===plan&&found.face===face)return found
 const size=img.width,s=size/150,canvas=document.createElement('canvas')
 canvas.width=size*2;canvas.height=plan.wheels?Math.ceil(size*4/3):size
 const g=canvas.getContext('2d')
 if(!g||typeof g.clip!=='function')return null
 g.scale(s,s)
 if(face<0){g.translate(150,0);g.scale(-1,1)}
 function drawSource(){
  g.save()
  if(face<0){g.translate(150,0);g.scale(-1,1)}
  g.drawImage(img,0,0,150,150);g.restore()
 }
 drawSource()
 const arm=plan.arm
 g.beginPath();g.moveTo(arm[0],arm[1])
 for(let k=2;k<arm.length;k+=2)g.lineTo(arm[k],arm[k+1])
 g.closePath()
 g.save();g.clip();g.clearRect(0,0,150,150)
 // Extend adjacent cloth or armour behind the moving sleeve. This small
 // underlay is clipped to the cut, never sampled from the atlas next door.
 g.save()
 const reach=plan.wheels?11:plan.type==='staff'?24:plan.type==='blade'?28:23
 const back=plan.type==='wing'||plan===recruitPlans[2]
 g.beginPath();g.rect(back?arm[0]-reach:arm[0]-15,arm[1]-17,reach+15,
  plan.wheels?31:Math.min(66,151-arm[1]));g.clip()
 g.translate(back?-14:14,9);drawSource();g.restore()
 if(plan.type==='staff'||plan.type==='pike'||plan.type==='blade'||plan.type==='hammer'){
  g.save()
  g.beginPath();g.ellipse(plan.split,plan.hip-14,plan.type==='staff'?27:19,25,0,0,7)
  g.clip();g.translate(9,0);drawSource();g.restore()
 }
 // Keep a rounded overlap at the joint when the hand swings away.
 g.beginPath();g.arc(arm[0],arm[1],plan.wheels?19:14,0,7);g.clip()
 drawSource();g.restore()
 if(plan.wheels){
  for(let i=0;i<8;i+=4){
   const w=plan.wheels
   g.save();g.translate(25+i*13-w[i],175-w[i+1])
   g.beginPath();g.ellipse(w[i],w[i+1],w[i+2],w[i+3],0,0,7)
   g.clip();drawSource();g.restore()
  }
 }
 g.translate(face*150,0);g.beginPath();g.moveTo(arm[0],arm[1])
 for(let k=2;k<arm.length;k+=2)g.lineTo(arm[k],arm[k+1])
 g.closePath();g.clip();drawSource()
 const entry={canvas,plan,face,bytes:size*canvas.height*8}
 if(found)jointBytes-=found.bytes
 jointSheets.set(img,entry);jointBytes+=entry.bytes
 while(jointSheets.size>96||jointBytes>12*1024*1024){
  const key=jointSheets.keys().next().value
  jointBytes-=jointSheets.get(key).bytes;jointSheets.delete(key)
 }
 return entry
}
function jointBoot(sheet,s,x,w,y,swing,lift){
 // Rigid upper/lower leg pieces with overlapping hip and knee pivots.
 // A planted leg draws its original pixels at the original scale.
 const len=150-y
 if(lift<.015||len<6){c.drawImage(sheet,x*s,(y-1)*s,w*s,(151-y)*s,x,y-1,w,151-y);return}
 const knee=len*.48,shift=Math.max(-.32,Math.min(.32,swing))
 c.save();c.translate(x+w*.5,y);c.rotate(-shift*.65)
 c.drawImage(sheet,x*s,(y-1)*s,w*s,(knee+3)*s,-w*.5,-1,w,knee+3)
 c.translate(0,knee);c.rotate(shift*.48+Math.min(.23,lift*.5))
 c.drawImage(sheet,x*s,(y+knee-2)*s,w*s,(len-knee+2)*s,-w*.5,-2,w,len-knee+2)
 c.restore()
}
function jointWheel(sheet,s,ax,ay,rx,ry,spin,index,face){
 c.save();c.translate(ax,ay);c.scale(rx,ry)
 c.rotate(spin)
 const cx=face<0?125-index*13:25+index*13
 c.drawImage(sheet,(cx-rx)*s,(175-ry)*s,rx*2*s,ry*2*s,-1,-1,2,2)
 c.restore()
}
// Visual weight transfer from the existing envelope, not a second clock or
// a gameplay change. Interleave only the lower texture at a shared hip seam;
// preparation and release oppose each other, then return to neutral.
function footedActor(u){return !u.engine&&(!!(typeof bossVisual==='function'&&bossVisual(u))||!!(typeof scorpionVisual==='function'&&scorpionVisual(u))||(u.guard?u.skin!==26:![0,2,6].includes(u.i)))}
function attackFootAccent(type,wind,hit){
 const gain={blade:.19,hammer:.21,pike:.155,shield:.13}[type]||0
 return gain*(Math.max(0,Math.min(1,hit))-.65*Math.max(0,Math.min(1,wind)))
}
// Four connected texture bands give the painted torso, neck and head a
// small counter-sway without redrawing faces or replacing equipment. A
// shoulder offset shared with the existing weapon layer keeps the joint
// connected. The hip is always the zero-offset seam above the planted boot.
function upperRig(hip,p,amount,face,vertical,wind,hit){
 const idle=(p.idle||0)*(1-p.blend),move=(p.stride||0)*amount
 const chest=face*((vertical?2.3:3.3)*move+idle*1.35+(hit-wind*.55)*3.1)
 const neck=chest*.72-face*(move+idle*.4)*1.45
 const head=neck-face*(Math.cos(p.beat)*amount*.8+idle*.48)
 return [[0,head],[48,neck],[Math.min(83,hip-7),chest],[hip,0]]
}
function upperOffset(rig,y){
 if(!rig)return 0
 for(let i=1;i<rig.length;i++)if(y<=rig[i][0]){
  const [a,x]=rig[i-1],[b,z]=rig[i];return x+(z-x)*Math.max(0,Math.min(1,(y-a)/(b-a)))
 }
 return 0
}
function jointUpper(sheet,s,hip,rig){
 if(!rig){c.drawImage(sheet,0,0,150*s,hip*s,0,0,150,hip);return}
 const seam=Math.min(48,hip-4),tilt=Math.max(-.075,Math.min(.075,rig[0][1]/65))
 c.drawImage(sheet,0,(seam-2)*s,150*s,(hip-seam+2)*s,0,seam-2,150,hip-seam+2)
 c.save();c.translate(75,seam);c.rotate(tilt);c.drawImage(sheet,0,0,150*s,(seam+1)*s,-75,-seam,150,seam+1);c.restore()
}
function axialStep(img,z,h,p,u,pace,run,attack=0,vertical=true,wind=0,hit=0){
 const size=img.width,s=size/150,amount=p.blend*pace
 const depth=p.stride*amount*(u.heading==='north'?-1:1)
 const direction=vertical?(u.heading==='north'?-1:1):(u.face<0?-1:1)
 c.save();c.translate(-z*.5,-h);c.scale(z/150,h/150)
 const upper=p.head?upperRig(115,p,amount,direction,vertical,wind,hit):null
 jointUpper(img,s,115,upper)
 const lift=(run?.42:.32)*amount*Math.cos(p.beat)
 const stance=attack*direction
 jointBoot(img,s,0,75,115,-depth*.13+stance,Math.max(0,Math.min(.42,lift+stance*.24))+Math.max(0,depth*.08))
 jointBoot(img,s,75,75,115,depth*.13-stance,Math.max(0,Math.min(.42,-lift-stance*.24))+Math.max(0,-depth*.08))
 c.restore()
}
function drawJoints(img,plan,u,z,h,p,pace,run,wind,hit){
 const face=u.face<0?-1:1,parts=cutJoints(img,plan,face)
 if(!parts)return false
 const sheet=parts.canvas,size=sheet.width/2,s=size/150,arm=plan.arm
 const speed=pace*p.blend,step=p.stride*speed,idle=p.idle*(1-p.blend)
 const rider=plan.type==='rider',wing=plan.type==='wing'
 const grounded=footedActor(u),stance=grounded&&!(u.range>22)?attackFootAccent(plan.type,wind,hit):0
 const upper=p.head&&grounded&&!plan.wheels?upperRig(plan.hip,p,speed,face,false,wind,hit):null
 c.save();c.translate(-z*.5,-h);c.scale(z/150,h/150)
 if(plan.wheels){
  c.drawImage(sheet,0,0,size,size,0,0,150,150)
  const w=plan.wheels
  for(let i=0;i<8;i+=4)jointWheel(sheet,s,face<0?150-w[i]:w[i],w[i+1],w[i+2],w[i+3],face*p.beat*2,i,face)
 }else if(speed>.001||Math.abs(stance)>.001||upper){
  const x=face<0?150-plan.split:plan.split,y=plan.hip
  const arc=step*(rider?.42:run?.48:.34)+face*stance,lift=Math.cos(p.beat)*speed*(run?.35:.25)+stance*.29
  jointUpper(sheet,s,y,upper)
  jointBoot(sheet,s,0,x,y,arc,Math.max(0,Math.min(.42,face*lift)))
  jointBoot(sheet,s,x,150-x,y,-arc,Math.max(0,Math.min(.42,-face*lift)))
 }else c.drawImage(sheet,0,0,size,size,0,0,150,150)
 const ax=face<0?150-arm[0]:arm[0],ay=arm[1]
 c.translate(ax,ay)
 c.rotate(face*jointAngle(plan.type,step,wind,hit,idle))
 if(wing)c.scale(1,1+step*.24+idle*.08)
 c.drawImage(sheet,size,0,size,size,-ax,-ay,150,150)
 c.restore()
 return true
}
// Hoof and tail boundaries measured on the 228px specialist miniatures.
// Entries: diagonal (0 = tail, 2 = head), pivot, then clockwise contour. The body
// retains a small cap at each pivot. No pose is baked into the unit or save.
function horseActor(u){
 return !!u.guard&&!u.engine&&!u.boss&&u.role===2&&
  ((u.nation===0&&u.skin===20)||(u.nation===3&&u.skin===29))
}
const horseCuts={
 20:[
  [[1,69,174,61,175,76,166,88,212,64,212,60,181],
   [-1,157,172,153,168,165,168,173,213,156,213,149,188],
   [-1,56,171,46,169,64,166,61,175,60,181,64,212,66,222,38,222],
   [1,146,172,137,169,153,168,149,188,156,213,156,221,127,222],
   [0,44,139,14,132,55,115,51,158,44,173,43,198,14,199],
   [2,176,88,169,73,205,56,212,127,178,121,178,106,168,94]],
  [[-1,91,182,83,175,96,180,90,213,78,207],
   [1,101,190,95,183,108,188,112,222,90,222],
   [-1,126,189,118,188,134,181,139,222,115,222]],
  [[1,94,177,85,168,110,171,110,224,80,224],
   [-1,133,179,124,174,144,168,147,223,121,223]]
 ],
 29:[
  [[1,94,181,89,185,107,185,109,198,121,218,94,219],
   [-1,146,180,136,181,153,181,153,218,130,218],
   [-1,80,183,66,185,87,180,84,223,57,223,65,201],
   [1,157,180,153,179,165,179,178,223,153,223],
   [0,65,166,36,180,60,169,73,162,66,184,59,198,42,208],
   [2,174,117,170,103,210,93,207,154,182,148,167,124]],
  [[-1,114,184,107,180,121,182,121,210,107,210],
   [1,120,190,115,185,126,188,131,222,115,222],
   [-1,143,189,137,187,151,181,152,222,133,222]],
  [[1,98,183,89,181,105,181,112,222,88,222],
   [-1,123,185,118,180,130,181,138,219,115,219]]
 ]
}
const horseLayers=new Map()
let horseBytes=0
function horseLift(phase){const s=Math.max(0,Math.sin(phase));return s*s}
function horseSheet(img,skin,axis){
 const hit=horseLayers.get(img)
 if(hit)return hit
 const s=img.width/228,mirror=axis===0
 function canvas(w,h){const a=document.createElement('canvas');a.width=w;a.height=h;return a}
 const body=canvas(img.width,img.height),bg=body.getContext('2d'),parts=[]
 bg.drawImage(img,0,0)
 let bytes=4*body.width*body.height
 for(const points of horseCuts[skin][Math.max(0,axis-1)]){
  const path=new Path2D()
  let l=228,r=0,t=228,b=0
  for(let j=3;j<points.length;j+=2){
   const x=mirror?228-points[j]:points[j],y=points[j+1]
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
   if(j===3)path.moveTo(x,y);else path.lineTo(x,y)
  }
  path.closePath()
  const x=mirror?228-points[1]:points[1],y=points[2]
  // Pixel-aligned offscreen crops, created once per source, never per frame.
  const left=Math.floor(l*s),top=Math.floor(t*s)
  const piece=canvas(Math.ceil(r*s)-left,Math.ceil(b*s)-top),g=piece.getContext('2d')
  g.setTransform(s,0,0,s,-left,-top);g.clip(path);g.drawImage(img,0,0,228,228)
  bg.save();bg.scale(s,s);bg.clip(path)
  bg.beginPath();bg.rect(0,0,228,228);bg.moveTo(x+6,y);bg.arc(x,y,6,0,Math.PI*2)
  bg.clip('evenodd');bg.clearRect(0,0,228,228);bg.restore()
  parts.push({piece,x,y,near:axis<2&&parts.length>=2,dx:left/s-x,dy:top/s-y,w:piece.width/s,h:piece.height/s,sign:points[0]})
  bytes+=4*piece.width*piece.height
 }
 // Below the side-view hocks every painted pixel belongs to a limb
 // or the tail. Remove residual antialiasing along shared cut edges.
 if(axis<2)bg.clearRect(0,Math.ceil((skin===20?188:200)*s),img.width,img.height)
 const sheet={body,parts,bytes}
 horseLayers.set(img,sheet);horseBytes+=bytes
 while(horseBytes>3*1024*1024||horseLayers.size>24){
  const first=horseLayers.keys().next().value
  horseBytes-=horseLayers.get(first).bytes;horseLayers.delete(first)
 }
 return sheet
}
// Crowds and low-detail mounts share three rigid pieces. The chest covers
// both sockets, and only the swinging leg leaves its contact line.
function budgetStep(img,x,y,z,step){
 const n=img.width
 for(let i=0;i<2;i++){
  const lift=Math.max(0,(i?1:-1)*step)**2
  c.drawImage(img,i*n/2,n*.76,n/2,n*.24,x+i*z/2,y+z*(.76-.084*lift),z/2,z*.24)
 }
 c.drawImage(img,0,0,n,n*.78,x,y,z,z*.78)
}
// Inner gear edges, hem and free-foot excursion in 96-unit sprite space.
// Long robes move at the hem. No invented boots or extra texture layers.
const marchCuts=[
 [25,70,77,9],[26,70,78,10],null,
 [26,69,78,6],[26,68,75,10],[24,71,79,8],
 [25,70,78,9],[28,69,78,8],null,
 [18,68,74,10],[26,73,77,10],null,
 [22,74,76,9],[21,75,78,8],[24,72,76,8],
 [24,70,76,10],[24,71,76,9],[25,71,77,8],
 [26,69,76,9],[28,67,79,6],[19,77,71,10],
 [24,71,78,9],[28,67,78,6],[25,71,76,8]
]
const forsakenFront=[28,81,74,10]
const marchDefault=[26,70,76,8]
function marchBiped(img,u,z,p,pace,run,rig,wind,thrust){
 const cut=u.guard&&u.skin===27&&u.heading==='south'?forsakenFront:(u.guard?marchCuts[u.skin-18]:null)||marchDefault
 const [l,r,hip,height]=cut,scale=img.width/96
 const dir=u.heading==='north'?-1:1,amount=p.blend*pace
 const lateral=clamp(u.dirX||0,-.72,.72)
 const swap=dir*Math.sin(p.beat),push=amount*swap
 const weight=amount*Math.sin(p.beat*2)**2
 const arm=rig?.type==='bow'?.55:rig?.type==='hammer'?.8:1
 const lean=arm*(thrust-wind*.55)
 c.translate(-z*.5,-z*(img.footAnchor??1));c.scale(z/96,z/96)
 function piece(a,b,w,h,x,y){c.drawImage(img,a*scale,b*scale,w*scale,h*scale,x,y,w,h)}
 for(let i=0;i<2;i++){
  const side=i?1:-1,inner=i?48:l,width=i?r-48:48-l
  const lift=Math.max(0,side*swap)**2*amount
  c.save()
  c.translate(inner+width*.5+lift*(side*1.7+dir*lateral*4),hip-height*lift)
  c.rotate(side*lift*(run?.19:.135))
  piece(inner,hip-4,width,100-hip,-width*.5,-4)
  c.restore()
 }
 // Counterweight at the shoulder, with overlap inside the armour.
 c.translate(push*1.35,weight*1.1)
 const left=rig?.type==='bow'?28:32,right=96-left
 piece(0,0,96,38,0,0)
 piece(left-3,36,right-left+6,hip-35,left-3,36)
 for(let side=-1;side<=1;side+=2){
  const a=side<0?0:right,shoulder=side<0?left:right
  c.save()
  c.translate(shoulder,37+side*(push*1.85*arm+lean*2))
  c.rotate((push*.075+side*lean*.09)*arm)
  piece(a,33,left,hip-33,a-shoulder,-4)
  const outer=side<0?0:r
  piece(outer,hip-1,side<0?l:96-r,97-hip,outer-shoulder,hip-38)
  c.restore()
 }
}
function drawHorse(u,img,x,y,z,pose,pace,wind,thrust,nativeArt){
 const axis=u.heading==='north'?2:u.heading==='south'?3:Number(u.face>0)
 const face=axis===0?-1:1,anchor=img.footAnchor??1
 const stride=pose.blend*pace,attack=thrust-wind*.55
 const active=nativeArt&&!pose.quiet&&pose.layers!==false&&quality.value!=='Low'&&!(u.frozen>time)
 c.save();c.translate(x-z*.5,y-z*anchor);c.scale(z/228,z/228)
 if(!active&&nativeArt&&!pose.quiet&&stride&&!(u.frozen>time))budgetStep(img,0,0,228,pose.stride*stride)
 else if(!active||(!stride&&!attack&&axis>=2))c.drawImage(img,0,0,228,228)
 else{
  const sheet=horseSheet(img,u.skin,axis)
  for(const part of sheet.parts){
   const phase=pose.beat+(part.sign<0?Math.PI:0)
   // Opposite diagonals exchange support. The free leg folds forward
   // through the swing, then sweeps back as the other pair lifts.
   const lift=horseLift(phase)*stride
   const angle=part.sign===2?
    .065*Math.sin(pose.beat*2-.5)*stride+.035*pose.idle+.19*attack:
    part.sign===0?
    .15*Math.sin(pose.beat-.7)*stride+.052*pose.idle-.14*attack:
    axis>=2?part.sign*.21*lift:
     ((part.near ? .22 : -.28)+.14*Math.cos(phase))*lift+.11*attack*((part.x>114)===(axis===1)?1:0)
   // Keep the edge under the saddle. A short rigid rise at the
   // socket compensates for the rearward rake of the skeletal legs.
   const rise=Math.abs(part.sign)===1?lift*(axis>=2?11:u.skin===29?6:4):0
   c.save();c.translate(part.x,part.y-rise);c.rotate(face*angle)
   c.drawImage(part.piece,part.dx,part.dy,part.w,part.h);c.restore()
  }
  c.drawImage(sheet.body,0,0,228,228)
 }
 c.restore()
 if(u.veterancy){c.fillStyle=u.veterancy===3?'#ffcd47':'#fae7ad';c.fillRect(x-1,y-z*anchor-1,2,.52)}
}
function drawFighter(u,img,x,y,z,role,walk,run,beat,thrust,wind,pace,rise,pose,nativeArt=typeof hasWildsArt==='function'&&hasWildsArt(u)){
 if(typeof bossVisual==='function'&&bossVisual(u)&&typeof paintNamedBossPose==='function'){paintNamedBossPose(c,u,img,x,y,z,pose,walk,pace,wind,thrust);return}
 if(typeof scorpionVisual==='function'&&scorpionVisual(u)&&typeof paintNamedBossPose==='function'){paintNamedBossPose(c,u,img,x,y,z,pose,walk,pace,wind,thrust,scorpionVisual(u));return}
 if(horseActor(u)&&typeof wildsNative==='function'&&wildsNative(u))return drawHorse(u,img,x,y,z,pose,pace,wind,thrust,nativeArt)
 if(typeof paintAuthoredTroopPose==='function'&&paintAuthoredTroopPose(c,u,x,y,z,pose,walk,pace,wind,thrust))return
 if(walk&&!pose.quiet&&!u.engine&&(u.heading==='north'||u.heading==='south')&&Number.isFinite(pose.beat)){
  if(u.guard&&u.skin===26&&nativeArt){budgetStep(img,x-z/2,y-z,z,pose.stride*pace);return}
  if(footedActor(u)){
   c.save();c.translate(x,y)
   marchBiped(img,u,z,pose,pace,run,jointPlan(u),wind,thrust)
   c.restore()
   if(u.veterancy){c.fillStyle=u.veterancy===3?'#ffcd47':'#fae7ad';c.fillRect(x-1,y-z*(img.footAnchor??1)-1,2,.52)}
   return
  }
 }
 const stride=pose.stride,swing=pose.swing,hit=u.hit>0,defend=hit||u.protect>time
 const detailed=!pose.quiet&&quality.value!=='Low'
 if(detailed)rankAccent(pose,u,role,pace,run,wind,thrust)
 else pose.lag=0
 const motion=u.engine||pose.quiet?0:pose.idle*.016*(1-pose.blend)+pace*(stride*.045+(run?.13:.052))*pose.blend
 const lean=pose.quiet?0:motion+(thrust-wind*.65)*[.25,-.14,.28,-.1,.19,-.22,.13,-.15][role]-clamp(u.hit/.15,0,1)*.16
 const breathe=u.engine||pose.quiet?0:(.009+.015*pose.blend)*swing
 const h=footedActor(u)?z:z*(1+breathe+(detailed?pose.stretch:0)-(defend&&!pose.quiet?.045:0)-wind*.05)
 // Transparent bottom padding is not a foot: align the cached original
 // boot contact plane exactly to the world-space unit anchor.
 c.save();c.translate(x,y+(footedActor(u)?h*(1-(img.footAnchor??1)):0))
 // Two offset support phases keep one boot planted under the hips.
 const vertical=u.heading==='north'||u.heading==='south'
 const namedBoss=typeof bossVisual==='function'&&bossVisual(u),rig=namedBoss?null:jointPlan(u),plan=detailed&&(!vertical||u.engine)&&pose.layers!==false?rig:null
 const footed=footedActor(u)
 const stance=!pose.quiet&&footed&&!(u.range>22)?attackFootAccent(rig?.type||'blade',wind,thrust):0
 // On Low or a crowded view this is only three existing-image draws during
 // the short active attack. No new frame allocations or texture readbacks.
 const axial=!namedBoss&&!plan&&footed&&!pose.quiet&&((vertical&&detailed&&pose.layers!==false&&(walk||pose.head))||Math.abs(stance)>.001)
 const legs=!plan&&!axial&&!nativeArt&&!u.engine&&footed
 if(walk&&legs&&detailed){
 const support=Math.cos(beat)
 c.lineCap='round'
 for(const sign of [-1,1]){
 const foot=sign*stride*pace*z*(run?.25:.19)
 const lift=bootLift(sign*support,run)*pace*z
 const knee=foot*.48+z*.065+lift*.62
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
 if(detailed&&!footed){
  // Shear from ground contact, so feet do not orbit the torso.
  const direction=vertical?0:u.face
  c.transform(1-pose.stretch*.32,0,-direction*pose.pitch,1+(vertical?pose.pitch*.32:0),0,0)
 }
 if(u.engine){
 c.translate(-(u.dirX??u.face)*thrust*.8,-(u.dirY||0)*thrust*.8)
 }else if(footed&&pose.head&&(plan||axial)){
  // The textured rig transfers weight above a fixed support foot.
 }else if(vertical){
 c.rotate(swing*pace*.047+(detailed?pose.lag*.55:0))
 c.translate(0,(u.heading==='north'?-1:1)*(thrust*.36-wind*.22))
 }else c.rotate(u.face*(lean+(detailed?pose.lag*.33:0)))
 const crop=walk&&legs&&detailed?pace*.105:0
 if(axial)axialStep(img,z,h,pose,u,pace,run,stance,vertical,wind,thrust)
 else if(!plan||!drawJoints(img,plan,u,z,h,pose,pace,run,wind,thrust)){
  c.drawImage(img,0,0,img.width,img.height*(1-crop),-z*.5,-h,z,h*(1-crop))
 }
 if(u.veterancy){c.fillStyle=u.veterancy===3?'#ffcd47':'#fae7ad';c.fillRect(-1,-h-1,2,.52)}
 if(!nativeArt&&!u.engine&&vertical&&role===1&&quality.value!=='Low'&&(wind||thrust)){
  c.save();c.translate(0,-h*.48);c.rotate(u.heading==='north'?-Math.PI/2:Math.PI/2)
  c.strokeStyle='#ffcb86';c.lineWidth=.48;c.beginPath();c.arc(1,0,2.4,-1.27,1.27);c.stroke()
  c.strokeStyle='#fff4dc';c.lineWidth=.22;c.beginPath();c.moveTo(1.7,-2.3);c.lineTo(1.7-wind*2.7,0);c.lineTo(1.7,2.3);c.stroke()
  c.restore()
 }
 if(!plan&&!axial&&!nativeArt&&!u.engine&&!vertical&&quality.value!=='Low'&&(thrust||wind||defend)){
 c.rotate(-u.face*pose.lag);c.scale(u.face*z/8,z/8);c.translate(1.7-swing*pace*.43+(role===2?thrust*1.6:0),-3.3-wind*.43)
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
 const blend=!pilotMotion()?1:1-Math.exp(-dt*.019)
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
 const n=architecture(a),now=typeof ambientClock==='function'?ambientClock():time,t=!pilotMotion()?0:now*4+a.x+(quality.value==='High'?.48*Math.sin(now*.65+a.x*.012):0)
 c.save();c.translate(a.x-w*.24,a.y-w*.52)
 c.fillStyle='#422512';c.fillRect(-.45,-13,.86,13)
 c.fillStyle='#ffdd83';c.fillRect(-.68,-13.6,1.36,1.36)
 for(let j=0;j<10;j++){
 const y=-12+.11*j*Math.sin(t-j*.55),h=5-(j>6?(n%2?j-6:0):0)
 c.fillStyle=j%4===0?tones[n]:shades[n];c.fillRect(j*.86,y,.98,h)
 if(quality.value==='High'){
  c.fillStyle=Math.sin(t-j*.55)>0?'#fff5c53d':'#24112c55'
  c.fillRect(j*.86,y,.98,h)
  c.fillStyle='#c18741';c.fillRect(j*.86,y+h-.4,.98,.4)
 }
 c.fillStyle='#ffda78';c.fillRect(j*.86,y,.98,.46)
 }
 c.translate(3.5,-9.6);c.scale(.34,.34);c.strokeStyle='#fff2ac';c.lineWidth=2;c.stroke(sigils[n]);c.restore()
}
function sunAndRiver(){
 if(quality.value==='Low')return
 c.save()
 c.fillStyle=['#7098a008','#ffbb400b','#b6541a0a','#99ceff12'][seasonIndex()];c.fillRect(0,0,640,332)
 const dusk=sceneLighting(typeof ambientClock==='function'?ambientClock():time,pilotMotion()).dusk
 c.fillStyle='rgba(38,33,68,'+dusk*.10+')';c.fillRect(0,0,640,332)
 if(terrainMotion()&&(pilot()||region.flow))currentArt()
 c.restore()
}
