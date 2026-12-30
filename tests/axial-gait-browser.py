"""Check rendered support transfer, not merely a changing phase counter."""
import base64, functools, http.server, os, tempfile, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
from campaign_entry import start_campaign
root=Path(__file__).resolve().parents[1]
out=Path(os.getenv('ROYAL_SCREENSHOTS',tempfile.mkdtemp()))
out.mkdir(exist_ok=True,parents=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 opts={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 b=pw.chromium.launch(**opts)
 for W,H,touch in [(1366,768,False),(390,844,True)]:
  p=b.new_page(viewport=dict(width=W,height=H),is_mobile=touch,has_touch=touch,service_workers='block')
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.add_init_script('let rngQA=76;Math.random=()=>((rngQA=Math.imul(rngQA,1664525)+1013904223>>>0)/4294967296)')
  p.goto(f'http://127.0.0.1:{s.server_port}/')
  hit=p.tap if touch else p.click
  start_campaign(p,touch=touch);hit('.flag:first-child');hit('.pin.active');hit('#awakening .omit')
  p.wait_for_function('ground&&wildsSpecialists.naturalWidth&&marchArt.every(i=>i.naturalWidth)')
  hit('#lesson .lessonTop button[aria-label="Exit tutorial"]')
  p.evaluate("""()=>{run=false;fog.checked=false;menuMotion.value='on';seed=12
   window.actors=Array.from({length:60},(_,i)=>enlist(nodes[state.origin],Math.floor(i%24/3),i%3))
   for(const [i,u] of actors.entries())Object.assign(u,{inside:-1,home:null,x:144+i%10*30,y:100+Math.floor(i/10)*24,heading:'north',face:1,gait:1,pace:1,moving:true})
  }""")
  problems=[]
  for preset in ['High','Low']:
   for direction in ['north','south']:
    sheet,stats=p.evaluate("""([heading,preset])=>{
     const old=c,cv=document.createElement('canvas'),result=[]
     cv.width=cv.height=112;c=cv.getContext('2d',{willReadFrequently:true})
     quality.value=preset
     const sheet=document.createElement('canvas')
     sheet.width=112*8;sheet.height=112*8
     const g=sheet.getContext('2d')
     try{
      for(const [row,i] of [1,5,6,9,12,15,20,22].entries()){
       const u=actors[i];u.heading=heading
       const im=miniature(u,152),role=classOf(u),frames=[]
       for(let j=0;j<8;j++){
        c.clearRect(0,0,112,112)
        const phase=Math.PI*j/4,pose=troopMotionPose(0,phase,0,role,1,.21,false,false,false,troopMotionBudget(preset,60,1,false))
        drawFighter(u,im,56,104,96,role,true,false,phase,0,0,1,0,pose,true)
        g.drawImage(cv,112*j,row*112)
        const a=c.getImageData(0,0,112,112).data,feet=[0,0]
        // The Forsaken stance is wider. Exclude the tip beyond its rear boot.
        for(let k=3;k<a.length;k+=4)if(a[k]>120){
         const x=(k>>2)%112,y=Math.floor(k/448)
         if(x>=(i===9&&heading==='north'?27:37)&&x<(i===9&&heading==='south'?85:75))feet[+(x>=56)]=y
        }
        frames.push(feet)
       }
       result.push([i,frames])
      }
     }finally{c=old}
     return [sheet.toDataURL(),result]
    }""",[direction,preset])
    (out/f'{W}-{preset}-{direction}.png').write_bytes(base64.b64decode(sheet.split(',')[1]))
    for i,frames in stats:
     dl=[a-b for a,b in frames]
     print(W,preset,direction,i,dl,flush=True)
     if max(dl)<3 or min(dl)>-3 or min(map(max,frames))<98:problems.append([W,preset,direction,i,frames])
  assert not problems,problems
  crowd=p.evaluate("""()=>{
   let count=0
   const original=budgetStep
   try{
    budgetStep=(...args)=>{count++;original(...args)}
    Object.assign(view,{x:0,y:0,z:1});quality.value='Low';draw()
    const active=count;count=0;menuMotion.value='off';draw()
    return [active,count]
   }finally{budgetStep=original}
  }""")
  print('crowd',crowd,flush=True)
  assert crowd[0]>0 and crowd[1]==0
  p.close()
  assert not errors,errors
 b.close()
