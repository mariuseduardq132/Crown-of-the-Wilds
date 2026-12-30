"""Real browser audio lifecycle, in an isolated disposable game profile."""
import http.server, threading, sys
from pathlib import Path
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(root))
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
threading.Thread(target=s.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%s.server_port
engine=sys.argv[1]
with sync_playwright() as pw:
 import os
 b=getattr(pw,engine).launch(**({'executable_path':os.environ['CHROMIUM_PATH']} if engine=='chromium' and os.environ.get('CHROMIUM_PATH') else {}))
 ctx=b.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
 t=ctx.new_page();errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
 # Real input gesture exercises browser autoplay behavior. Keep the existing
 # soundtrack explicitly muted; no need to play it for testing effect audio.
 t.add_init_script("localStorage.setItem('wilds.volume','0');localStorage.setItem('wilds.effects','50')")
 t.goto(url,wait_until='domcontentloaded');start_campaign(t)
 assert t.evaluate('player.muted===true&&effectUnlocked')
 t.locator('.flag').first.click()
 if t.is_visible('#awakening'):t.locator('#awakening .omit').click()
 t.locator('.pin.active').tap()
 if t.is_visible('#awakening'):t.locator('#awakening .omit').click()
 if t.is_visible('#lesson'):t.locator('#lesson .lessonTop button[aria-label="Exit tutorial"]').click()
 t.wait_for_selector('#map')
 t.wait_for_function('()=>ground&&woodland.naturalWidth&&keeps.naturalWidth')
 # Browser context may be silent/suspended in a headless runner; ensure the
 # original synth exists and, where unlocked, actual buffers are registered.
 t.evaluate("()=>{paused=false;end=false;effects.value='80';effects.dispatchEvent(new Event('input',{bubbles:true}));unlockGameAudio();}")
 t.wait_for_timeout(250)
 info=t.evaluate("""()=>{const pcm=synthesizeEffect('guardian',0,8000);cue('guardian');return {state:effectContext?.state||'fallback',sampleCount:pcm.length,voices:effectVoices.size,cached:[...effectBuffers.keys()].some(k=>k.startsWith('guardian:')),unavailable:effectUnavailable}}""")
 assert info['sampleCount']>1000 and info['voices']<=8,info
 if info['state']=='running':assert info['cached'],info
 # Actual successful recruitment and casualty sweep run inside the disposable
 # test battle, not a production save. Initial creation/failed purchase stays silent.
 lifecycle=t.evaluate("""()=>{
   const site=owned().find(a=>allows(a,0,true));
   if(!site)return {error:'no recruit site'};
   sel=nodes.indexOf(site);stock[0]=0;const old=team.length;purchase(0,true);
   const rejected=team.length===old;stock[0]=9999;purchase(0,true);
   const u=team.slice(old)[0];if(!u)return {error:'purchase failed',rejected};
   const born=troopSpawned.has(u),spawnKey=troopSoundKey('spawn',u);
   u.hp=0;const deathKey=troopSoundKey('death',u);tick(0);
   return {rejected,born,dead:troopEnded.has(u),removed:!team.includes(u),
     spawnCached:[...effectBuffers.keys()].some(k=>k.startsWith(spawnKey+':')),
     deathCached:[...effectBuffers.keys()].some(k=>k.startsWith(deathKey+':')),
     voices:effectVoices.size,state:effectContext?.state||'fallback'}
 }""")
 assert lifecycle.get('rejected') and lifecycle.get('born') and lifecycle.get('dead') and lifecycle.get('removed') and lifecycle['voices']<=8,lifecycle
 if lifecycle['state']=='running':assert lifecycle['spawnCached'] and lifecycle['deathCached'],lifecycle
 print('PASS',engine,'actual recruitment and casualty lifecycle:',lifecycle,flush=True)
 # Verify the generated WAV is also decodable by the real media fallback.
 fallback_duration=t.evaluate("""async()=>{const a=new Audio();a.preload='metadata';
   a.src=troopWaveURI(synthesizeEffect(troopSoundKey('death',{i:5}),0,12000),12000);
   return await new Promise((resolve,reject)=>{a.onloadedmetadata=()=>resolve(a.duration);
   a.onerror=()=>reject(Error('fallback WAV decode failed'));setTimeout(()=>reject(Error('fallback metadata timeout')),4000)})}""")
 assert 0.15<fallback_duration<0.5,fallback_duration
 t.evaluate("()=>{effects.value='0';effects.dispatchEvent(new Event('input',{bubbles:true}));cue('guardian');}")
 assert t.evaluate('effectLevel()===0&&effectVoices.size===0&&(!effectMaster||effectMaster.gain.value===0)&&ambientVoice===null')
 assert t.evaluate('player.muted===true')
 assert not errors,errors
 print('PASS',engine,'game audio unlock / guardian cue / immediate mute:',info,flush=True)
 b.close()
s.shutdown()
