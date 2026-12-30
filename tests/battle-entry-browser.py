"""Fresh battlefield clock and fair starting gold, actual browser runtime."""
from pathlib import Path
import http.server, threading, functools, os
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 opts={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 b=pw.chromium.launch(**opts);p=b.new_page(viewport={'width':1366,'height':768},service_workers='block');errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
 p.goto(f'http://127.0.0.1:{s.server_port}/');start_campaign(p);p.locator('.flag').first.click();p.locator('.pin.active').click()
 assert p.locator('#awakening').is_visible();p.wait_for_timeout(350);assert p.locator('#game').is_hidden()
 p.evaluate('''()=>{const original=begin;window.entries=[];begin=(saved=false)=>{original(saved);entries.push({run,time,gold:stock[0],foe:state.foe})}}''')
 p.locator('#awakening .omit').click();p.wait_for_function('ground&&keeps.naturalWidth');assert p.evaluate('entries[0].run&&entries[0].time===0&&entries[0].gold===100&&entries[0].foe===100')
 before=p.evaluate('time');p.wait_for_function(f'time>{before+.2}');assert p.evaluate('stock[0]>100&&team.every(u=>u.o!==1)')
 p.click('#pause');before=p.evaluate('time');p.wait_for_timeout(400);assert p.evaluate('time')==before;p.click('#pause');p.wait_for_function(f'time>{before+.1}')
 p.evaluate('options.showModal()');before=p.evaluate('time');p.wait_for_timeout(400);assert p.evaluate('time')==before;p.evaluate('options.close()');p.wait_for_function(f'time>{before+.1}')
 p.evaluate('showBook("Saves")');before=p.evaluate('time');p.wait_for_timeout(400);assert p.evaluate('time')==before;p.evaluate('book.close()')
 first_ai=p.evaluate('ai');p.evaluate('rate=16');p.wait_for_function(f'time>{first_ai+.1}&&ai>{first_ai}');assert p.evaluate('team.some(u=>u.o>1)&&!team.some(u=>u.o===1)');p.evaluate('rate=1')
 result=p.evaluate('''()=>{const setup=(f,j)=>{session='Story';faction=f;route=[f,...Array.from({length:24},(_,n)=>campaignEnemy(n,f))];battle(j,-1,false,true)};
 const check=(v,m)=>{if(!v)throw Error(m)};let fronts=0;
 for(let f=0;f<4;f++)for(let j=0;j<12;j++){setup(f,j);check(time===0&&run&&stock[0]===100&&state.foe===100&&Object.values(state.realms||{}).every(r=>r.foe===100),'story wallet '+JSON.stringify([f,j,level,time,run,stock,state.foe,state.realms]));if(state.realms)fronts++;if(j<3){const before=team.length;levy(0);check(team.length>before&&stock[0]===0,'first affordable squad '+[f,j])}}
 check(fronts>0,'multi-front');setup(0,0);state.foe=321;stock[0]=234;time=37;run=false;let saved=JSON.parse(JSON.stringify(capture()));restore(saved);check(time===37&&!run&&stock[0]===234&&state.foe===321,'restore legacy stopped');run=true;saved=JSON.parse(JSON.stringify(capture()));restore(saved);check(time===37&&run&&stock[0]===234&&state.foe===321,'restore active');
 setup(0,0);const a=nodes.find(a=>a.o>1);state.treasuryReward=true;captureBonus(a,1);check(stock[0]===160&&!state.treasuryReward,'treasury defer');captureBonus(a,1);check(stock[0]===160,'treasury once');
 session='Custom Battle';custom={land:0,count:3,house:0,rich:1};route=Array(15).fill(1);battle(0);check(run&&stock[0]===100&&nodes.filter(a=>a.command).length===3&&nodes.filter(a=>a.command).every(a=>a.wallet===100),'custom three wallets');
 session='Skirmish';custom={land:0,count:1,house:0,rich:1};battle(0);check(stock[0]===100&&state.foe===100&&run,'skirmish');
 session='Survival';battle(0);check(stock[0]===100&&state.foe===100&&run,'survival');
 run=false;return {fronts,story:48,standardGold:100};}''')
 print('PASS',result,'prologue, auto-clock, pause/options/saves, recruit and saved values',flush=True)
 assert not errors,errors;b.close()
