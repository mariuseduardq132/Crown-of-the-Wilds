"""Reproduce the exact published .24 -> .25 worker change with the full asset set."""
import http.server, threading, subprocess, re, json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
old='687487f0bcb3bb50620c81aa210c5b910766d233'
old_files={name:subprocess.check_output(['git','show',old+':'+name],cwd=ROOT) for name in ('sw.js','mobile/version.js')}
new_files={name:(ROOT/name).read_bytes() for name in old_files}
stage='old'; requests=[]
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(ROOT))
 def log_message(self,*a):pass
 def do_GET(self):
  path=self.path.split('?')[0].lstrip('/')
  requests.append((stage,path))
  if path in old_files:
   data=(old_files if stage=='old' else new_files)[path]
   self.send_response(200);self.send_header('Content-Type','application/javascript');self.send_header('Cache-Control','no-store');self.send_header('Content-Length',str(len(data)));self.end_headers();self.wfile.write(data);return
  return super().do_GET()
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
engine=sys.argv[1]
with sync_playwright() as pw:
 b=getattr(pw,engine).launch()
 ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
 t=ctx.new_page()
 ctx.on('serviceworker',lambda w:print('worker',w.url,flush=True))
 t.on('console',lambda m:print('console',m.type,m.text,flush=True) if m.type in ('error','warning') else None)
 t.on('pageerror',lambda e:print('PAGE ERROR',e,flush=True))
 t.goto(url,wait_until='domcontentloaded')
 t.wait_for_function("() => navigator.serviceWorker.controller && document.body.innerText.includes('Offline ready')",timeout=120000)
 assert '0.33.24' in t.locator('#home').inner_text()
 t.evaluate("localStorage.setItem('save-test','kept')")
 stage='new';requests.clear()
 t.locator('#home small[role=button]').click()
 try:
  t.wait_for_function("()=>document.body.innerText.includes('Offline ready · v0.33.25')",timeout=120000)
 except:
  print('status',t.locator('#home small[role=button]').inner_text(),flush=True)
  print('requested',requests,flush=True)
  raise
 assert t.evaluate("localStorage.getItem('save-test')")=='kept'
 asset_gets=[p for s,p in requests if p.startswith('assets/')]
 assert not asset_gets,asset_gets
 ctx.set_offline(True)
 t.reload(wait_until='domcontentloaded')
 assert '0.33.25' in t.locator('#home').inner_text()
 t.locator('#start').click()
 assert t.locator('#campaigns').is_visible()
 print('PASS exact 0.33.24 -> 0.33.25',engine,'offline save preserved; no unchanged asset downloads',flush=True)
 b.close()
