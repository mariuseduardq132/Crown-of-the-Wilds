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
 t=b.new_page(viewport=dict(width=1366,height=768))
 t.set_default_timeout(60000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 start_campaign(t);t.locator('.flag').first.click()
 for f in range(8):
  result=t.evaluate("""f=>{
    faction=f;progress[f]=24
    const layouts=new Set()
    for(let i=0;i<24;i++){
      showWorld(i>=12?1:0)
      const pins=atlas.querySelectorAll('.pin')
      if(atlas.querySelectorAll('svg g').length!==11)throw Error('branch')
      if(pins.length!==12||pins[11].style.left!=='50%'||pins[11].style.top!=='50%')throw Error('map')
      pins[i%12].click()
      if(level!==i||game.hidden||!nodes.length||!nodes.some(a=>a.o===1)||!nodes.some(a=>a.o===2))throw Error('bad level '+i)
      if(nodes.length!==baseSites(level)+1)throw Error('site count '+i)
      layouts.add(nodes.map(a=>[a.x,a.y].join()).join('/'))
      tick(.05)
      if(i===23)validateSave(JSON.parse(JSON.stringify(capture())))
    }
    return layouts.size
  }""",f)
  print(f,result,flush=True)
  assert result==24
 t.evaluate('()=>{faction=0;progress[0]=4;medals[0].scores.fill(3,0,4);showWorld(0)}')
 t.wait_for_timeout(450)
 t.locator('#atlas').screenshot(path='/tmp/atlas29.png')
 assert not errors,errors
 print(t.evaluate("""()=>{
  faction=1;progress[1]=0
  for(let i=0;i<24;i++){
   showWorld()
   const active=atlas.querySelector('.pin.active')
   if(!active)throw Error('Missing active flag '+i)
   active.click()
   if(level!==i)throw Error('Sequence '+i)
   for(const a of nodes)a.o=1
   tick(.05)
   if(!end||!victory||progress[1]!==i+1||medals[1].scores[i]!==3)throw Error('Victory '+i)
  }
  showWorld()
  return realmTitle.textContent
 }"""))
 assert not errors,errors
