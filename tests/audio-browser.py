"""Real browser audio lifecycle, in an isolated disposable game profile."""
import http.server, threading, sys
from pathlib import Path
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
 b=getattr(pw,engine).launch()
 ctx=b.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True)
 t=ctx.new_page();errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
 # Real input gesture exercises browser autoplay behavior. Keep the existing
 # soundtrack explicitly muted; no need to play it for testing effect audio.
 t.add_init_script("localStorage.setItem('wilds.volume','0');localStorage.setItem('wilds.effects','50')")
 t.goto(url,wait_until='domcontentloaded');t.locator('#start').click()
 assert t.evaluate('player.muted===true&&effectUnlocked')
 t.locator('.flag').first.click()
 if t.is_visible('#awakening'):t.locator('#awakening .omit').click()
 t.locator('.pin.active').tap();t.wait_for_selector('#map')
 t.wait_for_function('()=>ground&&woodland.naturalWidth&&keeps.naturalWidth')
 # Browser context may be silent/suspended in a headless runner; ensure the
 # original synth exists and, where unlocked, actual buffers are registered.
 t.evaluate("()=>{paused=false;end=false;effects.value='80';effects.dispatchEvent(new Event('input',{bubbles:true}));unlockGameAudio();}")
 t.wait_for_timeout(250)
 info=t.evaluate("""()=>{const pcm=synthesizeEffect('guardian',0,8000);cue('guardian');return {state:effectContext?.state||'fallback',sampleCount:pcm.length,voices:effectVoices.size,cached:[...effectBuffers.keys()].some(k=>k.startsWith('guardian:')),unavailable:effectUnavailable}}""")
 assert info['sampleCount']>1000 and info['voices']<=8,info
 if info['state']=='running':assert info['cached'],info
 t.evaluate("()=>{effects.value='0';effects.dispatchEvent(new Event('input',{bubbles:true}));cue('guardian');}")
 assert t.evaluate('effectLevel()===0&&effectVoices.size===0&&(!effectMaster||effectMaster.gain.value===0)&&ambientVoice===null')
 assert t.evaluate('player.muted===true')
 assert not errors,errors
 print('PASS',engine,'game audio unlock / guardian cue / immediate mute:',info,flush=True)
 b.close()
s.shutdown()
