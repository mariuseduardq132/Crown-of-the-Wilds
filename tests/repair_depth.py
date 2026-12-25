from pathlib import Path
import http.server,threading,os
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 t=b.new_page(service_workers='block',viewport=dict(width=1366,height=768))
 t.set_default_timeout(60000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 t.click('#training')
 t.wait_for_function('ground && realmPlots.naturalWidth')
 t.evaluate("""()=>{
 const tower=nodes.find(a=>a.tower)
 if(tower.o!==1)throw Error('neutral tower')
 const ally=spawn(nodes[0],1)
 readyStrike(ally,tower);strike(ally,tower)
 if(tower.pressure||tower.n!==tower.cap)throw Error('friendly fire')
 for(const a of nodes.filter(v=>v.o===1)){
  Object.assign(a,{rebuilding:true,repair:0,n:1,pressure:0})
  enter(ally,a)
  rebuild(.5)
  const staffed=a.n-1
  deploy([ally],a)
  const before=a.n
  rebuild(.5)
  if(!(a.n>before && a.n-before<staffed))throw Error('empty repair')
  for(let i=0;i<800;i++)rebuild(.05)
  if(a.rebuilding||a.n!==a.cap)throw Error('unfinished')
 }
 const a=nodes[0],other=spawn(a,1)
 Object.assign(ally,{x:a.x,y:a.y-5,inside:-1})
 Object.assign(other,{x:a.x,y:a.y+12,inside:-1})
 const order=[],building=drawSettlement,sprite=miniature
 drawSettlement=(v,i)=>{if(v===a)order.push('site');building(v,i)}
 miniature=u=>{if(u===ally||u===other)order.push(u===ally?'rear':'front');return sprite(u)}
 drawRanks()
 if(order.join()!=='rear,site,front')throw Error('depth '+order)
 }""")
 assert not errors,errors
 print('PASS friendly tower, repairs and depth')
