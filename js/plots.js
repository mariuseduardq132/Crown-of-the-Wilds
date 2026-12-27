// Slot positions are map geometry, not part of the save.
let lots=[],chosenLot=null
const parcelCount=a=>a.castle?3:2
const built=(a,id)=>a.plots?a.plots.reduce((n,v)=>n+Number(v===id),0):Number(a.build===id)
const plotCosts={0:[100],3:[100],5:[100]}
const squadLimit=(side=1,nation=null)=>4+nodes.reduce((n,a)=>n+(a.o===side&&operational(a)&&(nation==null||architecture(a)===nation)?built(a,5):0),0)
function squadCount(side=1,nation=null){
 const ids=new Set()
 for(const u of team)if(u.o===side&&u.hp>0&&(nation==null||(u.banner??enemy)===nation))ids.add(u.squad)
 return ids.size
}
// The largest parcel artwork is a 27×27 building drawn from y-22 to
// y+5, or a 28×20 construction yard. Reserve that full footprint (not
// just its ground anchor) at either device zoom before choosing a lot.
function parcelFootprint(p){return {left:p.x-14,right:p.x+14,top:p.y-22,bottom:p.y+6}}
function parcelSegmentDistance(a,b,box){
 // The nearest points of a segment and rectangle are either intersecting,
 // a segment endpoint on an edge, or a rectangle corner on the segment.
 let lo=0,hi=1
 const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy
 for(const [v,d,min,max] of [[a.x,dx,box.left,box.right],[a.y,dy,box.top,box.bottom]]){
  if(!d){if(v<min||v>max){lo=2;break}}
  else{const x=(min-v)/d,y=(max-v)/d;lo=Math.max(lo,Math.min(x,y));hi=Math.min(hi,Math.max(x,y))}
 }
 if(lo<=hi)return 0
 const pointDistance=p=>Math.max(box.left-p.x,p.x-box.right,0)**2+Math.max(box.top-p.y,p.y-box.bottom,0)**2
 let best=Math.min(pointDistance(a),pointDistance(b))
 if(!len)return best
 for(const x of [box.left,box.right])for(const y of [box.top,box.bottom]){
  const t=clamp(((x-a.x)*dx+(y-a.y)*dy)/len,0,1)
  best=Math.min(best,(x-a.x-dx*t)**2+(y-a.y-dy*t)**2)
 }
 return best
}
function parcelRoads(){
 const cell=32,roads=new Map(),key=(x,y)=>x+32*y
 for(const lane of lanes)for(let k=1;k<lane.length;k++){
  const a=lane[k-1],b=lane[k]
  // Match roadPaint's outer shoulder (ROAD+5 wide) and its narrower
  // 15px gate spur, including a small separation for gravel edging.
  const r=lane.start!=null&&(k<=lane.start||k>lane.end)?9:ROAD/2+4.5
  const left=Math.min(a.x,b.x)-r,right=Math.max(a.x,b.x)+r,top=Math.min(a.y,b.y)-r,bottom=Math.max(a.y,b.y)+r
  const segment={a,b,r,left,right,top,bottom}
  for(let y=Math.floor(top/cell);y<=Math.floor(bottom/cell);y++)for(let x=Math.floor(left/cell);x<=Math.floor(right/cell);x++){
   const id=key(x,y);if(!roads.has(id))roads.set(id,[]);roads.get(id).push(segment)
  }
 }
 return box=>{
  for(let y=Math.floor(box.top/cell);y<=Math.floor(box.bottom/cell);y++)for(let x=Math.floor(box.left/cell);x<=Math.floor(box.right/cell);x++){
   for(const s of roads.get(key(x,y))||[]){
    if(box.right<s.left||box.left>s.right||box.bottom<s.top||box.top>s.bottom)continue
    if(parcelSegmentDistance(s.a,s.b,box)<s.r*s.r)return false
   }
  }
  return true
 }
}
function parcelDry(box){
 // Check the whole rectangular footprint against the winding river/lake,
 // not just the centre of an 8px navigation cell or a crossing.
 for(let x=box.left;x<=box.right;x+=1){
  const y=waterY(x),r=7.6+lakeWidth(x)
  if(box.top<y+r&&box.bottom>y-r)return false
 }
 return true
}
function layoutPlots(){
 lots=[];chosenLot=null
 const roadClear=parcelRoads()
 function candidates(a,radii,steps){
  const choices=[]
  for(const r of radii)for(let j=0;j<steps;j++){
   const t=Math.PI*2*j/steps
   const p={a,x:a.x+r*Math.cos(t),y:a.y+r*.86*Math.sin(t)}
   if(p.x<15||p.x>625||p.y<25||p.y>318||blocked[indexAt(p)]||inStream(p.x,p.y))continue
   const box=parcelFootprint(p)
   if(!roadClear(box)||!parcelDry(box))continue
   // Keep the solid part of the neighbouring settlement clear, and never
   // let the larger phone plot target cover any settlement's centre hit.
   if(nodes.some(b=>{
    const half=b.castle?23:b.tower?13:16,top=b.castle?39:b.tower?40:28
    return Math.hypot(p.x-b.x,p.y-b.y+4)<19||box.left<b.x+half&&box.right>b.x-half&&box.top<b.y+4&&box.bottom>b.y-top
   }))continue
   let cost=r*.25+Math.abs(p.y-a.y)*.15
   if(Math.abs(p.y-waterY(p.x))<21+lakeWidth(p.x))cost+=500
   if(Math.abs(p.x-a.x)<27)cost+=220
   if(dist(p,bannerPoint(a))<24)cost+=250
   for(const b of nodes)if(b!==a){
    const d=dist(p,{x:b.x,y:b.y-9})
    cost+=Math.max(0,44-d)*14+Math.max(0,dist(p,a)-d)*5
   }
   choices.push({p,cost})
  }
  return choices
 }
 // Let constrained settlements (riverbanks and junctions) reserve their
 // nearby buildable ground before more open settlements choose theirs.
 const plans=nodes.map(a=>({a,choices:candidates(a,a.castle?[46,50,54,56,60]:[38,42,46,50,54,56,60],48)}))
 plans.sort((a,b)=>a.choices.length/parcelCount(a.a)-b.choices.length/parcelCount(b.a))
 for(const plan of plans){
 const {a}=plan,total=parcelCount(a)
 let outer=null,far=null
 for(let slot=0;slot<total;slot++){
 let best=null,low=Infinity
 function search(choices){
  for(const {p,cost:base} of choices){
   if(lots.some(q=>Math.abs(p.x-q.x)<28&&Math.abs(p.y-q.y)<28))continue
   let cost=base
   for(const q of lots)cost+=Math.max(0,32-dist(p,q))*45
   if(cost<low){low=cost;best=p}
  }
 }
 search(plan.choices)
 // Crowded junctions may have no buildable sector on the original ring.
 // Widen the search, keeping the plot owned by the same settlement/slot.
 if(!best){outer??=candidates(a,[64,68,72,76,80,84,88,92,96],48);search(outer)}
 if(!best){far??=candidates(a,[100,104,108,112,116,120,124,128,136,144],48);search(far)}
 if(best)lots.push({...best,slot})
 }
 }
 // Keep the original site/slot iteration order used by save and build UI.
 lots.sort((a,b)=>nodes.indexOf(a.a)-nodes.indexOf(b.a)||a.slot-b.slot)
}
function emptySlot(a){return lots.find(p=>p.a===a&&a.plots[p.slot]<0)}
function selectedSlot(a){return chosenLot?.a===a&&a.plots[chosenLot.slot]<0?chosenLot:emptySlot(a)}
let hoverLot=null
const touchPlots=typeof matchMedia==="function"&&matchMedia("(pointer:coarse)")
function lotAt(p){
 let hit=null,best=touchPlots.matches?18:11
 for(const q of lots){
  const d=Math.hypot(q.x-p.x,q.y-5-p.y)
  if(d<best&&q.a.o===1&&operational(q.a)){hit=q;best=d}
 }
 return hit
}
function selectPlot(p){
 const lot=lotAt(p)
 if(!lot)return false
 sel=nodes.indexOf(lot.a);openMarket(lot.a);chosenLot=lot;selectUnits([]);mode='Build';dirty=true;ui();return true
}
function houseArt(g,x,y,w){
 if(cottage.naturalWidth){g.drawImage(cottage,x,y,w,w);return}
 g.save();g.translate(x,y);g.scale(w/24,w/24)
 g.strokeStyle='#492c18';g.lineWidth=.85;g.lineJoin='round'
 function face(color,...v){
 g.beginPath();for(let j=0;j<v.length;j+=2)g.lineTo(v[j],v[j+1])
 g.closePath();g.fillStyle=color;g.fill();g.stroke()
 }
 face('#bb935b',3,12,14,9,21,11,21,19,12,22,3,19)
 face('#f0d195',3,12,8,7,13,14,13,22,3,19)
 face('#963829',1,13,7,4,16,2,23,11,13,15,7,7)
 face('#dd733b',7,4,16,2,23,11,13,15)
 for(let j=0;j<3;j++){g.beginPath();g.moveTo(9+j*2,6+j*2);g.lineTo(17+j*2,4+j*2);g.stroke()}
 g.fillStyle='#563420';g.fillRect(6,14,4,6);g.fillRect(15,15,4,4)
 g.fillStyle='#ffdc77';g.fillRect(16,16,2,2)
 g.restore()
}
// Bake local soil and gravel into the perimeter once per biome.
const yardFrames=new Map()
function yardFrame(realm){
 const high=typeof proceduralHigh==='function'&&proceduralHigh(),key=high?realm+8:realm
 if(yardFrames.has(key))return yardFrames.get(key)
 const img=document.createElement('canvas')
 img.width=high?336:224;img.height=high?240:160
 const g=img.getContext('2d'),soil=geology[realm]
 g.scale(high?12:8,high?12:8);g.translate(14,14)
 g.filter='brightness(88%) saturate(82%)'
 g.drawImage(worksite,-13,-12,26,17.4)
 g.filter='none'
 if(high)try{
  const relief=proceduralRelief('wood_planks'),image=g.getImageData(0,0,img.width,img.height),d=image.data
  for(let y=0;y<img.height;y++)for(let x=0;x<img.width;x++){
   const i=(y*img.width+x)*4,r=d[i],v=d[i+1],b=d[i+2]
   if(d[i+3]<230||r-v<13||v-b<8||r-b>125)continue
   const t=relief(x*.9,y*.9)*8;d[i]=r+t;d[i+1]=v+t;d[i+2]=b+t
  }
  g.putImageData(image,0,0)
 }catch{}
 // Remove the hard sandy outline but retain the stakes and timber above it.
 g.save();g.translate(0,-3.8);g.scale(13,9.3)
 const edge=g.createRadialGradient(0,0,.49,0,0,1)
 edge.addColorStop(0,'black');edge.addColorStop(.49,'#000e');edge.addColorStop(1,'#0000')
 g.globalCompositeOperation='destination-in';g.fillStyle=edge;g.fillRect(-2,-2,4,4);g.restore()
 g.globalCompositeOperation='source-atop'
 const tint=g.createLinearGradient(0,-11,0,5)
 tint.addColorStop(0,soil[1]+'24');tint.addColorStop(.55,soil[0]+'38');tint.addColorStop(1,soil[2]+'a8')
 g.fillStyle=tint;g.fillRect(-14,-14,28,20)
 g.globalCompositeOperation='source-over'
 for(let j=0;j<37;j++){
 const t=j*2.4,r=.88+.28*Math.sin(j*32)**2
 g.fillStyle=soil[j%3]+'68'
 const x=10.8*r*Math.cos(t),y=-1+4.8*r*Math.sin(t)
 groundFleck(g,x,y,.42+j%4*.2,.25+j%3*.11,j)
 }
 yardFrames.set(key,img)
 return img
}
// Six rows, four nations per row. Reuse the same atlas in the build menu.
function plotArt(g,a,id,x,y,w){
 const n=architecture(a),row=(n>=4?3:0)+(id===5?0:id===0?1:2)
 if(realmPlots.naturalWidth&&Number.isInteger(n)&&n>=0&&n<8){
 const cuts=[0,255,500,764,1016,1256,1536]
 g.drawImage(realmPlots,n%4*256,cuts[row],256,cuts[row+1]-cuts[row],x,y,w,w)
 }else if(id===5)houseArt(g,x,y,w)
 else if(id===0)mineArt(g,x,y,w)
 else tile(g,id,0,x,y,w)
}
// Field-only house and sanctum frames: retain the full roof, doorway and
// sanctuary crystal. Only the lowest atlas pixels soften into the ground.
// Menu cards, the decorative farm and animated mine keep their original art.
const fieldPlotFrames=new Map()
function fieldPlotFrame(a,id){
 const n=architecture(a)
 if(!realmPlots.naturalWidth||!Number.isInteger(n)||n<0||n>=8||(id!==5&&id!==3))return null
 const key=n*2+Number(id===3)
 if(fieldPlotFrames.has(key))return fieldPlotFrames.get(key)
 const row=(n>=4?3:0)+(id===5?0:2),cuts=[0,255,500,764,1016,1256,1536]
 const frame=document.createElement('canvas');frame.width=frame.height=256
 const g=frame.getContext('2d')
 g.drawImage(realmPlots,n%4*256,cuts[row],256,cuts[row+1]-cuts[row],0,0,256,256)
 const fade=g.createLinearGradient(0,0,0,256)
 fade.addColorStop(0,'#000');fade.addColorStop(.86,'#000');fade.addColorStop(.95,'#000d');fade.addColorStop(1,'#0003')
 g.globalCompositeOperation='destination-in';g.fillStyle=fade;g.fillRect(0,0,256,256)
 g.globalCompositeOperation='source-over'
 fieldPlotFrames.set(key,frame);return frame
}
// Each native mine atlas tile has a loaded cart already painted on its
// doorway rails. Keep that untouched for the menu and static quality modes.
// The animated field uses a small per-realm cleaned base + two derived carts.
const mineCartCuts=[[53,149,67,54],[48,146,67,55],[53,149,66,54],[46,148,67,56],[60,142,70,58],[67,141,69,59],[68,144,69,57],[67,141,69,59]]
const mineFrames=new Map()
function mineCartState(now,phase=0){
 const t=((now+phase)%8+8)%8
 const inbound=t<2.6,outbound=t>=4&&t<6.7
 let progress=inbound?t/2.6:outbound?1-(t-4)/2.7:t<4?1:0
 progress=progress*progress*(3-2*progress)
 return {progress,loaded:!inbound,visible:progress<.94,alpha:1-clamp((progress-.72)/.22,0,1)}
}
function mineCartFrame(n){
 if(mineFrames.has(n))return mineFrames.get(n)
 if(!realmPlots.naturalWidth||!mineCartCuts[n])return null
 const [x,y,w,h]=mineCartCuts[n],sy=n<4?255:1016,sh=n<4?245:240,base=document.createElement('canvas')
 base.width=256;base.height=sh
 const b=base.getContext('2d')
 b.drawImage(realmPlots,n%4*256,sy,256,sh,0,0,256,sh)
 const loaded=document.createElement('canvas');loaded.width=w;loaded.height=h
 const k=loaded.getContext('2d')
 const silhouette=[[.02,.35],[.16,.29],[.26,.13],[.4,.04],[.58,.01],[.75,.10],[.84,.19],[.98,.18],[.96,.36],[.88,.48],[.84,.70],[.76,.81],[.71,.92],[.62,.99],[.51,.93],[.48,.84],[.3,.81],[.25,.91],[.13,.89],[.1,.77],[.07,.56]]
 function poly(g,pts,x,y,w,h){g.beginPath();pts.forEach(([u,v],i)=>i?g.lineTo(x+u*w,y+v*h):g.moveTo(x+u*w,y+v*h));g.closePath()}
 k.save();poly(k,silhouette,0,0,w,h);k.clip();k.drawImage(base,x,y,w,h,0,0,w,h);k.restore()
 const empty=document.createElement('canvas');empty.width=w;empty.height=h
 const e=empty.getContext('2d')
 e.save();poly(e,[[0,.32],[.99,.17],[1,1],[0,1]],0,0,w,h);e.clip();e.drawImage(loaded,0,0);e.restore()
 // Cover the golden mound with the inside of the same wooden basket;
 // the original sprite's wood, steel rims, wheels and highlights remain.
 e.fillStyle='#593414';poly(e,[[.07,.37],[.68,.10],[.99,.20],[.55,.51]],0,0,w,h);e.fill()
 e.fillStyle='#2b201c';poly(e,[[.17,.37],[.67,.16],[.88,.21],[.55,.42]],0,0,w,h);e.fill()
 e.strokeStyle='#cf9b4e';e.lineWidth=1.9;poly(e,[[.07,.37],[.68,.10],[.99,.20],[.55,.51]],0,0,w,h);e.stroke()
 // Local reversible paint mask, limited to the existing cart. Reconstruct
 // the dark adit and continuation of the two existing rail lines beneath.
 b.save();poly(b,silhouette,x-2,y-2,w+4,h+4);b.clip()
 const shade=b.createLinearGradient(0,y,0,y+h)
 shade.addColorStop(0,'#211a18');shade.addColorStop(.51,'#2e261e');shade.addColorStop(1,'#524031')
 b.fillStyle=shade;b.fillRect(x-3,y-3,w+6,h+6)
 function track(color,width,ax,ay,bx,by){b.beginPath();b.moveTo(ax,ay);b.lineTo(bx,by);b.strokeStyle=color;b.lineWidth=width;b.lineCap='round';b.stroke()}
 for(let i=0;i<6;i++){const xx=x-17+i*11,yy=y+h+8-i*7.3;track('#2d2116',8,xx,yy,xx+34,yy+4);track('#846038',4.8,xx,yy-1,xx+34,yy+3)}
 for(let i=0;i<2;i++){
  const xx=x-32+i*34,yy=y+h+24
  track('#26272b',5.6,xx,yy,xx+114,yy-77);track('#8e9197',2.7,xx,yy-1,xx+114,yy-78)
  track('#d0c9be',.95,xx,yy-2,xx+114,yy-79)
 }
 b.restore()
 const frame={base,empty,loaded,x,y,w,h,sh};mineFrames.set(n,frame);return frame
}
function mineMotionAllowed(moving,q,t,visible){return moving&&q!=='Low'&&t===1&&visible}
function animatedMineArt(g,a,x,y,w,now,phase){
 const n=architecture(a),frame=mineCartFrame(n)
 if(!frame){plotArt(g,a,0,x,y,w);return}
 const state=mineCartState(now,phase),m=frame
 g.save();g.translate(x,y);g.scale(w/256,w/m.sh)
 g.drawImage(m.base,0,0)
 if(state.visible){
  const dx=(state.progress-.36)*48,dy=-dx*.67
  g.globalAlpha*=state.alpha
  // The moving wheels retain a small contact shadow on the same rail.
  const alpha=g.globalAlpha;g.globalAlpha=alpha*.74;contactShadow(g,m.x+dx+m.w*.48,m.y+dy+m.h*.86,m.w*.47,m.h*.12);g.globalAlpha=alpha
  g.drawImage(state.loaded?m.loaded:m.empty,m.x+dx,m.y+dy)
 }
 g.restore()
}
function drawPlots(){
 const moving=pilotMotion(),now=moving?(typeof ambientClock==='function'?ambientClock():time):0
 for(const p of lots){
 const {a,x,y,slot}=p
 if(!a.o||!operational(a))continue
 const id=a.plots[slot],active=p===hoverLot||mode==='Build'&&nodes[sel]===a&&p===selectedSlot(a)
 const beat=moving?Math.sin(now*3+x):0
 c.save();c.translate(x,y)
 function oval(x,y,w,h,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,7);c.fill()
 }
 // Reuse the small biome contact stamp rather than a flat dirt disk.
 const realm=id===0?architecture(a):subduedBiomeAt(x,y),variant=Math.floor(sceneryNoise(x,y,7)*4)
 const frame=id>=0?fieldPlotFrame(a,id):null
 // Preserve the dedicated mine grounding (including the rail-safe accents)
 // and use the newer field-only foot masks for other plots.
 if(id===0)c.drawImage(mineGroundFrame(subduedBiomeAt(x,y),variant),-14,-8,28,14)
 else{
  if(id>=0)c.drawImage(sceneryContactFrame(realm,variant),-14,-2.5,28,10)
  if(id<0||!frame)contactShadow(c,1,-1,12.5,5.5)
  else{
   const w=id===3?25:23
   const alpha=c.globalAlpha
   c.globalAlpha=alpha*.53;contactShadow(c,1,2,w*.48,w*.12);c.globalAlpha=alpha
   if(quality.value!=='Low')groundedContact(c,frame,0,2.5,w*.51,w*.11,.56)
  }

 }
 if(id<0){
 if(worksite.naturalWidth)c.drawImage(yardFrame(realm),-14,-14,28,20)
 if(a.o!==1){c.restore();continue}
 c.translate(0,-5.7+.28*beat);const zoom=touchPlots.matches?1.95:1.38;c.scale(zoom,zoom)
 if(active)c.scale(1.18,1.18)
 // Small painted marker inside the foundation, independent of the hit area.
 c.lineJoin='round'
 c.beginPath();c.moveTo(-2.8,0);c.lineTo(2.8,0);c.moveTo(0,-2.8);c.lineTo(0,2.8)
 c.lineWidth=3.1;c.strokeStyle='#44220e';c.stroke()
 c.lineWidth=1.8;c.strokeStyle=active?'#fffbd9':'#ffe289';c.stroke()
 }else{
 const t=moving&&p.placed!=null?Math.min(1,Math.max(0,(time-p.placed)*1.8)):1
 const width=id===0?27:id===3?25:23
 if(t<1){
  if(worksite.naturalWidth)c.drawImage(yardFrame(realm),-14,-14,28,20)
  c.save();c.beginPath();c.rect(-width/2,5-width*t,width,width*t);c.clip()
 }
 if(id===0&&mineMotionAllowed(moving,quality.value,t,lightVisible(x,y,28)))animatedMineArt(c,a,-width/2,5-width,width,now,(x*.17+y*.13)%8)
 else if(frame)c.drawImage(frame,-width/2,5-width,width,width)
 else plotArt(c,a,id,-width/2,5-width,width)
 if(frame&&t===1&&quality.value!=='Low'&&lightVisible(x,y,28)){
  // Feather a little of the local ground over the two outer feet, never
  // across the doorway, crystal or neighbouring parcel. Uses existing small
  // material stamps rather than adding a fence or another solid object.
  const opacity=c.globalAlpha
  c.globalAlpha=opacity*.70
  for(const side of [-1,1]){
   const w=width*.28,xx=width*.40*side,yy=3.1+.3*side
   const local=subduedBiomeAt(x+xx,y+yy)
   c.drawImage(sceneryContactFrame(local,(variant+(side>0?1:0))%4),xx-w/2,yy-1.5,w,3)
  }
  c.globalAlpha=opacity
 }
 if(t<1){
  c.restore();scaffoldFrame(1,width,width*.8,t)
  dustCloud(5*Math.sin(t*7),2-14*t,6,1-t)
 }
 if(moving&&t===1){
 for(let j=0;j<3;j++){
 const f=(now*.55+j/3+x)%1
 c.globalAlpha=Math.sin(f*Math.PI)*.68
 if(id===0)oval(-6+1.6*j,-2-5*f,.38,.55,"#ffe28a")
 if(id===5)oval(-4+2*Math.sin(f*4+x),-16-f*10,.6+f*1.6,.8+f*1.3,'#fff2dc')
 if(id===3)oval(Math.sin(f*8+x)*5,-15-f*11,.72,.95,'#ffd3ff')
 if(id===2)oval(6+j,-3-f*6,.5,.75,'#fff5b4')
 if(id===1)oval(3+f*7,-6-Math.sin(f*3)*3,.6,.35,'#ffd786')
 }
 }
 }
 c.restore()
 }
}

