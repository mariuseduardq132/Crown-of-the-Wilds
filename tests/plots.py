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
 t.click('.pin.active')
 t.wait_for_function('()=>ground&&worksite.naturalWidth&&keeps.naturalWidth&&art[0].naturalWidth&&woodland.naturalWidth')
 t.screenshot(path='/tmp/lots17.png')
 def plot(i):
  p=t.evaluate("i=>{const a=lots.filter(p=>p.a===nodes[0])[i],r=map.getBoundingClientRect();return [r.x+a.x*r.width/640,r.y+(a.y-6)*r.height/332]}",i)
  t.mouse.click(*p)
 for i,name in enumerate(['House','Mine','Sanctum']):
  plot(i);t.click('#shop button:has-text("'+name+'")')
 t.screenshot(path='/tmp/built17.png')
 assert t.evaluate("""()=>{
 const check=(v,k)=>{if(!v)throw Error(k)}
 check(nodes.every(a=>lots.filter(p=>p.a===a).length===(a.castle?3:2)),'counts')
 check(nodes[0].plots.join()==='5,0,3'&&squadLimit()===5,'build')
 const a=nodes[0],m=incomeRate(1),g=incomeRate(0)
 a.plots=[-1,-1,-1];check(incomeRate(1)<m&&incomeRate(0)<g,'income')
 stock[0]=1000
 for(let j=0;j<5;j++)recruit(1)
 check(team.length===36&&stock[0]===600,'cap')
 a.plots[0]=5;levy(0);check(squadCount()===5,'house')
 a.o=2;check(squadLimit()===4&&squadCount()===5,'lost')
 a.o=1;team=team.slice(9);check(squadCount()===4,'casualty')
 return true
 }""")
 assert not errors,errors
 print('PASS: plot selection, economy, house, limit and losses')
