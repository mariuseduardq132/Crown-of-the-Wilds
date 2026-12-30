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
 import subprocess
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 ctx=b.new_context(service_workers='block',viewport=dict(width=852,height=393),is_mobile=True,has_touch=True)
 errors=[]
 ctx.on('page',lambda page:page.on('pageerror',lambda e: errors.append(str(e))))
 ctx.set_default_timeout(120000)
 url='http://127.0.0.1:%s/'%s.server_port
 t=ctx.new_page()
 def old(r):
  name=r.request.url[len(url):].split('?')[0] or 'index.html'
  if name=='index.html' or name.startswith(('css/','js/')):
   mime='text/html' if name.endswith('html') else 'text/css' if name.endswith('css') else 'application/javascript'
   r.fulfill(body=subprocess.check_output(['git','show','v0.33.7:'+name]),content_type=mime)
  else:r.continue_()
 t.route('**/*',old)
 t.goto(url)
 start_campaign(t, touch=True);t.locator('.flag').first.tap();t.tap('.pin.active')
 saved=t.evaluate("""()=>{
  finish(true)
  spendStar(2)
  battle(1)
  saveGame('I',true)
  levy(0);for(let n=0;n<100;n++)tick(.05)
  if(time<4||!team.length||!licensed(0,2))throw Error('fixture')
  return campaignStore.getItem(keyOf('I'))
 }""")
 assert saved
 t.close()
 t=ctx.new_page();t.goto(url)
 assert t.evaluate("progress[0]===1&&medals[0].scores[0]===3&&licensed(0,2)&&!campaignStore.getItem(keyOf('auto'))")
 assert saved==t.evaluate("campaignStore.getItem(keyOf('I'))")
 t.tap('nav [data-action=a1]');t.select_option('#gameLanguage','ro')
 assert t.inner_text('#start')=='Începe jocul'
 t.tap('[data-action=a6]');t.reload()
 assert t.inner_text('#start')=='Începe jocul'
 start_campaign(t, touch=True);t.locator('.flag').first.tap()
 if t.is_visible('#awakening'):t.click('#awakening .omit')
 print(t.evaluate("""()=>{
  battle(1)
  if(time||team.some(u=>u.o===1))throw Error('mid-mission resumed')
  const limit=state.deadline
  const v=nodes.find(a=>!a.tower&&!a.castle)
  nodes.forEach(a=>a.o=1)
  time=limit
  if(missionScore()!==3||!starGuide().includes('Fără')||limit!==state.deadline)throw Error('deadline')
  ruin(v,{o:2});v.o=1
  if(missionScore()!==2)throw Error('village')
  time+=1
  if(missionScore()!==1)throw Error('late')
  exitBattle(true);battle(1)
  time=limit+1
  if(missionScore()!==2)throw Error('restart')
  restore(JSON.parse(campaignStore.getItem(keyOf('I'))))
  if(level!==1||!licensed(0,2)||medals[0].scores[0]!==3)throw Error('old save')
  return [level,time,starGuide()]
 }"""))
 t.tap('#clockBar')
 assert 'Fără' in t.inner_text('#missionName')
 t.select_option('#gameLanguage','en')
 assert 'No village lost' in t.inner_text('#missionName')
 assert not errors,errors
 print('PASS 0.33.7 upgrade, old save, purchases with stars, restart, objectives and language')
