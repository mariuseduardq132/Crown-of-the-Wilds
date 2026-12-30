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
 t=b.new_page(service_workers='block',viewport=dict(width=1366,height=768))
 t.set_default_timeout(60000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 assert not t.locator('#musicBar,#library,#adaptive,[data-action=a2],#windowsDownloads').count()
 start_campaign(t)
 t.wait_for_function('!player.paused')
 t.evaluate('player.playbackRate=12')
 t.wait_for_function('song===1 && !player.paused',timeout=20000)
 t.evaluate('''() => {
 const paint=abandonedHomes
 abandonedHomes=(g,p)=>window.ruins=paint(g,p)
 faction=0;showWorld(0)
 }''')
 for n in [0,1,2,11]:
  t.evaluate('n=>{window.ruins=0;battle(n)}',n)
  t.wait_for_function('ground && !game.classList.contains("loadingLand")')
  t.wait_for_timeout(450)
  result=t.evaluate('({region,bridges:crossings.length,trees:woodPlan.length,ruins:window.ruins})')
  print(n,result,flush=True)
  assert bool(result['bridges'])==bool(result['region']['flow'])
  if result['region']['town']:assert result['ruins']
  t.screenshot(path='/tmp/geo%d.png'%n)
  t.evaluate('exitBattle(true)')
 assert not errors,errors
