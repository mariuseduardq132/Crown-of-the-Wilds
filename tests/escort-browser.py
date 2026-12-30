"""Clean offline profiles, real atlas and guard input, deterministic battle ticks."""
from pathlib import Path
from escort_clock import install_clock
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
 proof=os.environ.get('ESCORT_PROOF')
 for W,H,touch,lang in [(1366,768,False,'en'),(852,393,True,'ro'),(390,844,True,'en')]:
  p=b.new_page(viewport={'width':W,'height':H},has_touch=touch,is_mobile=touch,service_workers='block')
  p.set_default_timeout(7500)
  install_clock(p)
  errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.add_init_script("localStorage.setItem('wilds.lang','"+lang+"');localStorage.setItem('wilds.volume','0');for(let i=0;i<4;i++)localStorage.setItem('wilds.quest'+i,'6')")
  url=f'http://127.0.0.1:{s.server_port}/'
  def use(selector,i=0):
   target=p.locator(selector).nth(i)
   target.tap() if touch else target.click()
  def snap(key):
   if proof:p.screenshot(path=f'{proof}/{W}-{key}.png')
  for nation in range(4):
   p.goto(url)
   # Test-only campaign eligibility, without granting DLC or altering saves.
   p.evaluate("()=>{difficulty.selectedIndex=1}")
   start_campaign(p, touch=touch);use('.flag',nation)
   p.wait_for_selector('#escortChallengeBtn')
   if nation==0:
    p.wait_for_timeout(400);snap('atlas')
   before=p.evaluate('JSON.stringify([progress,medals,sideScores(faction)])')
   use('#escortChallengeBtn')
   p.wait_for_function("ground&&convoyArt?.naturalWidth===450&&state.challenge?.kind==='escort'")
   p.evaluate('stream=31')
   if nation==0:
    snap('start')
    p.evaluate("()=>{for(let i=0;i<3001&&!end;i++)step();if(!end||victory||state.challenge.progress!==0)throw Error('idle result')}")
    use('#go');p.evaluate('stream=31')
   assert p.evaluate('faction')==nation
   use('#escortOrder')
   data=p.evaluate("""()=>{

    for(let i=0;i<60&&!end&&state.challenge.progress<2;i++)step()
    draw()
    const q=state.challenge
    if(!team.some(u=>u.o===1&&!sheltered(u))||stock[0]>=100||!q.progress||q.status!=='moving')throw Error('convoy not moving '+q.status)
    const saved=JSON.stringify(capture()),pos=escortPosition(q)
    const checkBad=mutate=>{
     const d=JSON.parse(saved);mutate(d.state.challenge)
     try{validateSave(d)}catch{return}
     throw Error('accepted invalid convoy')
    }
    for(const change of [c=>c.hp=-1,c=>c.hp=65,c=>c.progress=600,c=>c.route.reverse(),c=>c.dest=c.keep,c=>c.status='bogus',c=>c.until=999])checkBad(change)
    restore(JSON.parse(saved))
    const restored=state.challenge,r=objective.getBoundingClientRect()
    if(restored.hp!==q.hp||restored.progress!==q.progress||dist(pos,escortPosition(restored))>.001)throw Error('restore drift')
    if(objective.scrollWidth>objective.clientWidth+1||r.x<0||r.right>innerWidth)throw Error('cropped objective '+objective.textContent)
    return [restored.keep,restored.dest,restored.progress,objective.textContent]
   }""")
   p.wait_for_function('ground&&convoyArt.naturalWidth===450')
   p.evaluate('draw()')
   snap('road'+str(nation))
   contact=p.evaluate("""()=>{
    const q=state.challenge
    for(let i=0;i<1500&&!end&&q.status!=='contested';i++)step()
    if(end||q.status!=='contested'||q.hp>=q.max)throw Error('no live contest')
    for(let i=0;i<10;i++)step()
    ui();draw()
    return [q.hp,q.progress,team.length]
   }""")
   snap('blocked'+str(nation))
   if nation==0:
    snapshot,stream=p.evaluate("()=>[snapshot(),stream]")
    p.evaluate("saveGame('I',true)")
    p.reload();use('[data-action="a3"]');use('#choices button',1)
    p.wait_for_function("!game.hidden&&state.challenge?.kind==='escort'")
    assert p.evaluate("snapshot()")==snapshot
    p.evaluate("value=>window.stream=value",stream)
    actual=p.evaluate("()=>{return [state.challenge.hp,state.challenge.progress,team.length]}")
    assert actual==contact,(actual,contact)
   use('#escortCover')
   result=p.evaluate("""()=>{

    for(let i=0;i<3001&&!end;i++)step()
    return [end,victory,time,state.challenge.status,title.textContent,state.challenge.hp]
   }""")
   print(W,nation,data,contact,result,flush=True)
   assert result[:2]==[True,True],result
   assert p.evaluate('JSON.stringify([progress,medals,sideScores(faction)])')==before
   use('#go')
   assert p.locator('#world').is_visible() and '✓' in p.locator('#escortChallengeBtn').inner_text()
   assert not errors,errors
  p.close()
 b.close()
