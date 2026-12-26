// The painted work sites share the same ground anchor as the finished building.
const siegeStages=new Image()
siegeStages.src='assets/models/buildings/siege-stages.webp'
const siegeCuts=[
 [13,76,537,409],[588,182,460,316],[1185,7,256,494],
 [0,580,560,385],[570,650,510,317],[1107,573,429,397]
]
function drawSiteStage(index,w,h){
 if(!siegeStages.naturalWidth)return
 c.drawImage(siegeStages,...siegeCuts[index],-w/2,-h+w*.09,w,h)
}
const siegeDust=document.createElement('canvas')
siegeDust.width=siegeDust.height=64
{
 const g=siegeDust.getContext('2d'),v=g.createRadialGradient(32,32,1,32,32,32)
 v.addColorStop(0,'#efdbc1');v.addColorStop(.52,'#bd9979aa');v.addColorStop(1,'#88664700')
 g.fillStyle=v;g.fillRect(0,0,64,64)
}
function dustCloud(x,y,r,alpha){
 c.save();c.globalAlpha*=alpha;c.drawImage(siegeDust,x-r,y-r*.8,r*2,r*1.6);c.restore()
}
function siteDebris(a,w,h){
 const type=a.castle?0:a.tower?2:1
 const progress=a.ruin?0:a.repair
 if(progress>.54)return
 c.save();c.translate(a.x,a.y)
 c.globalAlpha*=clamp(1-progress/.54,0,1)
 const width=w*(a.tower?.76:1.04)
 softSpot(c,1,0,width*.56,width*.15,'#28171de0')
 drawSiteStage(type+3,width,h*(a.tower?.63:.48))
 if(!a.ruin||!pilotMotion()){c.restore();return}
 const age=time-(a.breachedAt??-10)
 const low=quality.value==='Low'
 if(age>=0&&age<1.15){
  const t=age/1.15
  // Scatter masonry outwards in staggered arcs.
  for(let i=0;i<(low?6:16);i++){
   const k=clamp((t-i%4*.035)*1.45,0,1)
   const dx=Math.sin(13*i+a.x)*w*(.18+.44*k)
   const dy=-h*(.2*(1-k)+(.18+i%3*.045)*4*k*(1-k))
   c.save();c.translate(dx,dy+Math.cos(i)*3);c.rotate(i+5*k)
   c.globalAlpha*=1-k*k
   c.drawImage(siegeStages,85+i%3*11,671,28,23,-2,-1.5,4,3)
   c.restore()
  }
  for(let i=-3;i<=3;i++)dustCloud(i*w*(.085+t*.11),-t*10-2*Math.cos(i),w*(.09+.24*t),Math.sin(t*Math.PI)*.92)
 }
 for(let i=0;i<(low?2:5);i++){
  const t=(time*.52+i*.39)%1,dx=Math.sin(i*17+a.x)*w*.29
  const y=-h*.17-t*h*.48
  c.globalAlpha=.48*Math.sin(t*Math.PI)
  c.drawImage(siegeDust,dx+t*t*8-5-t*6,y-5-t*6,10+t*12,10+t*12)
  c.globalAlpha=.86*(1-t);c.fillStyle=i%2?'#ffd774':'#ff7935'
  c.beginPath();c.ellipse(dx+Math.sin(9*t+i)*2,y,.48,1.1,t,0,7);c.fill()
 }
 c.restore()
}
function scaffoldFrame(type,w,h,p){
 c.save()
 const width=w*(type===2?.62:1.04)
 c.globalAlpha*=clamp((1-p)*6,0,1)
 // Reveal complete scaffold decks as successive courses of masonry rise.
 const rise=Math.min(1,.34+Math.floor(p*5)*.19)
 c.beginPath();c.rect(-w,-h*rise,w*2,h*1.4);c.clip()
 drawSiteStage(type,width,h)
 c.restore()
}
function scaffolding(a,w,h){
 const p=a.rebuilding?a.repair:a.n/a.cap
 c.save();c.translate(a.x,a.y)
 const type=a.castle?0:a.tower?2:1
 scaffoldFrame(type,w,h*.96,p)
 if(pilotMotion()&&quality.value!=='Low'&&p<.95&&!(a.pressure>0)){
  const beat=(time*1.5+a.x)%1
  const x=w*.31*Math.sin(Math.floor(time*1.5+a.x)*1.91)
  const y=-h*(.09+.77*p)
  dustCloud(x,y-beat*3,2+beat*4,.65*(1-beat))
  c.translate(x,y)
  c.rotate(-.8+1.3*Math.sin(beat*Math.PI))
  c.fillStyle='#452516';c.fillRect(-.54,-5,1.08,5)
  c.fillStyle='#322426';c.fillRect(-2,-6,4,2)
  c.fillStyle='#efd4aa';c.fillRect(-1.9,-6,3.8,.65)
 }
 c.restore()
}
