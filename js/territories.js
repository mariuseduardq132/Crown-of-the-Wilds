// Fixed geographic regions, reusing the same boundaries after a capture.
let districts,landKey='',fadingGround,transitionTime=0
function createDistricts(){
 districts=new Uint8Array(320*166)
 for(let row=0;row<166;row++)for(let col=0;col<320;col++){
 const px=col*2,py=row*2
 const x=px+7*Math.sin(py*.072+level)+3*Math.sin((px+py)*.17)+1.8*Math.sin(py*.63)
 const y=py+6*Math.cos(px*.089+level)+3*Math.sin((px-py)*.21)+1.7*Math.cos(px*.58)
 let closest=Infinity
 for(let i=0;i<nodes.length;i++){
 const a=nodes[i],d=(x-a.x)**2+(y-a.y)**2
 if(d<closest){districts[row*320+col]=i;closest=d}
 }
 }
}
function landAt(x,y){
 if(!districts)createDistricts()
 const a=nodes[districts[clamp(y>>1,0,165)*320+clamp(x>>1,0,319)]]
 return a?architecture(a):scene
}
function texture(g,r){
 let img=r<4?art[r]:terrainTwo
 g.fillStyle=geology[r][r===0?3:0]
 g.fillRect(0,0,640,332)
 if(!img.complete||!img.naturalWidth)return
 if(r<4)g.drawImage(img,0,0,640,332)
 else g.drawImage(img,r%2*img.width/2+2,r>=6?img.height/2+2:2,img.width/2-4,img.height/2-4,0,0,640,332)
}
function paintLands(g){
 if(!districts)createDistricts()
 const realms=nodes.map(architecture),kinds=[...new Set(realms)]
 texture(g,kinds[0])
 if(kinds.length===1)return
 const mask=document.createElement('canvas'),layer=document.createElement('canvas')
 mask.width=320;mask.height=166;layer.width=g.canvas.width;layer.height=g.canvas.height
 const m=mask.getContext('2d'),buf=m.createImageData(320,166),l=layer.getContext('2d',{willReadFrequently:true})
 for(const r of kinds.slice(1)){
 for(let i=0;i<districts.length;i++)buf.data[i*4+3]=realms[districts[i]]===r?255:0
 m.putImageData(buf,0,0)
 l.save();l.clearRect(0,0,layer.width,layer.height);l.scale(layer.width/640,layer.height/332);texture(l,r)
 l.globalCompositeOperation='destination-in';l.filter='blur(8px)';l.drawImage(mask,-1,-1,642,334);l.restore()
 g.drawImage(layer,0,0,640,332)
 }
}
function refreshLands(){
 const key=nodes.map(a=>architecture(a)+siteName(a)+(a.o===1?'yards':'')).join('-')
 if(ground&&landKey===key)return
 const kinds=new Set(nodes.map(architecture))
 for(const r of kinds)loadLand(r)
 const next=landscape()
 decorate(next.getContext('2d'))
 fadingGround=ground&&landKey&&time>0&&quality.value!=='Low'?ground:null
 transitionTime=time;landKey=key;lastRadar=-1
 ground=next
 ground.oncontextrestored=()=>{landKey='';loop.still=false}
}
function revealLand(){
 if(!fadingGround)return
 const t=clamp((time-transitionTime)/2.4,0,1)
 if(t>=1){fadingGround=null;return}
 c.save();c.globalAlpha=1-t*t*(3-2*t);c.drawImage(fadingGround,0,0,640,332);c.restore()
}

// Replace baked scenery under settlements before roads and the playable river are drawn.
// Sample a clear patch of the same biome at native scale and feather the outer verge.
function prepareSites(g){
 const patch=document.createElement('canvas')
 patch.width=420;patch.height=348
 const b=patch.getContext('2d')
 for(const a of nodes){
 const realm=architecture(a),img=realm<4?art[realm]:terrainTwo
 if(!img.naturalWidth)continue
 const sw=img.width/(realm<4?1:2),sh=img.height/(realm<4?1:2)
 const ox=realm<4?0:sw*(realm%2),oy=realm<6?0:sh
 const footprints=[a,...lots.filter(q=>q.a===a)]
 for(const v of footprints){
 const main=v===a
 const rx=main?(a.castle?65:53):39,ry=main?(a.castle?56:47):33
 const x=v.x,y=v.y-(main?9:3)
 const width=rx*6,height=ry*6
 const u=.49+.14*Math.sin(x*.33),t=.5+.09*Math.cos(y*.17)
 const w=sw*rx/320,h=sh*ry/166
 b.clearRect(0,0,width,height)
 b.drawImage(img,ox+sw*u-w/2,oy+sh*t-h/2,w,h,0,0,width,height)
 b.save();b.scale(width/2,height/2);b.translate(1,1)
 const fade=b.createRadialGradient(0,0,0,0,0,1)
 fade.addColorStop(0,'black');fade.addColorStop(.59,'black');fade.addColorStop(.81,'#0009');fade.addColorStop(1,'#0000')
 b.globalCompositeOperation='destination-in';b.fillStyle=fade;b.fillRect(-1,-1,2,2);b.restore()
 g.drawImage(patch,0,0,width,height,x-rx,y-ry,rx*2,ry*2)
 }
 }
}
