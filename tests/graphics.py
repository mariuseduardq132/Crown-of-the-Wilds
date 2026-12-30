from pathlib import Path
import http.server,threading,os
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 for phone in (True,False):
  t=b.new_page(viewport=dict(width=852,height=393) if phone else dict(width=1440,height=900),device_scale_factor=3 if phone else 1,is_mobile=phone,has_touch=phone)
  errors=[]
  t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
  t.add_init_script("localStorage.setItem('wilds.quality','Ultra')")
  t.goto('http://127.0.0.1:%s/'%s.server_port)
  assert t.evaluate("quality.value==='High'&&localStorage.getItem('wilds.quality')==='High'")
  start_campaign(t);t.locator('.flag').first.click()
  t.evaluate("()=>{battle(4);paused=true;fog.checked=false}")
  t.wait_for_function('()=>ground&&pendingArt.length===0&&marchArt.every(i=>i.naturalWidth)')
  t.evaluate("""()=>{
   for(const [i,j,n] of [[0,1,0],[7,3,0],[3,7,enemy]]){
    const g=Array.from({length:9},()=>enlist(nodes[i],n,0))
    organise(g);for(const u of g)enter(u,nodes[i]);marchUnits(g,nodes[j])
   }
   for(let i=0;i<60;i++)tick(1/30)
   paused=true;run=false
  }""")
  for z in [1,3]:
   widths=[]
   for mode in ('High','Medium','Low'):
    result=t.evaluate("""async ([mode,z])=>{
     const prior=JSON.stringify(team.map(u=>[u.hp,u.x,u.y]))
     quality.value=mode
     for(const e of ['input','change'])quality.dispatchEvent(new Event(e))
     view={x:z===1?0:36,y:z===1?0:122,z}
     draw()
     await new Promise(r=>setTimeout(r,200))
     draw();loop.still=true
     let stamps=[]
     for(let i=0;i<30;i++){
      stamps.push(await new Promise(requestAnimationFrame))
      draw()
     }
     if(mode==='Low'&&(detailTile||tracks.length))throw Error('low cache')
     if(prior!==JSON.stringify(team.map(u=>[u.hp,u.x,u.y])))throw Error('simulation changed')
     if(mode!==localStorage.getItem('wilds.quality'))throw Error('save')
     return [map.width,map.height,Math.round(240000/(stamps[29]-stamps[5]))/10]
    }""",[mode,z])
    widths.append(result[0])
    print('mobile' if phone else 'desktop',z,mode,result,flush=True)
   assert widths[0]>widths[1]>widths[2]
  assert not errors,errors
  t.close()
