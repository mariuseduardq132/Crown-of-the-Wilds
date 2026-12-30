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
 t.set_default_timeout(60000)
 t.goto(url+'index.html')
 start_campaign(t);t.locator('.flag').first.click()
 t.click('#courtBtn')
 assert t.locator('#courtCards button:enabled').count()==0
 t.click('#court form button')
 t.evaluate('medals[0].scores.fill(3);remember(0);showWorld(0)')
 t.click('#courtBtn')
 t.wait_for_timeout(650)
 t.screenshot(path='/tmp/court14.png')
 for i in range(6):t.locator('#courtCards button').nth(i).click()
 assert t.evaluate('balance(0)===21&&balance(1)===0&&validMedals(medals)')
 t.click('#court form button')
 t.click('#openGuildBtn')
 for i in range(2,7):t.locator('#guildList button').nth(i).click()
 assert t.evaluate('balance(0)===0&&validMedals(medals)')
 t.reload();start_campaign(t);t.locator('.flag').first.click()
 t.set_viewport_size(dict(width=390,height=844))
 t.click('#courtBtn')
 assert t.evaluate('balance(0)===0&&decree(5)&&court.scrollWidth<=court.clientWidth+1')
 t.click('#court form button');t.set_viewport_size(dict(width=1440,height=900));t.click('.active')
 t.wait_for_function('ground&&stoneBridge.naturalWidth&&crags.naturalWidth&&keeps.naturalWidth')
 print(t.evaluate("""()=>{
 const ok=(v,k)=>{if(!v)throw Error(k)}
 ok(stock[0]>=100&&stock[0]<160&&state.treasuryReward===true,'gold')
 const base=nodes[0],b=nodes[1],income=yieldAt(base,0)
 recruit(1);run=false;ok(team[0].max===11,'armor')
 const fixed=Math.random;Math.random=()=>.95
 const power=damageOf(team[0],b)
 const save=JSON.parse(JSON.stringify(capture()))
 const all=medals[0].edicts;medals[0].edicts=[]
 ok(Math.abs(income/yieldAt(base,0)-1.15)<.001,'trade')
 ok(Math.abs(power/damageOf(team[0],b)-1.12)<.001,'damage')
 Math.random=fixed;restore(save);run=false
 ok(balance(0)===0&&decree(1),'import')
 const u=team[0],a=nodes[1];u.x=a.x+31;u.y=a.y;u.cd=0;field=[u]
 besiege(u,a,.05);ok(a.pressure>0,'contact')
 rebuild(.05);ok(Math.abs(a.cap-a.n-a.cap*.05/4.5)<.001,'siege rate')
 enter(u,nodes[0]);Object.assign(nodes[0],{rebuilding:true,n:1})
 rebuild(1);ok(Math.abs(nodes[0].n-1-47*1.3/12)<.01,'repair rate')
 session='Skirmish';route=Array(15).fill(3);battle(0);state.foe=143
 commander();ok(!team.length&&state.foe===143,'partial squad')
 state.foe=144;commander()
 ok(team.length===16&&new Set(team.map(v=>v.squad)).size===1&&team.every(v=>v.initialSize===16&&sheltered(v)),'reserve')
 time=state.nextRaid;commander()
 ok(team.every(v=>!sheltered(v)&&v.title==='Goblin Rogue'&&v.company===team[0].company),'goblin raid')
 run=false;return team.length+' enemies, all decrees and wallet OK'
 }"""))
 t.wait_for_function('ground&&art[3].naturalWidth')
 t.evaluate('for(let j=0;j<90;j++)tick(.05);run=false;zoomBy(1.45,nodes[1].x,nodes[1].y);draw()')
 t.locator('#game').screenshot(path='/tmp/raid14.png')
 t.evaluate("session='Sandbox';battle(0);recruit(1);dispatchClick(nodes[1]);for(let i=0;i<1400&&nodes[1].n>nodes[1].cap*.61;i++)tick(.05);run=false;zoomBy(2,nodes[1].x,nodes[1].y);draw()")
 t.locator('#game').screenshot(path='/tmp/walls14.png')
 t.add_script_tag(path='tests/base-fixture.js')
 print(t.evaluate(Path('tests/siege.js').read_text()))
 print(t.evaluate("""()=>{
 const counts=[]
 for(let n=0;n<8;n++){
 session='Custom Battle';custom={land:n,count:1,house:0,rich:1};route=Array(15).fill(n);battle(0)
 const base=nodes.find(a=>a.command)
 for(let r=0;r<3;r++){
 state.foe=999
 const group=raiseCompany(base,n,r)
 if(group.length!==realmCaps[r]||new Set(group.map(v=>v.squad)).size!==1||group.some(v=>v.initialSize!==realmCaps[r]))throw Error('realm squad')
 counts.push(group.length)
 }
 }
 session='Survival';battle(0);state.foe=999;state.nextWave=0;tick(.05)
 if(team.length!==16||new Set(team.map(v=>v.squad)).size!==1)throw Error('wave')
 return counts.length+' squads, plus wave OK'
 }"""))
 print(errors);assert not errors