function placeBuilding(a,id,slot){
 if(!plotCosts[id]||!slot)return
 a.plots[slot.slot]=id;slot.placed=time
 a.rebuilt=time+2
}

// A cached timber adit, ore cart and rails, shared by plot and builder card.
let adit
function mineArt(g,x,y,w){
 if(!adit){
 adit=document.createElement('canvas');adit.width=adit.height=192
 const h=adit.getContext('2d');h.scale(6,6);h.lineJoin=h.lineCap='round'
 const poly=(fill,d,edge='#30221e',width=.35)=>{
 const path=new Path2D(d);h.fillStyle=fill;h.fill(path);h.strokeStyle=edge;h.lineWidth=width;h.stroke(path)
 }
 const line=(color,width,d)=>{h.strokeStyle=color;h.lineWidth=width;h.stroke(new Path2D(d))}
 softSpot(h,16,24,16,6,'#28180be6')
 poly('#73604c','M1 22L5 12 10 10 14 4 21 5 25 10 27 11 31 22 24 26 6 25Z')
 poly('#a28a69','M3 19L6 12 11 10 15 5 21 5 17 10 10 15Z')
 poly('#51463e','M21 5L25 11 29 18 24 17 18 12Z')
 poly('#d4be93','M7 12L11 10 15 5 19 5 15 7 12 12Z')
 poly('#241610','M7 24L9 14 15 11 21 14 23 24Z')
 poly('#080a0d','M11 23V17Q15 11 19 17V23Z')
 for(const d of ['M8 24L9 13','M21 24L20 13','M7 13L15 10 23 13','M9 18L13 12','M20 18L17 12']){
 line('#361b10',2.5,d);line('#9e5221',1.8,d);line('#f2b756',.54,d)
 }
 for(let i=0;i<5;i++)line('#663817',1.15,'M'+(11-i)+' '+(21+i*2)+'h'+(7+i))
 for(const d of ['M13 20L8 30','M16 20L17 30']){
 line('#271d18',1.1,d);line('#d5b993',.46,d)
 }
 for(const [a,b] of [[4,22],[6,24],[26,18],[28,21],[25,23],[21,23],[23,22],[26,22],[17,7]]){
 h.save();h.translate(a,b);poly('#dc7c13','M-2 0L-1 -2 1 -2 2 0 0 1Z');line('#fff39b',.8,'M-1 -1L0 -1.6 1 -1');h.restore()
 }
 poly('#a55b26','M19 23L28 22 27 26 20 27Z')
 line('#edb35f',.55,'M20 24L27 23M21 25L26 24')
 for(const a of [21,26]){h.fillStyle='#241915';h.beginPath();h.arc(a,27,1.35,0,7);h.fill();h.fillStyle='#dbb775';h.fillRect(a-.5,26.5,1,1)}
 softSpot(h,10,17,4,4,'#ffb024ec');h.fillStyle='#fffabc';h.fillRect(9.4,16,1.2,2)
 }
 g.drawImage(adit,x,y,w,w)
}
