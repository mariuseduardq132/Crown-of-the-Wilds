from pathlib import Path
import http.server, threading, tempfile, hashlib, json
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 out=Path(tmp)
 requests=[]
 class Server(http.server.SimpleHTTPRequestHandler):
  def __init__(self,*args):super().__init__(*args,directory=tmp)
  def log_message(self,*a):pass
  def do_GET(self):
   requests.append(self.path)
   super().do_GET()
 def release(v):
  (out/'index.html').write_text('<div id="home">'+v+'</div><script src="version.js"></script><script src="install.js"></script>')
  (out/'version.js').write_text('window.CROWN_BUILD_VERSION='+json.dumps(v))
  (out/'install.js').write_bytes((ROOT/'mobile/install.js').read_bytes())
  (out/'same-art.txt').write_text('unchanged asset')
  files=['index.html','install.js','version.js','same-art.txt']
  hashes={p:hashlib.sha256((out/p).read_bytes()).hexdigest() for p in files}
  (out/'sw.js').write_text('const version="wilds-'+v+'",files='+json.dumps(files)+',hashes='+json.dumps(hashes)+';\n'+(ROOT/'mobile/sw.js').read_text())
 release('one')
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 browser=pw.webkit.launch()
 ctx=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 t=ctx.new_page()
 t.goto('http://127.0.0.1:%s/'%server.server_port)
 t.wait_for_function('!!navigator.serviceWorker.controller',timeout=30000)
 t.evaluate("localStorage.setItem('save-test','kept');home.hidden=true")
 release('two');requests.clear()
 t.evaluate("navigator.serviceWorker.ready.then(r=>new Promise((resolve,reject)=>{navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(true),{once:true});r.update().catch(reject)}))")
 assert '/same-art.txt' not in requests,requests
 assert t.evaluate("home.hidden")
 t.evaluate("home.hidden=false")
 t.wait_for_function("document.querySelector('#home').textContent.startsWith('two')")
 assert t.evaluate("localStorage.getItem('save-test')")=='kept'
 ctx.set_offline(True)
 t.reload()
 assert t.locator('#home').inner_text().startswith('two')
 print('PASS WebKit offline, differential update, safe menu reload and save preservation')
 browser.close()
