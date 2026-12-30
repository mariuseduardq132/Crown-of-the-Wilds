"""Native RNG, ordinary controls and accelerated simulation between actions."""
from pathlib import Path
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
 p=b.new_page(viewport={'width':852,'height':393},has_touch=True,service_workers='block')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("localStorage.setItem('wilds.volume','0');localStorage.setItem('wilds.lang','ro');for(let i=0;i<4;i++)localStorage.setItem('wilds.quest'+i,'6')")
 for n in range(4):
  p.goto(f'http://127.0.0.1:{s.server_port}/')
  start_campaign(p, touch=True);p.locator('.flag').nth(n).tap()
  for mode in [1,0]:
   p.evaluate('m=>difficulty.selectedIndex=m',mode)
   p.tap('#emberChallengeBtn')
   p.wait_for_function("ground&&state.challenge?.kind==='ember'")
   if mode:
    p.tap('#emberSend')
    out=p.evaluate("""()=>{for(let i=0;i<1850&&!end;i++)tick(.05);return [end,victory,state.challenge.seals]}""")
    print(n,'unshielded',out,flush=True)
    assert out==[True,False,0],out
    p.tap('#go')
   p.tap('#emberSend')
   targets=[]
   for i in range(2):
    target=p.evaluate("""i=>{for(let j=0;j<1100&&!end&&(state.challenge.phase!==2||state.challenge.round!==i);j++)tick(.05)
     ui();return state.challenge.target}""",i)
    targets.append(target)
    assert target in (0,1)
    p.wait_for_timeout(450)
    if mode or i:p.tap('#emberRight' if target else '#emberLeft')
   p.evaluate("()=>{for(let i=0;i<200&&state.challenge.phase===2&&!end;i++)tick(.05);ui()}")
   p.tap('#emberLeft' if not mode else '#emberRight')
   p.evaluate("()=>{for(let i=0;i<100&&state.challenge.phase===3&&!end;i++)tick(.05);ui()}")
   p.tap('#emberRight')
   out=p.evaluate("""()=>{
    const start=performance.now()
    for(let i=0;i<20;i++)draw()
    const drawMs=(performance.now()-start)/20
    for(let i=0;i<1800&&!end;i++)tick(.05)
    return [end,victory,time,drawMs,state.challenge.seals]
   }""")
   print(n,mode,targets,out,errors,flush=True)
   assert out[:2]==[True,True] and not errors
   p.tap('#go')
 b.close()
