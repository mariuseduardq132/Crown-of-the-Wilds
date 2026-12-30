from pathlib import Path
import http.server,threading,os
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 t=b.new_page(viewport=dict(width=1366,height=768))
 t.set_default_timeout(60000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 start_campaign(t);t.locator('.flag').first.click()
 t.click('#journalBtn');assert t.locator('.record').count()==24
 t.keyboard.press('Escape');t.click('.pin.active')
 t.wait_for_function('()=>ground&&keeps.naturalWidth&&art[0].naturalWidth&&woodland.naturalWidth')
 t.screenshot(path='/tmp/field17.png')
 t.evaluate('()=>{if(!marketSite)dispatchClick(nodes[state.origin])}')
 t.click('#tabs button:text-is("Recruit")');t.click('#shop button:has-text("Goblin")')
 t.evaluate('()=>{for(let j=0;j<430;j++)tick(.05)}')
 t.keyboard.press('Escape');t.click('#back')
 t.click('.pin.active')
 assert t.evaluate("""()=>{
 const check=(v,k)=>{if(!v)throw Error(k)}
 check(!team.length&&time===0&&!localStorage.getItem(keyOf('auto')),'exit')
 for(const [late,lost,stars] of [[true,true,1],[false,true,2],[true,false,2],[false,false,3]]){
  battle(0);ai=10000;state.villageLost=lost;time=state.deadline+Number(late);state.loss=99;visited.fill(true)
  nodes.forEach(a=>a.o=1);nodes.at(-1).o=0
  tick(0);check(!end,'neutral')
  nodes.at(-1).o=1;nodes.at(-1).rebuilding=true
  spawn(nodes[1],1).o=2
  tick(0);check(end&&victory&&missionScore()===stars,'stars '+time)
 }
 check(progress[0]===1&&medals[0].scores[0]===3,'progress')
 return true
 }""")
 t.reload();start_campaign(t);t.locator('.flag').first.click();t.click('#journalBtn')
 assert '★★★' in t.locator('.record').first.inner_text()
 assert not errors,errors
 print('PASS: campaign journal, restart, victory, time limits, persistence')
 t.keyboard.press('Escape')
 print('Round trip',t.evaluate(Path('tests/roundtrip.js').read_text()))
 print('Outcomes',t.evaluate(Path('tests/outcomes.js').read_text()))
 assert not errors,errors
