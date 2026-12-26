from pathlib import Path
import http.server, threading, tempfile, shutil, hashlib, json
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=tmp)
 def log_message(self,*a):pass
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
 out=Path(tmp)
 for name in ['js/desktop.js','mobile/install.js']:
  shutil.copy(root/name,out)
 def release(v):
  (out/'index.html').write_text(f'<div id=home>{v}</div><dialog id=options><h2></h2></dialog><input id=difficulty><input id=fog><input id=adaptive><script src="desktop.js"></script><script src="install.js"></script>')
  files=["index.html","install.js","desktop.js"]
  hashes={name:hashlib.sha256((out/name).read_bytes()).hexdigest() for name in files}
  (out/'sw.js').write_text('const version="wilds-'+v+'",files='+json.dumps(files)+',hashes='+json.dumps(hashes)+';\n'+(root/'mobile/sw.js').read_text())
 release('one')
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
 threading.Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%s/'%server.server_port
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 t=b.new_page(service_workers='block')
 t.add_init_script("""window.crownDesktop={onUpdate:f=>window.notify=f,call:async action=>{window.action=action;return {installed:true,status:'current',version:'1',repo:'a/b'}}}""")
 t.goto(url)
 assert not t.is_visible('#updater')
 t.evaluate("notify({status:'downloading',next:'2',percent:5,total:500,bytes:25,speed:30})")
 assert t.is_visible('#updater progress')
 t.get_by_text('Later').click()
 t.evaluate("notify({status:'ready'})")
 assert not t.is_visible('#updater')
 t.reload()
 t.evaluate("home.hidden=true;notify({status:'ready',next:'2'})")
 assert not t.is_visible('#updater')
 t.evaluate("home.hidden=false")
 t.click('[data-id=install]',timeout=3000)
 assert t.evaluate('action')=='install'
 t.close()
 t=b.new_page()
 t.goto(url)
 t.wait_for_function('!!navigator.serviceWorker.controller')
 t.evaluate("localStorage.setItem('test','kept');home.hidden=true")
 release('two')
 t.evaluate("navigator.serviceWorker.ready.then(r=>new Promise(resolve=>{navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(true));r.update()}))")
 assert t.evaluate("home.hidden")
 with t.expect_navigation(timeout=5000):t.evaluate("home.hidden=false")
 assert t.inner_text('#home').startswith('two')
 assert t.evaluate("localStorage.test==='kept'")
 t.context.set_offline(True)
 t.reload()
 assert t.inner_text('#home').startswith('two')
 print('Desktop prompt and web upgrade OK')
