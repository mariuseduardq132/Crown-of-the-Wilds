"""One-command losses, proactive and reactive relief, and accessible Easy."""
from pathlib import Path
from escort_clock import install_clock
import http.server, threading, functools, os
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 opts={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 b=pw.chromium.launch(**opts)
 p=b.new_page(viewport={'width':1366,'height':768},service_workers='block')
 install_clock(p)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("localStorage.setItem('wilds.volume','0')")
 for n in range(4):
  p.goto(f'http://127.0.0.1:{s.server_port}/')
  p.evaluate("()=>{progress.fill(6,0,4);difficulty.selectedIndex=1}")
  start_campaign(p);p.locator('.flag').nth(n).click()
  p.click('#escortChallengeBtn')
  p.wait_for_function("ground&&convoyArt?.naturalWidth===450")
  for plan in ('vanguard','alone','prepare','relief','easy'):
   if plan!='vanguard':
    if plan=='easy':p.evaluate("difficulty.selectedIndex=0")
    p.evaluate("()=>{init()}")
   p.evaluate('stream=31')
   if plan in ('vanguard','prepare'):
    p.click('#escortCover')
    p.evaluate("()=>{for(let i=0;i<30&&!end;i++)step()}")
   if plan!='vanguard':p.click('#escortOrder')
   r=p.evaluate("""()=>{const q=state.challenge
    for(let i=0;i<3001&&!end&&q.status!=='contested';i++)step()
    draw();return [time,q.status,q.hp,q.progress]}""")
   print(n,plan,'contact',r,flush=True)
   if plan in ('alone','relief'):assert r[1]=='contested' and r[2]<64 and r[3]>0,r
   if plan=='relief':
    p.click('#escortCover')
   out=p.evaluate("""()=>{let cleared=false
    for(let i=0;i<3001&&!end;i++){step();if(state.challenge.status==='moving')cleared=true}
    return [victory,cleared,time,state.challenge.hp]}""")
   print(n,plan,out,flush=True)
   if plan=='relief':assert out[1],out
   assert out[0]==(plan not in ('alone','vanguard')),out
   assert not errors,errors
 b.close()
