from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
from pathlib import Path
import http.server,threading,os
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.HTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 t=b.new_page(viewport=dict(width=1440,height=900))
 errors=[]
 t.on('pageerror',lambda e:print(e) or errors.append(str(e)))
 t.goto(url);start_campaign(t);t.locator('.flag').first.click();t.click('.active')
 t.wait_for_function('nationals.naturalWidth&&ground')
 assert t.evaluate('!fog.checked&&nodes.every(seen)&&!visited[1]')
 t.locator('#game').screenshot(path='/tmp/humans.png')
 t.evaluate("session='Sandbox';faction=1;custom={rich:1,land:0,count:1,house:0};route=Array(15).fill(0);battle(0);draw()")
 t.locator('#game').screenshot(path='/tmp/elves.png')
 t.evaluate('()=>{if(!marketSite)dispatchClick(nodes[state.origin])}')
 t.click('#shop button:has-text("Elf Archer")')
 t.evaluate('dispatchClick(nodes[3]);for(let i=0;i<1200;i++)tick(.05);run=false;draw()')
 assert t.evaluate('nodes[3].o===1&&ground!==fadingGround')
 assert t.evaluate('nodes[3].o===1&&fadingGround!==null')
 t.evaluate('for(let i=0;i<60;i++)tick(.05);draw()')
 t.locator('#game').screenshot(path='/tmp/frost.png')
 assert t.evaluate('!fadingGround&&landAt(nodes[3].x,nodes[3].y)===1')
 print(errors);assert not errors
