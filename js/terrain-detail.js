// Native, world-aligned close-view soil texture. Only a settled viewport gets
// this extra material; the shared terrain plan and its gameplay raster never
// change. Eight small source tiles, a weak mask cache and one reusable viewport.
const nativeSoilFrames=new Map(),nativeSoilWorldMasks=new WeakMap()
const nativeSoilSize=512,nativeSoilPeriod=78
let nativeSoilScratch,nativeRoadFrame
function nativeSoilNoise(realm,i,j){let n=Math.imul(realm+79,374761393)^Math.imul(i*13+j*97+107,668265263);n=Math.imul(n^n>>>13,1274126177);return ((n^n>>>16)>>>0)/4294967296}
function nativeReliefPixels(realm,size,dark,light){
 const color=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),d=color(dark),l=color(light),out=new Uint8ClampedArray(size*size*4)
 const grid=Array.from({length:64},(_,i)=>nativeSoilNoise(realm,i,9)),sample=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,t=u*u*(3-2*u),s=v*v*(3-2*v),get=(x,y)=>grid[((y%8+8)%8)*8+(x%8+8)%8];return (get(a,b)*(1-t)+get(a+1,b)*t)*(1-s)+(get(a,b+1)*(1-t)+get(a+1,b+1)*t)*s}
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=x*8/size,v=y*8/size,k=(y*size+x)*4
  const shade=sample(u+.10,v+.13)-sample(u-.10,v-.13)+.17*(nativeSoilNoise(realm,y*size+x,1)-.5),lit=shade>0?l:d
  out[k]=lit[0];out[k+1]=lit[1];out[k+2]=lit[2];out[k+3]=Math.min(67,Math.round(Math.abs(shade)*230+5))
 }
 return out
}
function nativeSoilFrame(realm){
 if(nativeSoilFrames.has(realm))return nativeSoilFrames.get(realm)
 const tile=document.createElement('canvas');tile.width=tile.height=nativeSoilSize
 const g=tile.getContext('2d'),[ground,shadow,light,fern,tip]=geology[realm],grass=[0,5].includes(realm),ice=[1,7].includes(realm),sand=realm===2,marsh=realm===3,volcanic=[4,6].includes(realm)
 const img=g.createImageData(nativeSoilSize,nativeSoilSize);img.data.set(nativeReliefPixels(realm,nativeSoilSize,shadow,light));g.putImageData(img,0,0)
 for(let j=0;j<1750;j++){
  const x=nativeSoilNoise(realm,j,1)*512,y=nativeSoilNoise(realm,j,2)*512,a=nativeSoilNoise(realm,j,3)*Math.PI*2,len=1.5+nativeSoilNoise(realm,j,4)*5.4,w=.48+nativeSoilNoise(realm,j,5)*1.25
  g.save();g.translate(x,y);g.rotate(a)
  if(grass||marsh&&j%3===0){
   g.fillStyle=shadow+'7a';g.beginPath();g.moveTo(-w*.8,0);g.quadraticCurveTo(-w*.7,-len*.55,w*.56,-len);g.quadraticCurveTo(w*.4,-len*.55,w*.67,0);g.closePath();g.fill()
   g.fillStyle=(j%5===0?tip:fern)+'88';g.beginPath();g.moveTo(-w*.38,-.2);g.quadraticCurveTo(-w*.24,-len*.53,w*.56,-len);g.quadraticCurveTo(w*.12,-len*.48,w*.22,-.1);g.closePath();g.fill()
  }else if(ice){g.fillStyle=shadow+'60';g.beginPath();g.moveTo(-len*.48,0);g.lineTo(-len*.08,-w);g.lineTo(len*.52,-w*.22);g.lineTo(len*.16,w*.7);g.closePath();g.fill();g.fillStyle=tip+'88';g.beginPath();g.moveTo(-len*.48,0);g.lineTo(-len*.08,-w);g.lineTo(len*.52,-w*.22);g.lineTo(-len*.12,-w*.1);g.closePath();g.fill()}
  else if(sand){g.fillStyle=shadow+'63';g.beginPath();g.ellipse(0,0,len*.7,w*.52,0,0,7);g.fill();g.fillStyle=light+'8b';g.beginPath();g.ellipse(-len*.13,-w*.22,len*.42,w*.25,0,0,7);g.fill()}
  else{g.fillStyle=shadow+'85';g.beginPath();g.moveTo(-len*.58,.2);g.lineTo(-len*.25,-w);g.lineTo(len*.18,-w*.8);g.lineTo(len*.58,w*.15);g.lineTo(.14,w*.72);g.closePath();g.fill();g.fillStyle=light+'81';g.beginPath();g.moveTo(-len*.58,0);g.lineTo(-len*.25,-w);g.lineTo(len*.18,-w*.8);g.lineTo(len*.16,-.15);g.lineTo(-len*.2,.2);g.closePath();g.fill();if(volcanic&&j%9===0){g.strokeStyle=tip+'78';g.lineWidth=.6;g.beginPath();g.moveTo(-len*.2,.2);g.lineTo(len*.16,-.15);g.lineTo(len*.47,.11);g.stroke()}}
  g.restore()
 }
 nativeSoilFrames.set(realm,tile);return tile
}
function nativeDrySoilMask(){
 const canvas=document.createElement('canvas');canvas.width=320;canvas.height=166
 const g=canvas.getContext('2d');g.scale(.5,.5);g.fillStyle='#fff';g.fillRect(0,0,640,332);g.globalCompositeOperation='destination-out';g.lineJoin=g.lineCap='round'
 g.beginPath();for(const lane of lanes){g.moveTo(lane[0].x,lane[0].y);for(const q of lane)g.lineTo(q.x,q.y)}g.strokeStyle='#000';g.lineWidth=ROAD+9;g.globalAlpha=.35;g.stroke();g.lineWidth=ROAD+3;g.globalAlpha=1;g.stroke()
 for(const a of nodes){g.save();g.translate(a.x,a.y);g.scale(a.castle?29:22,16);const f=g.createRadialGradient(0,0,.50,0,0,1.3);f.addColorStop(0,'black');f.addColorStop(.7,'#000b');f.addColorStop(1,'#0000');g.fillStyle=f;g.fillRect(-1.3,-1.3,2.6,2.6);g.restore()}
 for(const p of lots){g.save();g.translate(p.x,p.y);g.scale(14,9);const f=g.createRadialGradient(0,0,.5,0,0,1.4);f.addColorStop(0,'black');f.addColorStop(1,'#0000');g.fillStyle=f;g.fillRect(-1.4,-1.4,2.8,2.8);g.restore()}
 if(region.flow){waterBandPath(g,7.3,1);g.fillStyle='#000';g.fill();for(const branch of tributaryPlan||[]){tributaryBand(g,branch,1,1.1,true);g.fill()}}
 g.globalCompositeOperation='source-over';return canvas
}
function nativeSoilMasks(){
 const cached=nativeSoilWorldMasks.get(groundBase);if(cached)return cached;if(!districts)createDistricts()
 const dry=nativeDrySoilMask(),realms=nodes.map(visualBiomeOf),kinds=[...new Set(realms)],masks=[]
 for(const realm of kinds){
  const canvas=document.createElement('canvas');canvas.width=320;canvas.height=166;const g=canvas.getContext('2d'),image=g.createImageData(320,166),raw=Uint8Array.from(districts,i=>realms[i]===realm?255:0),alpha=terrainBoundaryMask(raw,320,166)
  let minX=320,minY=166,maxX=0,maxY=0
  for(let i=0;i<alpha.length;i++){image.data[i*4+3]=alpha[i];if(alpha[i]){const x=i%320,y=Math.floor(i/320);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y)}}
  g.putImageData(image,0,0);g.globalCompositeOperation='destination-in';g.drawImage(dry,0,0);g.globalCompositeOperation='source-over';masks.push({realm,canvas,bounds:[minX*2,minY*2,(maxX+1)*2,(maxY+1)*2]})
 }
 nativeSoilWorldMasks.set(groundBase,masks);return masks
}
function paintNativeSoilDetail(g){
 if(!groundBase||quality.value==='Low'||view.z<(quality.value==='High'?1.8:2.7))return
 const matrix=g.getTransform(),w=g.canvas.width,h=g.canvas.height
 if(!nativeSoilScratch)nativeSoilScratch=document.createElement('canvas');if(nativeSoilScratch.width!==w||nativeSoilScratch.height!==h){nativeSoilScratch.width=w;nativeSoilScratch.height=h}
 const layer=nativeSoilScratch.getContext('2d'),vx=view.x,vy=view.y,right=vx+640/view.z,bottom=vy+332/view.z
 for(const {realm,canvas,bounds} of nativeSoilMasks()){
  if(bounds[2]<vx||bounds[0]>right||bounds[3]<vy||bounds[1]>bottom)continue
  layer.save();layer.resetTransform();layer.clearRect(0,0,w,h);layer.setTransform(matrix.a,matrix.b,matrix.c,matrix.d,matrix.e,matrix.f)
  const pattern=layer.createPattern(nativeSoilFrame(realm),'repeat');pattern.setTransform(new DOMMatrix().scale(nativeSoilPeriod/nativeSoilSize));layer.fillStyle=pattern;layer.fillRect(vx,vy,right-vx,bottom-vy);layer.globalCompositeOperation='destination-in';layer.imageSmoothingQuality='high';layer.drawImage(canvas,0,0,640,332);layer.restore()
  g.save();g.resetTransform();g.globalAlpha=quality.value==='High'?.82:.40;g.drawImage(nativeSoilScratch,0,0);g.restore()
 }
}
function paintNativeRoadDetail(g){
 if(quality.value==='Low'||view.z<(quality.value==='High'?1.8:2.7))return
 if(!nativeRoadFrame){nativeRoadFrame=document.createElement('canvas');nativeRoadFrame.width=nativeRoadFrame.height=512;const ink=nativeRoadFrame.getContext('2d'),relief=ink.createImageData(512,512);relief.data.set(nativeReliefPixels(9,512,'#494039','#e8d9ba'));ink.putImageData(relief,0,0);for(let i=0;i<1650;i++){const x=nativeSoilNoise(9,i,1)*512,y=nativeSoilNoise(9,i,2)*512,r=.9+3.0*nativeSoilNoise(9,i,3)*512/512,h=.5+r*.4,a=nativeSoilNoise(9,i,4)*Math.PI*2;ink.fillStyle=i%3?'#3f353022':'#dcd0b541';ink.beginPath();ink.ellipse(x,y,r,h,a,0,7);ink.fill();if(i%4===0){ink.fillStyle='#e7e1d345';ink.beginPath();ink.ellipse(x-r*.25,y-h*.35,r*.55,h*.29,a,0,7);ink.fill()}}}
 g.save();clipRoadDryLand(g);const pattern=g.createPattern(nativeRoadFrame,'repeat');pattern.setTransform(new DOMMatrix().scale(.12));g.strokeStyle=pattern;g.globalAlpha=quality.value==='High'?.82:.48;g.lineJoin=g.lineCap='round';g.beginPath();for(const lane of lanes){g.moveTo(lane[0].x,lane[0].y);for(const q of lane)g.lineTo(q.x,q.y)}g.lineWidth=ROAD-4;g.stroke();g.restore()
}
