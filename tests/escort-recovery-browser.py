"""Manual statistical check. Native RNG, real reload then replays of each saved contact."""
from pathlib import Path
import http.server, threading, functools, os
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 opts={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 b=pw.chromium.launch(**opts)
 p=b.new_page(viewport={'width':852,'height':393},has_touch=True,service_workers='block')
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.add_init_script("localStorage.setItem('wilds.lang','ro');localStorage.setItem('wilds.volume','0')")
 results=[]
 for n in range(4):
  p.goto(f'http://127.0.0.1:{s.server_port}/')
  p.evaluate("()=>{progress.fill(6,0,4);difficulty.selectedIndex=1}")
  start_campaign(p, touch=True);p.locator('.flag').nth(n).tap();p.tap('#escortChallengeBtn')
  p.wait_for_function('ground&&convoyArt.naturalWidth===450')
  p.tap('#escortOrder')
  saved=p.evaluate("""()=>{
   for(let i=0;i<1000&&!end&&state.challenge.status!=='contested';i++)tick(.05)
   if(end||state.challenge.status!=='contested')throw Error('no contact')
   for(let i=0;i<10;i++)tick(.05)
   saveGame('I',true);return time
  }""")
  p.reload();p.tap('[data-action="a3"]');p.locator('#choices button').nth(1).tap()
  p.wait_for_function("!game.hidden&&state.challenge?.kind==='escort'")
  p.wait_for_timeout(750)
  elapsed=p.evaluate('time')-saved
  p.tap('#escortCover')
  live=p.evaluate("""()=>{for(let j=0;j<3001&&!end;j++)tick(.05);return [end,victory,time,state.challenge.hp]}""")
  assert live[0],live
  print(n,'live',elapsed,live,flush=True)
  batch=p.evaluate("""()=>{
   const raw=campaignStore.getItem(keyOf('I'))
   return Array.from({length:10},(_,i)=>{
    restore(JSON.parse(raw))
    if(!run||paused||state.challenge.status!=='contested')throw Error('unexpected restore')
    for(let j=0;j<i*4;j++)tick(.05)
    sendConvoyCover()
    for(let j=0;j<3001&&!end;j++)tick(.05)
    if(!end)throw Error('no decision')
    return [i*.2,Number(victory),Math.round(time),Math.round(state.challenge.hp)]
   })
  }""")
  print(n,'replays',batch,flush=True)
  results.append(sum(row[1] for row in batch))
  assert not errors,errors
 print('Wins out of 10 per nation:',results)
 assert min(results)>=6 and sum(results)>=30,results
 b.close()
