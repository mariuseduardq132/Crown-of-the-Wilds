"""Check the actual campaign picker with a clean browser profile."""
import http.server,threading,sys
from pathlib import Path
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0), Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
engine=sys.argv[1]
Path('proof').mkdir(exist_ok=True)
with sync_playwright() as pw:
 browser=getattr(pw,engine).launch()
 for w,h in [(320,720),(390,844),(844,390),(1366,768)]:
  page=browser.new_page(viewport={'width':w,'height':h},is_mobile=w<1000,has_touch=w<1000,service_workers='block',reduced_motion='reduce')
  page.goto(f'http://127.0.0.1:{server.server_port}/')
  start_campaign(page)
  page.locator('.flag').first.wait_for()
  page.evaluate('document.fonts.ready')
  for phase in ['after','before']:
   if phase=='before':page.add_style_tag(content='#flags {padding-top:0!important}')
   page.screenshot(path=f'proof/{engine}-{w}-{phase}.png',animations='disabled')
   data=page.evaluate("""()=>{
    const rotated=matchMedia("(pointer:coarse) and (orientation:portrait)").matches;const panel=document.querySelector('#flags'),box=panel.getBoundingClientRect()
    const cards=[...panel.querySelectorAll('.flag')].filter(el=>el.offsetWidth)
    return {gap:Math.min(...cards.map(el=>(rotated?box.right-el.getBoundingClientRect().right:el.getBoundingClientRect().top-box.top)))-parseFloat(getComputedStyle(panel).borderTopWidth),count:cards.length,inside:cards.every(el=>{const r=el.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1}),name:cards[0].textContent.includes('Kingdom of Dawn')}
   }""")
   print(engine,w,phase,data,flush=True)
   if phase=="after":assert data["count"]==4 and data['inside'] and data['name']
   if phase=='after':assert data['gap']>=4.5
  page.close()
 browser.close()
server.shutdown()
