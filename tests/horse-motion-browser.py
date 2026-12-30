"""Local battle, matched scale and diagnostic 228px isolated poses from the real renderer."""
from pathlib import Path
import http.server, threading, functools, os, json, tempfile
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=Path(os.environ.get('ROYAL_SCREENSHOTS',str(Path(tempfile.gettempdir())/'royal-night')));out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 opts={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 b=getattr(pw,os.environ.get("ENGINE","chromium")).launch(**opts);errors=[]
 import base64
 out=Path(os.getenv('HORSE_OUT',str(out)));out.mkdir(exist_ok=True)
 for W,H,touch in [(1366,768,False),(852,393,True)]:
  p=b.new_page(viewport={'width':W,'height':H},has_touch=touch,is_mobile=touch,service_workers='block')
  p.on('pageerror',lambda e:errors.append(str(e)))
  # A real failed first request must not cut generic art using horse coordinates.
  p.route('**/wilds-specialists.webp',lambda r:r.abort())
  p.goto(f'http://127.0.0.1:{s.server_port}/')
  start_campaign(p);p.locator('.flag').first.click()
  p.evaluate("""()=>{quality.value='High';document.querySelector('#menuMotion').value='on';battle(0,-1,false,true);run=false;fog.checked=false}""")
  p.wait_for_function("ground&&wildsSpecialists.complete&&marchArt.every(i=>i.naturalWidth)")
  assert p.evaluate("""()=>{
   const u=enlist(nodes[state.origin],0,2)
   u.heading='east';u.face=1
   const img=miniature(u,152),original=c,cv=document.createElement('canvas')
   cv.width=cv.height=180;c=cv.getContext('2d')
   let copies=0;const paint=c.drawImage.bind(c);c.drawImage=(...args)=>{copies++;paint(...args)}
   try{
    drawFighter(u,img,90,160,152,2,true,false,.5,0,0,1,0,{beat:.5,blend:1,layers:true},hasWildsArt(u))
    window.pendingHorse={img,u}
    return !hasWildsArt(u)&&copies===1&&horseBytes===0&&c.getImageData(0,0,180,180).data.some(x=>x)
   }finally{c=original;team.splice(team.indexOf(u),1)}
  }""")
  p.unroute('**/wilds-specialists.webp')
  p.evaluate("wildsSpecialists.src='assets/models/units/wilds-specialists.webp?loaded'")
  p.wait_for_function("ground&&wildsSpecialists.naturalWidth&&marchArt.every(i=>i.naturalWidth)")
  assert p.evaluate("miniature(pendingHorse.u,152)!==pendingHorse.img&&hasWildsArt(pendingHorse.u)")
  print(W,p.evaluate("""()=>{
   const base=nodes[state.origin]
   const list=[0,3,2,5,6,7].map((n,i)=>{
    const u=enlist(base,n,2)
    Object.assign(u,{inside:-1,home:null,x:260+24*i,y:160,heading:'east',face:1,gait:1.2,pace:1,moving:true})
    return u
   })
   window.riders=list
   return [pilotMotion(),list.map(u=>[troopTitle(u),u.skin,jointPlan(u)?.type])]
  }"""),flush=True)
  for z in [1,3]:
   p.evaluate("z=>{Object.assign(view,{x:320-320/z,y:160-160/z,z});draw()}",z)
   p.screenshot(path=str(out/f'{W}-{z}.png'))
  sheet=p.evaluate("""()=>{
   const cv=document.createElement('canvas'),old=c;cv.width=912;cv.height=456;c=cv.getContext('2d')
   c.fillStyle='#637459';c.fillRect(0,0,912,456)
   for(const [i,u] of riders.slice(0,2).entries()){
    const img=miniature(u,228),role=classOf(u)
    for(let j=0;j<4;j++){
     const beat=j*Math.PI/2,pose=troopMotionPose(0,beat,0,role,1,.21,false,false,false,{head:true,layers:true})
     drawFighter(u,img,114+j*228,219+i*228,218,role,true,false,beat,0,0,1,0,pose,true)
    }
   }
   c=old;return cv.toDataURL()
  }""")
  (out/f'{W}-sheet.png').write_bytes(base64.b64decode(sheet.split(',')[1]))
  metrics=p.evaluate("""()=>{
   const old=c,cv=document.createElement('canvas');cv.width=cv.height=256;c=cv.getContext('2d',{willReadFrequently:true})
   const rows=[]
   try{
    for(const u of riders.slice(0,2))for(const h of ['east','west','north','south']){
     u.heading=h;u.face=h==='west'?-1:1
     const img=miniature(u,228),role=classOf(u)
     const render=(j,quiet=false,wind=0,hit=0)=>{
      c.clearRect(0,0,256,256)
      const beat=j*Math.PI/8,pose=troopMotionPose(0,beat,0,role,1,.21,false,quiet,quiet,{head:true,layers:true})
      drawFighter(u,img,128,236,228,role,true,false,beat,hit,wind,1,0,pose,true)
      const pixels=c.getImageData(0,0,256,256).data
      let top=0,hash=0,feet=0,count=0
      for(let k=3;k<pixels.length;k+=4)if(pixels[k]>100){
       const y=k>>10;feet=Math.max(feet,y);count++
       hash=(Math.imul(hash,31)+k)>>>0
       if(y<160&&(k>>2&255)>86&&(k>>2&255)<170)top=(Math.imul(top,31)+k)>>>0
      }
      return [hash,top,feet,count]
     }
     const frames=Array.from({length:16},(_,i)=>render(i))
     const range=k=>Math.max(...frames.map(f=>f[k]))-Math.min(...frames.map(f=>f[k]))
     const variants=new Set(frames.map(f=>f[0])).size
     if(range(1)||range(2)>3||variants<4||range(3)>frames[0][3]*.08||render(16)[0]!==frames[0][0])throw Error(JSON.stringify([h,u.skin,frames]))
     if(render(3,true)[0]!==render(12,true)[0])throw Error('reduced motion')
     u.frozen=time+1
     if(render(3)[0]!==render(12)[0])throw Error('freeze')
     u.frozen=0
     quality.value='Low'
     if(render(3)[0]===render(12)[0]||render(3,true)[0]!==render(12,true)[0])throw Error('Low')
     quality.value='High'
     if(render(4)[0]!==frames[4][0])throw Error('resume')
     if(h==='east'&&render(0,false,1)[0]===render(0,false,0,1)[0])throw Error('no action')
     if(render(0)[0]!==frames[0][0])throw Error('action recovery')
     rows.push([u.skin,h,variants,range(2),range(3)])
    }
    if(horseBytes>3145728||horseLayers.size>24)throw Error('budget')
    return {rows,horseBytes,count:horseLayers.size}
   }finally{c=old}
  }""")
  print(W,metrics,flush=True)
  assert not errors,errors
  p.close()
 b.close()
