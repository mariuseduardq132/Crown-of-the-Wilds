// Decorative terrain-only clock for standalone builds. In the combined
// motion revision, delegate to its single authoritative ambientClock and
// effective motion preference; do not advance a second simulation clock.
// Low/reduced motion remain static; game-time and weather assignment stay intact.
let terrainAmbientElapsed=0,terrainPuddlePlan=null,terrainPuddleNodes=null
function terrainMotion(){return quality.value!=='Low'&&(typeof ambientClock==='function'?pilotMotion():!quieterMotion.matches)}
function advanceTerrainAmbientClock(ms){
 if(typeof ambientClock==='function'||!terrainMotion()||paused||end||options.open||book.open)return
 terrainAmbientElapsed+=Math.min(.1,Math.max(0,ms/1000))
}
function terrainAmbientTime(){return terrainMotion()?(typeof ambientClock==='function'?ambientClock():terrainAmbientElapsed):0}
function resetTerrainAmbient(){terrainAmbientElapsed=0;terrainPuddleNodes=terrainPuddlePlan=null}
// Weather assignments remain exactly the original seasonal/logical rule.
function terrainRainAt(x,y){const land=landAt(x,y);return seasonIndex()===0&&(land===0||land===5)}
function terrainPuddles(){
 if(terrainPuddleNodes===nodes)return terrainPuddlePlan
 const plan=[]
 for(let i=0;i<190&&plan.length<24;i++){
  const x=10+620*sceneryNoise(level+5,faction+9,i*3),y=14+304*sceneryNoise(faction+11,level+13,i*3+1),r=2.3+2.7*sceneryNoise(level,faction,i*3+2),p={x,y,r}
  if(region.flow&&Math.abs(y-waterY(x))<12+lakeWidth(x)+r||tributaryNear(p,r+5)||forest[indexAt(p)]||roadCost[indexAt(p)]<1||onRoadAt(x,y)||onRoadAt(x-r-2,y)||onRoadAt(x+r+2,y)||nodes.some(a=>dist(a,p)<(a.castle?37:30))||lots.some(a=>dist(a,p)<18)||plan.some(a=>dist(a,p)<23))continue
  plan.push(p)
 }
 terrainPuddleNodes=nodes;return terrainPuddlePlan=plan
}
function rainPuddles(now){
 if(seasonIndex()!==0||quality.value==='Low')return
 const high=quality.value==='High',limit=high?24:12
 c.save()
 for(const [i,p] of terrainPuddles().entries()){
  if(i>=limit)break;const {x,y,r}=p;if(!terrainRainAt(x,y)||!lightVisible(x,y,r+3))continue
  // Muted irregular wet-soil rim, a reflection and tiny fading raindrop rings.
  softSpot(c,x,y,r*1.5,r*.70,'#3b34295d')
  for(let k=0;k<4;k++){const a=i*2.7+k*1.6;softSpot(c,x+Math.cos(a)*r*.90,y+Math.sin(a)*r*.42,r*.30,r*.13,'#66584377')}
  c.save();c.translate(x,y);c.scale(r,r*.46);c.beginPath();c.moveTo(-1,-.08);c.bezierCurveTo(-.97,-.65,-.31,-.87,-.08,-.63);c.bezierCurveTo(.20,-.94,.52,-.65,.62,-.48);c.bezierCurveTo(1.05,-.45,1.03,.22,.71,.37);c.bezierCurveTo(.56,.76,.18,.70,-.06,.53);c.bezierCurveTo(-.39,.89,-.97,.60,-1,-.08);c.closePath();c.clip();const grad=c.createLinearGradient(-1,-1,1,1);grad.addColorStop(0,'#a5b4b1a6');grad.addColorStop(.52,'#5e7776a6');grad.addColorStop(1,'#35464b90');c.fillStyle=grad;c.fillRect(-1.1,-1.1,2.2,2.2)
  c.strokeStyle='#e7e9c84e';c.lineWidth=.055;c.beginPath();c.moveTo(-.75,-.27);c.quadraticCurveTo(-.52,-.55,-.11,-.39);c.stroke();c.strokeStyle='#263c3a9c';c.lineWidth=.09;c.beginPath();c.moveTo(-.67,.31);c.quadraticCurveTo(-.13,.68,.54,.43);c.stroke()
  for(let k=0;k<(high?2:1);k++){const f=(now*.91+i*.617+k*.49)%1;c.globalAlpha=.52*Math.sin(f*Math.PI);c.strokeStyle='#e7ffff';c.lineWidth=.035;c.beginPath();c.ellipse(-.23+k*.50,-.13+k*.18,.05+.53*f,.05+.46*f,0,0,7);c.stroke()}c.restore()
 }
 c.restore()
}
// Floating prop moves with the existing flow, wraps invisibly past the map
// edge, ducks behind existing deck footprints, and never enters navigation.
function floatingLogPose(now,flow){
 const dir=Math.sign(flow)||1,x=((now*8*dir+115+640)%640+640)%640,near=crossings.some(p=>Math.abs(p.x-x)<23)
 return {x,y:waterY(x)+.65*Math.sin(now*1.8),angle:Math.atan2(waterY(Math.min(640,x+1))-waterY(Math.max(0,x-1)),2)+.08*Math.sin(now*1.2),alpha:near?0:Math.min(1,x/15,(640-x)/15),dir}
}
function floatingLogArt(now){
 if(!region.flow||!terrainMotion()||quality.value==='Low')return
 const p=floatingLogPose(now,region.flow);if(p.alpha<=0||!lightVisible(p.x,p.y,13))return
 c.save();c.translate(p.x,p.y);c.rotate(p.angle);c.globalAlpha=p.alpha;const dir=p.dir
 const length=8.5,depth=1.6
 c.fillStyle='#15364b68';c.beginPath();c.ellipse(0,1.1,length*.56,depth*.72,0,0,7);c.fill()
 c.strokeStyle='#d5fff29c';c.lineWidth=.35;for(let i=0;i<3;i++){const t=(now*.62+i*.32)%1;c.globalAlpha=p.alpha*(1-t)*.62;c.beginPath();c.moveTo(-dir*(length*.42+4*t),.8+t);c.quadraticCurveTo(-dir*(length*.75+5*t),.2,-dir*(length+7*t),-1.6*t);c.stroke()}
 c.globalAlpha=p.alpha;const bark=c.createLinearGradient(0,-depth,0,depth);bark.addColorStop(0,'#c79b5a');bark.addColorStop(.35,'#98643d');bark.addColorStop(1,'#483022');c.fillStyle=bark;c.beginPath();c.moveTo(-length*.48,-.35);c.quadraticCurveTo(-length*.44,-depth,-length*.12,-depth*.79);c.lineTo(length*.34,-depth*.88);c.quadraticCurveTo(length*.52,-.75,length*.47,.88);c.quadraticCurveTo(length*.33,depth,length*.03,depth*.72);c.lineTo(-length*.35,depth*.69);c.quadraticCurveTo(-length*.54,.7,-length*.48,-.35);c.closePath();c.fill();c.strokeStyle='#392517';c.lineWidth=.33;c.stroke()
 for(let i=0;i<4;i++){const y=-.86+i*.48;c.strokeStyle=i%2?'#d3a46b98':'#4a2d1f9c';c.lineWidth=i%2?.17:.23;c.beginPath();c.moveTo(-length*.36,y);c.quadraticCurveTo(-length*.05,y+.32*Math.sin(i*2.4),length*.30,y+.06*Math.cos(i));c.stroke()}
 c.fillStyle='#d0a76c';c.beginPath();c.ellipse(length*.42,0,.7,1.26,-.1,0,7);c.fill();c.strokeStyle='#90633d';c.lineWidth=.28;c.beginPath();c.ellipse(length*.42,0,.36,.78,-.1,0,7);c.stroke();c.strokeStyle='#e4bc806d';c.beginPath();c.moveTo(-length*.39,-.55);c.lineTo(length*.25,-.78);c.stroke();c.restore()
}
// Broader moving glints spread over genuinely wide pools while the existing
// river channel/tributaries keep their native flow and bank geometry.
function lakeGlints(now){
 if(!region.flow||!terrainMotion())return
 const n=quality.value==='High'?(touchPlots.matches?10:17):6;c.save();waterBandPath(c,3.8,.87);c.clip();c.lineCap='round'
 for(let i=0;i<n;i++){
  const x=((i*97+now*(3.7+i%3)*Math.sign(region.flow))%640+640)%640,w=lakeWidth(x);if(w<6||crossings.some(p=>Math.abs(p.x-x)<21))continue
  const y=waterY(x)+w*.67*Math.sin(i*12.3),f=.5+.5*Math.sin(now*.96+i*2.7),len=2+5*f;if(!lightVisible(x,y,len))continue
  c.globalAlpha=.18+.24*f;c.strokeStyle='#d9fff4';c.lineWidth=.42+f*.23;c.beginPath();c.moveTo(x-len,y);c.quadraticCurveTo(x,y-.8,x+len,y+.2);c.stroke()
 }
 c.restore()
}
