"""Original live battle cues and visual impact material, disposable game profile."""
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
 b=pw.chromium.launch(**opts);p=b.new_page(viewport={'width':1366,'height':768},service_workers='block');errors=[];p.on('pageerror',lambda e: errors.append(str(e)));p.add_init_script("localStorage.setItem('wilds.volume','0');localStorage.setItem('wilds.effects','80')");p.goto(f'http://127.0.0.1:{s.server_port}/');start_campaign(p);p.locator('.flag').first.click();p.locator('.pin.active').click()
 if p.locator('#awakening').is_visible():p.locator('#awakening .omit').click()
 if p.locator('#lesson').is_visible():p.locator('#lesson .lessonTop button[aria-label="Exit tutorial"]').click()
 p.wait_for_function('ground&&keeps.naturalWidth');p.evaluate('''()=>{run=false;fog.checked=false;menuMotion.value='on';menuMotion.dispatchEvent(new Event('change'));effects.value='80';effects.dispatchEvent(new Event('input',{bubbles:true}));unlockGameAudio();effectLast.clear();combatAudioAt=-Infinity}''')
 actual=p.evaluate('''()=>{const a=nodes[state.origin],b=nodes.find(n=>n.o>1&&n.castle),u=enlist(a,0,0),v=enlist(b,1,2);Object.assign(u,{x:200,y:90,inside:-1,home:null});Object.assign(v,{x:207,y:92,inside:-1,home:null});team=[u,v];field=team;strike(u,v);const e=fx.at(-1),first={style:e.impactStyle,cache:effectBuffers.has('shield-clash:0'),duration:e.duration,range:e.ranged};effectLast.clear();combatAudioAt=-Infinity;u.boss=true;u.title='Thornheart';strike(u,v);const second=fx.at(-1);view.z=2.2;aim(200-320/view.z,90-166/view.z);cameraTarget=null;draw();return {first,second:{style:second.impactStyle,cache:effectBuffers.has('heavy-clash:0'),duration:second.duration},state:effectContext?.state||'fallback',voices:effectVoices.size}}''')
 assert p.evaluate("()=>{const a=synthesizeEffect('shield-clash',0,48000),b=renderMedievalFoley('shield-clash',0,48000,effectSpecs['shield-clash'][0]);return !!b&&a.length===b.length&&a.every((x,i)=>x===b[i])}")
 print(actual,flush=True);assert actual['first']['style']=='shield-clash' and actual['second']['style']=='heavy-clash' and actual['first']['duration']==actual['second']['duration']==.35 and actual['voices']<=8,actual
 if actual['state']=='running':assert actual['first']['cache'] and actual['second']['cache'],actual
 if os.environ.get('COMBAT_PROOF'):p.screenshot(path=os.environ['COMBAT_PROOF'])
 boss=p.evaluate('''()=>{session='Story';faction=3;route=[3,...Array.from({length:24},(_,j)=>campaignEnemy(j,3))];battle(9,-1,false,true);run=false;fog.checked=false;const foe=nodes.find(a=>a.o>1&&a.castle);for(const a of nodes)if(a!==foe)a.o=1;royalFinaleTick();const u=team.find(v=>v.royalBoss);time=u.ability;effectLast.clear();royalFinaleTick();const charge=u.royalCast>time;time=u.royalCast;royalFinaleTick();const impact=u.royalImpact>time;u.hp=u.max*.5;royalFinaleTick();return {charge,impact,phase:u.royalPhase,keys:[...effectBuffers.keys()].filter(k=>k.startsWith('royal-')),voices:effectVoices.size,state:effectContext?.state||'fallback'}}''');print(boss,flush=True);assert boss['charge'] and boss['impact'] and boss['phase']==2 and boss['voices']<=8,boss
 if boss['state']=='running':assert len(boss['keys'])==3,boss
 p.evaluate("effects.value='0';syncGameAudio()");assert p.evaluate('effectVoices.size===0');assert not errors,errors;b.close()
