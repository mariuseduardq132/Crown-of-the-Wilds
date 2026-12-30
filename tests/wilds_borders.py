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
 errors=[]
 for width,height in [(1280,720)]:
  t=b.new_page(viewport=dict(width=width,height=height),has_touch=width!=1280,is_mobile=width!=1280)
  t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
  t.set_default_timeout(16000)
  t.goto('http://127.0.0.1:%s/'%s.server_port)
  start_campaign(t)
  print(t.evaluate("""()=>{
   const out=[]
   for(const [f,node,expected] of [[0,9,'023'],[0,3,'013'],[1,1,'013'],[1,9,'123'],[2,1,'023'],[2,3,'123']]){
    faction=f
    const l=wildOrders[f].indexOf(node)
    progress[f]=l
    showWorld()
    if(atlas.querySelector(".pin.active").title.split(" / ").length!==3)throw Error("participants")
    atlas.querySelector('.pin.active').click()
    const sides=[...new Set(nodes.map(a=>a.realm))].sort().join('')
    const owners=[...new Set(nodes.map(a=>a.o))].sort().join('')
    if(sides!==expected||owners!=='124'||Object.keys(state.realms).length!==2||enemy!==3)throw Error([f,node,sides,owners])
    out.push([f,l+1,sides])
   }
   return out
  }"""),flush=True)
  assert not errors,errors
  break
