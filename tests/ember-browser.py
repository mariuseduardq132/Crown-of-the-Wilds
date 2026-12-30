"""Clean offline profiles, real atlas and ritual input, deterministic battle ticks."""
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
 proof=os.environ.get('EMBER_PROOF')
 for W,H,touch,lang in [(1366,768,False,'en'),(852,393,True,'ro'),(390,844,True,'en')]:
  p=b.new_page(viewport={'width':W,'height':H},has_touch=touch,is_mobile=touch,service_workers='block')
  p.set_default_timeout(20000)
  if touch:p.emulate_media(reduced_motion='reduce')
  install_clock(p)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.add_init_script("localStorage.setItem('wilds.lang','"+lang+"');localStorage.setItem('wilds.volume','0');for(let i=0;i<4;i++)localStorage.setItem('wilds.quest'+i,'6')")
  url=f'http://127.0.0.1:{s.server_port}/'
  def use(selector,i=0):
   target=p.locator(selector).nth(i)
   target.tap() if touch else target.click()
  def snap(key):
   if proof:p.screenshot(path=f'{proof}/{W}-{key}.png')
  def advance(condition):
   out=p.evaluate("""()=>{for(let i=0;i<1850&&!end&&!($COND);i++)step()
    ui();draw();return [end,victory,time,state.challenge,objective.textContent,objective.scrollWidth-objective.clientWidth]}""".replace('$COND',condition))
   print(W,n,out,errors,flush=True)
   assert out[-1]<=1 and not errors
   return out
  def restore():
   old=p.evaluate("""()=>{const data=JSON.stringify(capture())
    for(const bad of [{phase:9},{target:5},{seals:-1},{boon:8},{due:time+12},{dest:0},{hp:0},{until:900}]){
     let d=JSON.parse(data);Object.assign(d.state.challenge,bad)
     try{validateSave(d)}catch{continue}
     throw Error('bad trial accepted '+JSON.stringify(bad))
    }
    saveGame('I',true);return [snapshot(),stream]}""")
   p.reload();use('[data-action="a3"]');use('#choices button',1)
   p.wait_for_function("!game.hidden&&state.challenge?.kind==='ember'")
   assert p.evaluate("snapshot()")==old[0]
   p.evaluate('s=>window.stream=s',old[1])
  for n in range(4):
   p.goto(url);p.evaluate("difficulty.selectedIndex=1")
   p.evaluate("quality.value='"+('Low' if touch else 'High')+"'")
   start_campaign(p, touch=touch);use('.flag',n)
   before=p.evaluate('JSON.stringify([progress,medals,sideScores(faction)])')
   if not n:snap('atlas')
   use('#emberChallengeBtn')
   p.wait_for_function("ground&&state.challenge?.kind==='ember'")
   if not n:
    snap('ward')
    assert advance('false')[:2]==[True,False]
    use('#go')
   use('#emberSend')
   for i in range(2):
    out=advance('state.challenge.phase===2&&state.challenge.round==='+str(i))
    assert not out[0]
    if not n and not i:
     snap('warning');restore()
    use('#emberRight' if out[3]['target'] else '#emberLeft')
   assert not advance('state.challenge.phase===3')[0]
   if not n:snap('rest');restore()
   use('#emberLeft' if n%2 else '#emberRight')
   assert not advance('state.challenge.phase===4')[0]
   if not n:snap('drain');restore()
   use('#emberRight')
   assert advance('false')[:2]==[True,True]
   assert p.evaluate('JSON.stringify([progress,medals,sideScores(faction)])')==before
   use('#go')
   assert '✓' in p.locator('#emberChallengeBtn').inner_text()
  p.close()
 b.close()
