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
 t.wait_for_function('ground&&keeps.naturalWidth')
 t.evaluate('draw()')
 t.locator('#game').screenshot(path='/tmp/realm12.png')
 assert t.evaluate("""()=>{
 window.earlier=JSON.parse(JSON.stringify(capture()))
 if(available(2))return false
 visited.fill(true);time=260;state.loss=5;report();if(balance(0)!==1)return false
 time=210;report();if(balance(0)!==2)return false
 state.loss=0;report();report();return balance(0)===3
 }""")
 assert t.evaluate("""()=>{
 const save=earlier,old=nodes[1].x
 delete save.worldWidth;delete save.medals
 for(const a of save.nodes){a.x*=.75;a.y*=.75}
 restore(save);dispatchClick(nodes[1])
 return inspectedSite===nodes[1]&&Math.abs(nodes[1].x-old)<.001&&balance(0)===3&&journal[0].stars===3
 }""")
 t.reload();start_campaign(t);t.locator('.flag').first.click()
 assert t.locator('.pin em').first.inner_text()=='★★★'
 t.click('#openGuildBtn')
 t.screenshot(path='/tmp/guild12.png')
 t.locator('#guildList button').nth(2).click()
 assert t.evaluate('balance(0)===1&&licensed(0,2)&&!licensed(1,2)')
 t.reload();start_campaign(t);t.locator('.flag').first.click();t.click('.active')
 t.evaluate('()=>{if(!marketSite)dispatchClick(nodes[state.origin])}')
 t.click('#tabs button:text-is("Recruit")');t.click('#shop button:has-text("Crown Wolf")')
 assert t.evaluate("balance(0)===1&&team.length===squadCaps[2]&&team[0].nation===0")
 t.evaluate("session='Sandbox';battle(0);recruit(1);dispatchClick(nodes[1]);run=false;for(let i=0;i<2000&&nodes[1].n>nodes[1].cap*.42;i++)tick(.05);draw()")
 assert t.evaluate('nodes[1].n>0&&nodes[1].pressure>0')
 t.locator('#game').screenshot(path='/tmp/siege12.png')
 t.evaluate("for(let i=0;i<500&&!nodes[1].rebuilding;i++)tick(.05);for(let i=0;i<110;i++)tick(.05);draw()")
 assert t.evaluate('nodes[1].rebuilding&&defenders(nodes[1]).length>0')
 t.locator('#game').screenshot(path='/tmp/repair12.png')
 assert t.evaluate("""()=>{
 const a=nodes[1],before=a.n,list=defenders(a)
 for(const u of list)u.inside=-1
 rebuild(.05);if(a.n!==before)return false
 list.forEach(u=>enter(u,a))
 for(let i=0;i<200;i++)rebuild(.05)
 return a.n===a.cap&&!a.rebuilding
 }""")
 t.evaluate("session='Sandbox';battle(0);run=false;draw()")
 t.click('#tabs button:text-is("Build")');t.click('#shop button:has-text("Fortify")')
 assert t.evaluate('nodes[0].cap===96&&nodes[0].n===96')
 assert not errors,errors
 print('Stars, shop, reload, siege and repairs OK')
