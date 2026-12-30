const hamlets=new Image(),keeps=new Image()
hamlets.src='assets/models/buildings/villages-towers.webp';keeps.src='assets/models/buildings/castles.webp'
const architecture=a=>a.o===1?faction:a.o>1?(a.realm??enemy):a.culture??scene
function nameSettlements(){
 const stems=['Ash Bram Oak Wren Hart Elm','Frost Eir Snow Isen Rime Skadi','Azar Dune Qas Khar Saff Mir','Gloom Thorn Vex Murk Night Dus','Iron Stone Flint Grim Forge Kor','Tide Pearl Salt Wave Mist Reef','Coal Ash Pyre Cinder Ember Scorch','Star Sun Aster Sky Lune Dawn']
 const used=new Set()
 const pick=s=>{const a=s.split(' ');return a[Math.floor(Math.random()*a.length)]}
 for(const a of nodes){
 a.culture=architecture(a)
 const endings=a.tower?'spire star veil light watch':a.castle?'hold guard keep wall crown':'wick ford vale glen bay'
 do{a.place=pick(stems[a.culture])+pick(endings)}while(used.has(a.place))
 used.add(a.place)
 }
}
// Ground-level objective ring. The gap points toward the gate.
function objectiveRing(a,w){
 const taking=a.ruin,building=a.rebuilding||a.mending,blocked=taking&&a.contested
 const ratio=clamp(taking?a.occupation/2.5:a.rebuilding?a.repair:a.n/a.cap,0,1)
 const ink=blocked?'#ffbf43':taking?colors[a.claim]:building?'#86ffb6':'#ff7749'
 const first=Math.PI*.64,last=Math.PI*2.36
 c.save();c.translate(a.x,a.y+1);c.scale(1,.48);c.lineCap='round'
 function arc(stop,width,color){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(0,0,w*.61,first,stop);c.stroke()
 }
 arc(last,3.8,'#25160ee0')
 arc(last,2.4,'#9b7955')
 if(ratio>0)arc(first+(last-first)*ratio,2.4,ink)
 for(let j=0;j<=4;j++){
 const angle=first+(last-first)*j/4
 c.fillStyle='#ffedb9';c.beginPath();c.arc(w*.61*Math.cos(angle),w*.61*Math.sin(angle),.8,0,7);c.fill()
 }
 c.restore()
}
// An attacked standing site uses only two short smooth accents near its
// flanks, not the old full thick dotted circle. Remaining-wall fraction is
// retained on the warm portion; the exact bar/number and siege plaque are
// still drawn below. Construction/occupation keep their own progress ring.
function attackIndicator(a,w){
 const ratio=clamp(a.n/a.cap,0,1),r=w*.59,ry=r*.45
 c.save();c.translate(a.x,a.y+1);c.lineCap='round'
 for(const angle of [0,Math.PI]){
  const start=angle-.49,end=angle+.49
  c.strokeStyle='#302b28b0';c.lineWidth=1.65;c.beginPath();c.ellipse(0,0,r,ry,0,start,end);c.stroke()
  if(ratio>0){
   c.strokeStyle=['#d1ad78','#a7c1ca','#e0b77b','#bca1aa','#bea58a','#b3c9bb','#c8a187','#b4b5d6'][architecture(a)]+'d8';c.lineWidth=.82;c.beginPath()
   // The two arcs fill symmetrically toward their midpoints.
   const first=angle===0?end-.98*ratio:start,last=angle===0?end:start+.98*ratio
   c.ellipse(0,0,r,ry,0,first,last);c.stroke()
  }
 }
 c.restore()
}
// Dynasty keeps have separate authored artwork. Sample it in the same
// padded space so its silhouette receives the cached treatment too.
const lineageKeepFrames=new Map()
function lineageKeepFrame(house){
 if(lineageKeepFrames.has(house))return lineageKeepFrames.get(house)
 const frame=document.createElement('canvas');frame.width=frame.height=480
 const ink=frame.getContext('2d');castleArt(ink,28,28,424)
 settlementContour(ink,frame);lineageKeepFrames.set(house,frame)
 return frame
}
// Small cached masonry fragments keep a damaged settlement grounded without
// stamping rectangular battlements across the foreground. Three variants
// per nation, bounded to 24 miniature canvases and no per-frame baking.
const settlementRubbleFrames=new Map()
function settlementRubbleFrame(realm,variant){
 const key=realm*3+variant
 if(settlementRubbleFrames.has(key))return settlementRubbleFrames.get(key)
 const tile=document.createElement('canvas');tile.width=48;tile.height=38
 const g=tile.getContext('2d');g.translate(24,20)
 const palette=[['#594e3d','#9a8a6f','#c4b49a'],['#526473','#9aabb8','#d8edf1'],['#955d3b','#c08a50','#e0ba83'],['#51434f','#8d7387','#b9a0aa'],['#535450','#898d85','#bcc1b6'],['#536653','#8b9e84','#c2c8a3'],['#634544','#9e6252','#c88a72'],['#4e4e70','#8688a7','#bdc5db']][realm]
 g.fillStyle='#201c2165';g.beginPath();g.ellipse(1,8,20,7,0,0,Math.PI*2);g.fill()
 for(let j=0;j<3;j++){
  const x=(j-1)*11+2*Math.sin(variant*2+j),y=4+2*Math.cos(j+variant*2),r=5+(j+variant)%3*1.7
  g.fillStyle=palette[0];g.beginPath();g.moveTo(x-r,y);g.lineTo(x-r*.65,y-r*.8);g.lineTo(x+r*.26,y-r);g.lineTo(x+r,y-r*.25);g.lineTo(x+r*.65,y+r*.42);g.lineTo(x-r*.3,y+r*.52);g.closePath();g.fill()
  g.fillStyle=palette[1];g.beginPath();g.moveTo(x-r*.65,y-r*.8);g.lineTo(x+r*.26,y-r);g.lineTo(x+r,y-r*.25);g.lineTo(x+r*.1,y-r*.02);g.lineTo(x-r*.62,y-r*.08);g.closePath();g.fill()
  g.fillStyle=palette[2];g.beginPath();g.moveTo(x-r*.65,y-r*.8);g.lineTo(x+r*.26,y-r);g.lineTo(x+r*.63,y-r*.43);g.lineTo(x-r*.21,y-r*.37);g.closePath();g.fill()
  if(realm===1||realm===7){g.fillStyle='#e7f0f0b6';g.beginPath();g.moveTo(x-r*.55,y-r*.8);g.lineTo(x+r*.26,y-r);g.lineTo(x+r*.48,y-r*.62);g.lineTo(x-r*.2,y-r*.5);g.closePath();g.fill()}
 }
 settlementRubbleFrames.set(key,tile);return tile
}
function drawSettlement(a,i,light=sceneLighting(typeof ambientClock==='function'?ambientClock():time,quality.value!=='Low'&&pilotMotion())){
 const {x,y,o,castle,tower}=a,nation=architecture(a),motion=pilotMotion()
 const mobile=typeof touchPlots!=='undefined'&&touchPlots.matches
 const w=(mobile?(castle?57:tower?49:43):(castle?54:tower?43:36))*(1+.018*(a.tier-1)),h=w*(tower?1:.92)
 const surface=castle?keeps:hamlets
 if(!a.ruin&&surface.naturalWidth){
 const frame=settlementFrame(surface,nation,a,i)
 const strength=Math.min(1,a.n/a.cap)
 // Retain a grounding shadow as the building loses strength.
 c.save();if(quality.value==='Low')c.globalAlpha=.72
 contactShadow(c,x,y+h*.06,w*(tower?.47:.64),h*(tower?.14:.18))
 c.restore()
 if(quality.value!=='Low')groundedContact(c,frame,x,y+h*.055,w*(tower?.43:.56),h*.13,.80)
 c.save();c.globalAlpha=((nation===1?.65:.4)-.08*light.dusk)*strength
 const sw=w*1.5566*(quality.value==='Low'?1:1+.45*(light.spread-1))
 c.drawImage(frame.shadow,x-w*.566+w*light.dx*.13-(sw-w*1.5566)*.5,y-h*.33+h*(light.dy-.075)*.4,sw,h*.566)
 c.restore()
 }
 const k=colors[o],active=i===sel||sel==null&&inspectedSite===a
 c.save()
 c.translate(x,y)
 if(active){
 c.scale(1,.54)
 const clock=motion?performance.now():0,age=motion?clamp((clock-(a.selectedAt??-2000))/260,0,1):1
 const r=w*(.66-.18*(1-age)**3)+(motion?Math.sin(clock*.003)*.7:0)
 c.beginPath();c.arc(0,0,r,0,7);c.fillStyle=k+'30';c.fill()
 c.lineWidth=3.4;c.strokeStyle='#171d25be';c.stroke()
 c.strokeStyle=k;c.lineWidth=2.2;c.stroke()
 c.rotate(clock*.00042)
 for(let j=0;j<4;j++){
 c.rotate(Math.PI/2);c.beginPath();c.arc(0,0,r+2.6,-.52,.52)
 c.strokeStyle='#ffe799';c.lineWidth=1.2;c.stroke()
 c.fillStyle='#ffedb4';c.beginPath();c.moveTo(r,0);c.lineTo(r+3,-2.8);c.lineTo(r+6,0);c.lineTo(r+3,2.8);c.fill()
 }
 }
 c.restore()
 const siege=a.pressure>0||time-a.hitAt<1.2
 if(a.ruin||a.rebuilding||a.mending)objectiveRing(a,w)
 else if(siege)attackIndicator(a,w)
 if(a.ruin||a.rebuilding)siteDebris(a,w,h)
 const damage=a.ruin||a.rebuilding?0:1-a.n/a.cap
 c.save()
 const falling=a.ruin&&motion?clamp(1-(time-a.breachedAt)/.55,0,1):0
 if(falling>0){
  c.translate(x,y);c.rotate(.17*(1-falling));c.translate(-x,-y)
  c.beginPath();c.rect(x-w,y-h*.28*falling,w*2,h*.33*falling);c.clip()
  c.globalAlpha=falling
 }else if(damage>.08||a.rebuilding){
 const top=y-h*(a.rebuilding?.13+.9*a.repair:.96-.75*damage)
 c.beginPath();c.moveTo(x-w,y+w)
 for(let j=-12;j<=12;j++)c.lineTo(x+j*w/12,top+(a.rebuilding?Math.sin(j*13+i)*1.8:Math.sin(j*23+i)*3))
 c.lineTo(x+w,y+w);c.clip()
 if(motion&&time-a.hitAt<.2)c.translate(Math.sin(time*82)*.65,0)
 }
 const sheet=castle?keeps:hamlets
 if(a.ruin&&!falling){ /* Debris is already visible. */ }
 else if(castle&&o===1&&blood()&&a.tier<3){
  const house=blood(),ready=house===5?newArt.naturalWidth:folk.naturalWidth
  if(ready){const pad=28/424;c.drawImage(lineageKeepFrame(house),x-w*(.5+pad),y-w*(.79+pad),w*(1+2*pad),w*(1+2*pad))}
  else castleArt(c,x-w/2,y-w*.79,w)
 }
 else if(sheet.naturalWidth){
 const pad=28/424
 const model=settlementFrame(sheet,nation,a,i)
 c.drawImage(model,x-w*(.5+pad),y-h*(1+pad)+w*.155,w*(1+2*pad),h*(1+2*pad))
 }else if(tower)drawTower(a)
 c.restore()
 const lip=aprons.get(a)
 if(lip)c.drawImage(lip,x-45,y-28,90,50)
 pennant(a,w);settlementLights(a,w)
 if(a.rebuilding||a.mending)scaffolding(a,w,h)
 if(damage>.12){
 c.save();c.translate(x,y)
 for(let j=0;j<damage*16;j++){
 const sign=j%2?-1:1,dx=sign*w*(.24+.24*Math.abs(Math.cos(j*47))),dy=w*(.035+.13*Math.sin(j*3)**2)
 const scale=3.3+1.2*Math.sin(j*7.3)**2
 c.drawImage(settlementRubbleFrame(nation,j%3),dx-scale*.5,dy-scale*.45,scale,scale*38/48)
 }
 if(time-a.hitAt<1.6){
 for(let j=0;j<3;j++){
 const dx=(j-1)*w*.19,dy=-h*(.41-.33*damage)+Math.sin(i+j)*3
 c.save()
 if(quality.value!=='Low'){
  c.globalAlpha=.76;c.globalCompositeOperation='screen';bloomSpot(c,dx,dy,10,9,'#ff963f')
 }else{c.globalAlpha=.38;c.fillStyle='#ff9f3f';c.beginPath();c.ellipse(dx,dy,4.2,3.8,0,0,Math.PI*2);c.fill()}
 c.restore()
 for(let m=0;motion&&m<(quality.value==='High'?4:quality.value==='Medium'?2:0);m++){
 const v=(time*1.5+m*.25+j*.37)%1
 c.fillStyle=m%2?'#ff842c':'#fff496'
 c.beginPath();c.ellipse(dx+Math.sin(j*10+m+time*8)*2,dy-v*9,1.3-v,2.4-v,-.3,0,7);c.fill()
 }
 }
 }
 const smokeBudget=quality.value==='High'?(mobile?10:18):quality.value==='Medium'?7:0
 for(let j=0;motion&&!a.mending&&j<damage*smokeBudget;j++){
 const t=(time*.68+j*.619)%1,dx=Math.sin(j%4*11+i)*w*.28+t*t*7,dy=-h*(.46-.31*damage)-t*23
 c.globalAlpha=.92*(1-t)
 c.fillStyle=t>.32?'#302e35':j%2?'#ff8224':'#ffce53'
 c.beginPath();c.ellipse(dx,dy,1.4+t*4,3+t*4,-.23,0,7);c.fill()
 }
 c.restore()
 }
 const label=a.ruin&&a.contested?'Contested':a.ruin?'⚑ '+Math.floor(a.occupation*40)+'%':a.rebuilding?'⚒ '+Math.floor(a.repair*100)+'%':a.place+(a.tier>1?' · '+tierMark[a.tier]:'')
 const size=clamp(7.7/view.z**.45,5,7.7)
 c.save();c.font='bold '+size+'px Georgia';c.textAlign='center'
 const width=c.measureText(label).width+8,ty=y+16
 const plaque=c.createLinearGradient(0,ty-size,0,ty+3)
 plaque.addColorStop(0,active?'#fff0b7':siege?'#ad4925':'#966639')
 plaque.addColorStop(.24,active?'#ffda82':siege?'#7c301c':'#704326')
 plaque.addColorStop(1,active?'#dca95e':'#402311')
 c.fillStyle=plaque;c.strokeStyle='#321d0c';c.lineWidth=.85
 c.beginPath()
 for(const sign of [-1,1]){
  const edge=x+sign*width/2
  c.lineTo(edge,ty+(sign<0?2:-size))
  c.lineTo(edge-sign*2,ty-size/2+1)
  c.lineTo(edge,ty+(sign<0?-size:2))
 }
 c.closePath();c.fill();c.stroke()
 c.strokeStyle=active?'#fff3c2':'#e5b572';c.lineWidth=.42
 c.beginPath();c.moveTo(x-width/2+1,ty-size+.57);c.lineTo(x+width/2-1,ty-size+.57);c.stroke()
 c.fillStyle=active?'#321b09':'#fff1c8';c.fillText(label,x,ty)
 if(!a.ruin)bar(x,ty+3,a.n/a.cap,damage>.6?'#ff764d':k)
 if(!a.ruin&&(active||a.pressure>0||a.rebuilding||a.mending)){
 c.font='bold 6px Georgia';c.lineWidth=1.6;c.strokeStyle='#14191d';c.fillStyle='#fff3cf'
 const hp=Math.ceil(a.n)+' / '+a.cap
 c.strokeText(hp,x,ty+12);c.fillText(hp,x,ty+12)
 }
 c.restore()
}
function dragSquads(a,p){
 const inside=(x,y)=>x>=Math.min(a.x,p.x)&&x<=Math.max(a.x,p.x)&&y>=Math.min(a.y,p.y)&&y<=Math.max(a.y,p.y)
 const keys=new Set()
 for(const b of badges)if(b.unit.o===1&&inside(b.x,b.y))keys.add(b.unit.squad)
 for(const u of team)if(u.o===1&&!sheltered(u)&&inside(u.x,u.y-3))keys.add(u.squad)
 const list=team.filter(u=>u.o===1&&u.hp>0&&keys.has(u.squad))
 if(list.length&&sheltered(list[0]))sel=list[0].inside
 selectUnits(list)
}
function updateInspector(a){
 siteTitle.textContent=a?a.place:'Field orders'
 siteInfo.textContent=a?siteName(a)+' · Lv '+a.tier+' · '+Math.ceil(a.n)+' / '+a.cap+' walls':'Select a friendly site'
 const list=a?defenders(a):[],groups=new Map()
 for(const u of list)groups.set(u.squad,u)
 const key=[session,faction,sel,...Array.from(groups.values(),u=>u.squad+'-'+u.i+'-'+u.skin+'-'+(u.trainingTier||1))].join('/')
 if(key!==stationed.dataset.key){
 stationed.dataset.key=key;stationed.replaceChildren()
 for(const [id,u] of groups){
 const b=document.createElement('button'),pic=document.createElement('canvas')
 pic.width=pic.height=64;portrait(pic.getContext('2d'),u.skin||u.i,0,0,64,typeof wildsUnitArt==='function'&&wildsUnitArt(u)>=0)
 b.append(pic);b.title=troopTitle(u)+' · Tier '+tierMark[u.trainingTier||1];b.dataset.grade=tierMark[u.trainingTier||1];b.setAttribute('aria-label',b.title)
 b.onclick=()=>house(a,id);stationed.append(b)
 }
 }
 let j=0
 for(const u of groups.values())stationed.children[j++].classList.toggle('on',picked.has(u.id))
 clearUnit.hidden=!selected
 if(!selected)statsLine.textContent=a&&mode==='Build'?a.plots.map(i=>buildings[i]||'Empty').join(' · '):''
 if(mode!=='Build'&&squadCount()>=squadLimit())statsLine.textContent='Squad limit reached · Build a House'
 shop.hidden=!a
}
const woodland=new Image()
woodland.onload=()=>ground=null
woodland.src='assets/models/scenery/woodland.webp'
const flora=[[0,1,2,3],[4,5,6,7],[8,9],[13,13,14],[14],[10,11],[15,14],[1,3]]
// Two original Tideborn atlas trees have a literal turquoise shore baked
// into their roots. Remove only that lower-right water/foam, preserving all
// canopy, logs, rocks and roots. The original source asset is untouched.
const coastalTreeCuts={10:true,11:true}
function coastalTreeAlpha(species,x,y,r,g,b,a){
 if(!coastalTreeCuts[species]||x<.33||y<.65||!a)return a
 const t=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=t(v);return v*v*(3-2*v)}
 const edge=smooth((x-.43)/.16)*smooth((y-.65)/.13),water=smooth((Math.min(g-r,b-r)-7)/30),foam=smooth((Math.min(r,g,b)-125)/50)*smooth((x-.58)/.19)*smooth((y-.73)/.12)
 return Math.round(a*(1-Math.max(water,foam)*edge))
}
function trimCoastalTree(g,w,h,species){
 try{const img=g.getImageData(0,0,w,h),d=img.data;for(let y=Math.floor(h*.65);y<h;y++)for(let x=Math.floor(w*.33);x<w;x++){const k=(y*w+x)*4;d[k+3]=coastalTreeAlpha(species,x/w,y/h,d[k],d[k+1],d[k+2],d[k+3])}g.putImageData(img,0,0)}catch(e){if(e.name!=='SecurityError')throw e}
}
// The exact atlas species determine the base of their crown. Only the
// branches above that line flex, not any of the trunk, rocks or root mat.
// Palms, thin exposed snowy trunks and deadwood have extra pinned corridors.
const treeCanopyLimits=[.53,.61,.53,.49,.59,.63,.57,.53,.36,.38,.53,.48,.56,.52,.52,.53]
const treeTrunkPins={0:[[.56,.36,.065]],2:[[.52,.34,.06]],3:[[.56,.32,.06]],6:[[.49,.20,.035]],7:[[.65,.26,.045]],8:[[.32,.21,.062],[.56,.27,.055],[.76,.39,.045]],9:[[.41,.20,.065],[.61,.28,.05]],10:[[.39,.33,.06],[.72,.35,.05]],11:[[.48,.29,.07]],13:[[.56,.34,.07],[.28,.39,.05]],14:[[.46,.22,.07],[.68,.29,.05]],15:[[.48,.36,.06],[.72,.32,.06]]}
function treeCanopyWeight(species,x,y){
 const edge=treeCanopyLimits[species]??.52
 if(y>=edge)return 0
 const t=Math.max(0,Math.min(1,(edge-y)/(.55*edge))),smooth=t*t*(3-2*t)
 // The tips and outer branches bend at different amplitudes across the
 // canopy; a broad crown is not a rigid parallelogram or a moving trunk.
 let local=.76+.20*Math.sin(x*8.6+species*.77)+.04*Math.cos(y*13+x*5)
 for(const [center,from,radius] of treeTrunkPins[species]||[]){
  if(y<=from||Math.abs(x-center)>=radius*2)continue
  const across=Math.max(0,Math.min(1,(Math.abs(x-center)-radius)/radius)),down=Math.max(0,Math.min(1,(y-from)/.075))
  local*=1-down*down*(3-2*down)*(1-across*across*(3-2*across))
 }
 return smooth*local
}
// Preserve alpha and the original authored palette; accent *local* material
// edges rather than filtering the whole tree. Bark has longitudinal ridges,
// foliage small directional highlights, and stones/soil are unchanged.
function treeMaterialPixels(d,w,h,species){
 const original=new Uint8ClampedArray(d),cut=treeCanopyLimits[species]??.52
 const lum=k=>(original[k]*3+original[k+1]*5+original[k+2]*2)*.1
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
  const k=(y*w+x)*4,r=original[k],g=original[k+1],b=original[k+2],yn=y/h
  if(original[k+3]<180||original[k-4+3]<180||original[k+4+3]<180)continue
  const leaf=yn<cut+.14&&(g>r+6&&g>b+6||r>g+8&&b>g+4||r>g+19&&g>b+9)
  const bark=!leaf&&yn<.83&&r>g*.91&&g>b*1.04&&r-b<90&&Math.max(r,g,b)<175
  if(!leaf&&!bark)continue
  const edge=(lum(k-4)-lum(k+4))*(bark?.13:.10)+(lum(k-w*4)-lum(k+w*4))*(bark?.035:.09)
  const fine=lum(k)-(lum(k-4)+lum(k+4)+lum(k-w*4)+lum(k+w*4))*.25
  const lift=Math.max(-7,Math.min(7,edge+fine*(bark?.23:.14)))
  d[k]=r+lift;d[k+1]=g+lift*(leaf?.92:.82);d[k+2]=b+lift*.70
 }
}
function finishTreeMaterial(g,w,h,species){
 if(coastalTreeCuts[species])trimCoastalTree(g,w,h,species)
 try{const im=g.getImageData(0,0,w,h);treeMaterialPixels(im.data,w,h,species);g.putImageData(im,0,0)}catch(e){if(e.name!=='SecurityError'&&e.name!=='InvalidStateError')throw e}
}
// Cold-cache deformation of native RGBA. Alpha-weighted interpolation avoids
// pale fringe; pinned rows and trunk corridors are copied exactly. No pixels
// are examined during warm scene frames, and the original frame stays intact.
function treeWindPixels(data,w,h,pad,species,phase,weights=null){
 const stride=w+pad*2,out=new Uint8ClampedArray(stride*h*4),amount=phase*w*.007
 const limit=Math.ceil((treeCanopyLimits[species]??.52)*h)
 for(let y=0;y<h;y++){
  const row=y*w*4,to=(y*stride+pad)*4
  if(y>=limit||phase===0){out.set(data.subarray(row,row+w*4),to);continue}
  for(let px=0;px<stride;px++){
   const x=px-pad,n=Math.max(0,Math.min(w-1,x)),f=weights?weights[y*w+n]/255:treeCanopyWeight(species,n/w,y/h),src=x-amount*f
   const left=Math.floor(src),t=src-left,a=left>=0&&left<w?row+left*4:-1,b=left+1>=0&&left+1<w?row+(left+1)*4:-1,ix=(y*stride+px)*4
   if(t===0&&a>=0){out[ix]=data[a];out[ix+1]=data[a+1];out[ix+2]=data[a+2];out[ix+3]=data[a+3];continue}
   const aa=a<0?0:data[a+3]*(1-t),bb=b<0?0:data[b+3]*t,total=aa+bb
   if(total<=0)continue
   for(let c=0;c<3;c++)out[ix+c]=((a<0?0:aa*data[a+c])+(b<0?0:bb*data[b+c]))/total
   out[ix+3]=total
  }
 }
 return out
}
const treeWindSources=new WeakMap(),treeWindFrames=new Map(),treeWindBudget=12*1024*1024
let treeWindBytes=0,treeWindId=0
function treeWindSource(source,species){
 let info=treeWindSources.get(source)
 if(info)return info
 const w=source.width,h=source.height
 info={id:++treeWindId,pixels:null,weights:null}
 try{
  info.pixels=source.getContext('2d').getImageData(0,0,w,h).data
  info.weights=new Uint8Array(w*h)
  for(let y=0;y<Math.ceil((treeCanopyLimits[species]??.52)*h);y++)for(let x=0;x<w;x++)info.weights[y*w+x]=Math.round(255*treeCanopyWeight(species,x/w,y/h))
 }catch(e){if(e.name!=='SecurityError'&&e.name!=='InvalidStateError')throw e}
 treeWindSources.set(source,info);return info
}
// file:// may deny pixel readback. A few continuous canvas-strip shears are
// baked at cold cache time, with the exposed trunk and root rows still fixed.
function treeWindFallback(g,source,species,phase,pad){
 const w=source.width,h=source.height
 // Without pixel access, restrict the deformation above the first exposed
 // trunk corridor: never guess across a visible bark segment.
 const edge=Math.min(treeCanopyLimits[species]??.52,...(treeTrunkPins[species]||[]).map(pin=>pin[1]+.025))
 const limit=Math.ceil(edge*h),shift=y=>{const t=Math.max(0,Math.min(1,(limit-y)/Math.max(1,limit*.55)));return phase*w*.007*t*t*(3-2*t)}
 for(let i=0;i<8;i++){
  const y=Math.round(limit*i/8),end=Math.round(limit*(i+1)/8),a=shift(y),b=shift(end),slope=(b-a)/Math.max(1,end-y)
  g.setTransform(1,0,slope,1,pad+a-y*slope,0);g.drawImage(source,0,y,w,end-y,0,y,w,end-y)
 }
 g.setTransform(1,0,0,1,0,0);g.drawImage(source,0,limit,w,h-limit,pad,limit,w,h-limit)
}
function treeWindFrame(source,species,phase){
 if(!phase)return source
 const info=treeWindSource(source,species),key=info.id+':'+phase
 if(treeWindFrames.has(key)){const hit=treeWindFrames.get(key);treeWindFrames.delete(key);treeWindFrames.set(key,hit);return hit}
 const frame=document.createElement('canvas'),w=source.width,h=source.height,pad=Math.ceil(w*.047)
 frame.width=w+pad*2;frame.height=h;frame.treePad=pad
 const g=frame.getContext('2d')
 if(info.pixels&&typeof g.createImageData==='function'){
  const out=g.createImageData(frame.width,h);out.data.set(treeWindPixels(info.pixels,w,h,pad,species,phase,info.weights));g.putImageData(out,0,0)
 }else treeWindFallback(g,source,species,phase,pad)
 const bytes=frame.width*h*4;treeWindFrames.set(key,frame);treeWindBytes+=bytes
 while(treeWindBytes>treeWindBudget&&treeWindFrames.size>1){const oldest=treeWindFrames.keys().next().value,im=treeWindFrames.get(oldest);treeWindFrames.delete(oldest);treeWindBytes-=im.width*im.height*4}
 return frame
}
function treeWindPhase(x,y,moving){return Math.max(-6,Math.min(6,Math.round(treeSway(x,y,moving)/.0064)))}
function paintTreeWind(g,tree,species,left,top,w,phase){
 const frame=treeWindFrame(tree,species,phase),pad=(frame.treePad||0)*w/tree.width
 g.drawImage(frame,left-pad,top,w+pad*2,w)
}
function treeFrame(p){
 const {x,y}=p,biome=p.biome??subduedBiomeAt(x,y+p.w*.33),species=flora[biome]
 const i=species[Math.floor(x*19+y*23+10000)%species.length],unit=woodland.width/4
 if(!unit)return null
 const light=[1,7].includes(biome)?'#deefff1c':'#ffeab21f'
 const groundColour=geology[biome][biome===0||biome===5?3:0]
 return sceneryFrame(woodland,i+':'+biome,(i%4)*unit+5,Math.floor(i/4)*unit+3,unit-10,unit-10,light,'#14231e28',groundColour,.80,(g,w,h)=>finishTreeMaterial(g,w,h,i))
}
function treeArt(g,p,animated=false,wind=0){
 const {x,y,w}=p,biome=p.biome??subduedBiomeAt(x,y+w*.33)
 const left=animated?-w/2:x-w/2,top=animated?-w*.98:y-w*.62
 const tree=treeFrame(p)
 if(biome===7){g.save();g.filter='hue-rotate(135deg) saturate(.8) brightness(1.37)'}
 if(tree){const row=flora[biome],species=row[Math.floor(x*19+y*23+10000)%row.length];paintTreeWind(g,tree,species,left,top,w,wind)}
 if(biome===7)g.restore()
}
const stoneBridge=new Image()
stoneBridge.onload=()=>{ground=null;bridgeDeckVariants.clear()}
stoneBridge.src='assets/models/buildings/bridge.webp'
// Bake the transparent stone-to-road transition once, in sprite space.
const bridgeDeckVariants=new Map(),bridgeDeckLimit=8
// The bridge remains at its original position/orientation. Blend only
// dry shoulder flecks beside existing abutments, never paint over the road,
// water or a building parcel. Shared 128x64 biome stamps, no new texture cache.
const bridgeContactCache=new WeakMap()
function bridgeBiomePair(x,y){const offset=Math.max(22,lakeWidth(x)+11);return [subduedBiomeAt(x,Math.max(1,y-offset)),subduedBiomeAt(x,Math.min(330,y+offset))]}
// Weathered local stone and moss/frost on original masonry. Original bridge
// silhouette/position, road and warm lanterns remain intact.
const bridgeMaterials=[
 {shift:[-4,2,-6],edge:[87,111,51],amount:.48},
 {shift:[-24,4,29],edge:[224,242,249],amount:.88},
 {shift:[8,1,-7],edge:[212,175,105],amount:.31},
 {shift:[-18,-20,4],edge:[112,91,113],amount:.41},
 {shift:[-25,-32,-29],edge:[78,70,62],amount:.46},
 {shift:[-8,5,4],edge:[69,115,91],amount:.49},
 {shift:[12,-10,-15],edge:[144,89,61],amount:.42},
 {shift:[-20,-10,24],edge:[174,191,232],amount:.54}
]
function bridgeMasonryPixel(r,g,b,x,y,a,z){
 if(r>165&&r-g>30&&g-b>35)return [r,g,b] // amber light
 const t=Math.max(0,Math.min(1,(y-.32)/.36)),f=t*t*(3-2*t),p=bridgeMaterials[a],q=bridgeMaterials[z],m=(i,key)=>p[key][i]*(1-f)+q[key][i]*f
 const edge=Math.max(0,Math.min(1,(Math.abs(x-.5)-.12)/.28)),grain=.65+.35*Math.sin(x*109+y*113)**2,amount=(p.amount*(1-f)+q.amount*f)*(.16+.48*edge)*grain
 // Broken mineral deposits collect on parapets, away from the wheel path.
 const lip=Math.max(0,1-Math.abs(Math.abs(x-.5)-.163)*25)
 const speckle=.5+.24*Math.sin(x*174+y*57)+.16*Math.cos(y*253-x*107)+.1*Math.sin(y*531+x*621)
 const patina=Math.min(.83,amount+lip*speckle*(p.amount*(1-f)+q.amount*f))
 return [r,g,b].map((v,i)=>Math.max(0,Math.min(255,Math.round((v+m(i,'shift'))*(1-patina)+m(i,'edge')*patina))))
}
function biomeBridgeDeck(a,z){
 const size=quality.value==='High'?768:quality.value==='Medium'?512:384,key=[a,z,size].join(':');if(bridgeDeckVariants.has(key))return bridgeDeckVariants.get(key)
 const deck=document.createElement('canvas');deck.width=Math.min(size,stoneBridge.naturalWidth);deck.height=Math.round(deck.width*stoneBridge.naturalHeight/stoneBridge.naturalWidth);const ink=deck.getContext('2d');ink.drawImage(stoneBridge,0,0,deck.width,deck.height)
 try{const im=ink.getImageData(0,0,deck.width,deck.height),d=im.data;for(let y=0;y<deck.height;y++)for(let x=0;x<deck.width;x++){const k=(y*deck.width+x)*4;if(!d[k+3])continue;const rgb=bridgeMasonryPixel(d[k],d[k+1],d[k+2],x/deck.width,y/deck.height,a,z);d[k]=rgb[0];d[k+1]=rgb[1];d[k+2]=rgb[2]}ink.putImageData(im,0,0)}catch(e){if(e.name!=='SecurityError')throw e}
 ink.globalCompositeOperation='destination-in';const fade=ink.createLinearGradient(0,0,0,deck.height);for(const [t,col] of [[0,'transparent'],[.115,'black'],[.885,'black'],[1,'transparent']])fade.addColorStop(t,col);ink.fillStyle=fade;ink.fillRect(0,0,deck.width,deck.height);ink.globalCompositeOperation='source-over'
 if(bridgeDeckVariants.size>=bridgeDeckLimit)bridgeDeckVariants.delete(bridgeDeckVariants.keys().next().value);bridgeDeckVariants.set(key,deck);return deck
}
function bridgeBankContact(g,x,y,cacheKey=null){
 const version=typeof landKey==='string'?landKey:''
 let entries=cacheKey?bridgeContactCache.get(cacheKey):null
 if(entries?.version!==version){
  const stamps=[]
  for(const side of [-1,1])for(const end of [-1,1]){
   const u=x+side*12,v=y+end*19,realm=subduedBiomeAt(u,v)
   if(u<6||u>634||v<5||v>327||lots.some(q=>dist(q,{x:u,y:v})<25))continue
   if(![-4,0,4].every(dx=>[-2,0,2].every(dy=>{
    const a=u+dx,b=v+dy
    return subduedBiomeAt(a,b)===realm&&!onRoadAt(a,b)&&Math.abs(b-waterY(a))>9+lakeWidth(a)&&
     (typeof tributaryNear!=='function'||!tributaryNear({x:a,y:b},2))&&
     (typeof guardianClearance!=='function'||!guardianClearance({x:a,y:b},2))
   })))continue
   const tile=sceneryContactFrame(realm,Math.floor(sceneryNoise(u,v,3)*4))
   stamps.push([tile,u-4,v-2,8,4])
  }
  entries={version,stamps}
  if(cacheKey)bridgeContactCache.set(cacheKey,entries)
 }
 for(const stamp of entries.stamps)g.drawImage(...stamp)
}
function bridge(g,x,y,angle,bank=true,biomes=null){
 if(stoneBridge.naturalWidth){
 if(bank)bridgeBankContact(g,x,y)
 g.save();g.translate(x,y)
 const bridgeDeck=biomeBridgeDeck(...(biomes||bridgeBiomePair(x,y)))
 softSpot(g,3,2,21,7,'#102632e6')
 for(const side of [-1,1]){
  softSpot(g,side*10,1,6,9,'#0c1820ca')
  softSpot(g,0,side*16,13,6,'#50331a85')
 }
 const opacity=g.globalAlpha
 for(const side of [-1,1]){
  g.globalAlpha=opacity*.48
  contactShadow(g,side*12+1.7,1.5,5.6,15.5)
  g.globalAlpha=opacity*.59
  for(const end of [-1,1])contactShadow(g,side*10+1,end*17,6,3.4)
 }
 g.globalAlpha=opacity
 g.imageSmoothingQuality='high'
 g.drawImage(bridgeDeck,-31,-21,62,42)
 // Stone parapets cast short shadows across the paving. Leave the masonry visible.
 for(const side of [-1,1]){
  const shade=g.createLinearGradient(8*side,0,3*side,0)
  shade.addColorStop(0,'#2d180c85');shade.addColorStop(1,'#2d180c00')
  g.fillStyle=shade;g.fillRect(3*side,-16,5*side,32)
  for(const end of [-1,1]){
   const glow=g.createRadialGradient(side*10,end*14,0,side*10,end*14,4)
   glow.addColorStop(0,'#ffe39288');glow.addColorStop(1,'#ffb02800')
   g.fillStyle=glow;g.fillRect(side*10-4,end*14-4,8,8)
  }
 }
 g.restore();return
 }
 g.save();g.translate(x,y);g.rotate(angle)
 const palette=geology[subduedBiomeAt(x,y)]
 for(const s of [-1,1]){
 softSpot(g,14*s,0,9,17,'#37261aaa')
 for(const d of [-1,1]){
 for(let j=0;j<7;j++){
 const dx=s*(11+rand()*5),dy=d*(11+rand()*3)
 if(j%2)rushes(g,dx,dy,2.4,palette)
 else rock(g,dx,dy,.7+rand()*1.75,palette)
 }
 }
 }
 for(const edge of [-1,1])for(let j=0;j<9;j++){
 const x=edge*14-2+Math.sin(j)*.8,y=-12+j*2.7
 g.fillStyle='#46362d';g.fillRect(x,y,5,3)
 g.fillStyle=j%2?'#ab9578':'#92816a';g.fillRect(x,y-.8,4.8,2.6)
 g.fillStyle='#e3cda5';g.fillRect(x,y-.9,4.7,.45)
 }
 g.shadowColor='#22150dc9';g.shadowBlur=8;g.shadowOffsetY=5
 g.fillStyle='#372521';g.fillRect(-14,-12,28,24);g.shadowBlur=g.shadowOffsetY=0
 for(let j=0;j<14;j++){
 const left=-14+j*2
 g.fillStyle=['#a57549','#94643a','#bd8855','#966541','#af8051'][j%5];g.fillRect(left,-11,1.9,22)
 g.fillStyle='#ffe0a877';g.fillRect(left,-11,.28,22)
 g.fillStyle='#4b2d1f55';g.fillRect(left+.8,-7+j%5,.24,7+j%7)
 g.fillStyle='#38251f'
 for(const k of [-8,8])g.fillRect(left+.64,k,.57,.57)
 g.fillStyle='#ffde9a2c';g.fillRect(left,-5,1.85,10)
 }
 for(let side of [-1,1]){
 const line=10.6*side
 g.fillStyle='#321e1666';g.fillRect(-14,line-side*2.7,28,1.9)
 g.fillStyle='#442917';g.fillRect(-14,line-1,28,2)
 g.fillStyle='#c39768';g.fillRect(-14,line-.85,28,.74)
 for(let j of [-12,-4,4,12]){
 g.fillStyle='#40271a';g.fillRect(j-1.3,line-1.7,2.7,3.8)
 g.fillStyle='#daa773';g.fillRect(j-1,line-1.5,2.1,1.7)
 g.fillStyle='#724429';g.fillRect(j-.4,line-1,.85,.85)
 }
 }
 g.restore()
}
