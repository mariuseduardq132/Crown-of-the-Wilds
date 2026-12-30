"""Actual browser entry point. Run with Python Playwright: chromium|webkit."""
import http.server, os, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(ROOT))
 def log_message(self,*args):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
threading.Thread(target=s.serve_forever,daemon=True).start()
out=os.environ.get('MENU_MOTION_SCREENSHOTS')
if out:Path(out).mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 engine=sys.argv[1] if len(sys.argv)>1 else 'webkit'
 args={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if engine=='chromium' and os.environ.get('CHROMIUM_PATH') else {}
 b=getattr(p,engine).launch(**args)
 for width,height,touch in [(1366,768,False),(852,393,True)]:
  ctx=b.new_context(viewport={'width':width,'height':height},has_touch=touch,is_mobile=touch,reduced_motion='no-preference')
  page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(f'http://127.0.0.1:{s.server_port}/')
  page.wait_for_function("document.documentElement.classList.contains('menuMotionHigh')")
  def computed(selector,pseudo=None):
   return page.evaluate("(a)=>{const c=getComputedStyle(document.querySelector(a[0]),a[1]);return [c.animationName,c.opacity,c.pointerEvents]}",[selector,pseudo])
  page.locator('#start').evaluate('(e)=>e.click()')
  if page.is_visible('#playerWelcome'):page.locator('#playerSkipName').evaluate('(e)=>e.click()')
  assert page.is_visible('#campaigns') and not page.is_visible('#home')
  assert computed('#campaigns','::after')[0]=='menuRadiance'
  assert computed('#campaigns','::after')[2]=='none'
  page.wait_for_timeout(150)
  if out:page.screenshot(path=str(Path(out)/f'{width}-high.png'),animations='allow')
  # An immediate click during the decorative sweep must open settings.
  page.locator('#campaigns .bar button').last.evaluate('(e)=>e.click()')
  assert page.is_visible('#options')
  page.locator('#quality').select_option('Medium')
  assert computed('#campaigns','::after')[0]=='none'
  assert computed('#options')[0]=='menuReveal'
  page.locator('#quality').select_option('Low')
  assert computed('#options')[0]=='none',(width,computed('#options'),page.evaluate('document.documentElement.className'))
  page.locator('#quality').select_option('High')
  page.locator('#menuMotion').select_option('off')
  assert computed('#campaigns','::after')[0]=='none'
  page.locator('#menuMotion').select_option('system')
  page.emulate_media(reduced_motion='reduce')
  page.wait_for_function("!document.documentElement.classList.contains('menuMotionHigh')")
  assert computed('#options')[0]=='none',(width,computed('#options'),page.evaluate('document.documentElement.className'))
  assert not errors,errors
  ctx.close()
 b.close()
print('Menu motion desktop and touch QA passed')
