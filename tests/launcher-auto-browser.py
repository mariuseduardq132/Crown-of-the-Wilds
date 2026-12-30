"""Exercise the real home/settings/battle UI with a disposable updater bridge.
The fixture drives only the launcher's 1-second countdown deterministically;
no installer or personal browser profile is used. Windows installer QA is separate.
"""
import http.server, os, sys, threading
from pathlib import Path
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(ROOT))
 def log_message(self,*args):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
threading.Thread(target=s.serve_forever,daemon=True).start()
engine=sys.argv[1] if len(sys.argv)>1 else 'chromium'
fixture=r'''(()=>{
 let state={version:'0.33.34',repo:'games/wilds',status:'current',locked:true,installed:true},callback,focused=true,hidden=false,nextId=-1
 const calls=[],timers=new Map(),realSet=window.setInterval.bind(window),realClear=window.clearInterval.bind(window)
 window.setInterval=(fn,ms,...a)=>{if(fn.name!=='tickRestart'||ms!==1000)return realSet(fn,ms,...a);const id=nextId--;timers.set(id,fn);return id}
 window.clearInterval=id=>id<0?timers.delete(id):realClear(id)
 Object.defineProperty(document,'hasFocus',{value:()=>focused})
 Object.defineProperty(document,'hidden',{get:()=>hidden})
 window.crownDesktop={onUpdate:f=>callback=f,call:async(action,value)=>{calls.push({action,value});if(action==='autoInstall')state={...state,status:'installing'};return state}}
 window.qa={emit:status=>{state={...state,...status};callback(state)},async ticks(n){for(let i=0;i<n;i++)for(const f of [...timers.values()])await f()},active:()=>timers.size,
  automatic:()=>calls.filter(c=>c.action==='autoInstall'),focus:v=>{focused=v;window.dispatchEvent(new Event(v?'focus':'blur'))},visibility:v=>{hidden=v;document.dispatchEvent(new Event('visibilitychange'))}}
})()'''
with sync_playwright() as pw:
 args={}
 if engine=='chromium' and os.environ.get('CROWN_TEST_CHROMIUM'):args={'executable_path':os.environ['CROWN_TEST_CHROMIUM'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']}
 b=getattr(pw,engine).launch(**args)
 def load():
  context=b.new_context(viewport={'width':1366,'height':768},service_workers='block')
  t=context.new_page();t.add_init_script(fixture);t.set_default_timeout(20000)
  t.goto(f'http://127.0.0.1:{s.server_port}/');t.wait_for_selector('#updater',state='attached')
  return context,t
 def ready(t,next='0.33.35'):
  t.evaluate('(next)=>qa.emit({status:"ready",next,total:1000,notes:"Verified fixture"})',next)
 def visible(t):return t.locator('#updater').is_visible()
 def ticks(t,n):t.evaluate('(n)=>qa.ticks(n)',n)
 def auto(t):return t.evaluate('qa.automatic()')
 def active(t):return t.evaluate('qa.active()')
 # Startup, focus and hidden safety, no click to apply.
 c,t=load();ready(t);assert visible(t);assert active(t)==1;ticks(t,8)
 t.evaluate('qa.focus(false)');assert active(t)==0;ticks(t,30);assert not auto(t)
 t.evaluate('qa.focus(true)');assert active(t)==1;ticks(t,8)
 t.evaluate('qa.visibility(true)');assert active(t)==0;ticks(t,30);assert not auto(t)
 t.evaluate('qa.visibility(false)');assert active(t)==1;ticks(t,14);assert not auto(t)
 ticks(t,1);assert auto(t)==[{'action':'autoInstall','value':'0.33.35'}];assert active(t)==0;c.close()
 # Opening Settings and Updates before download completion must still schedule
 # when the verified result arrives. Later cancels for this version only.
 c,t=load();t.click('[data-action="a1"]');t.click('#desktopPanel [data-id="updates"]');assert visible(t);assert not t.locator('#options').is_visible()
 t.evaluate('qa.emit({status:"downloading",next:"0.33.35",total:1000,notes:""})');assert active(t)==0
 ready(t);assert active(t)==1;ticks(t,4);t.locator('#updater form button').click();t.wait_for_selector('#updater',state='hidden');ticks(t,30);assert not auto(t);assert active(t)==0
 ready(t);assert not visible(t);t.wait_for_selector('#options',state='visible');t.click('[data-action="a6"]');ready(t,'0.33.36');t.wait_for_selector('#updater',state='visible');ticks(t,15);assert auto(t)==[{'action':'autoInstall','value':'0.33.36'}];c.close()
 # A download completed during a real battle does not open a modal nor
 # restart. Return to the main menu using the normal game controls.
 c,t=load();start_campaign(t);t.locator('.flag').first.click()
 if t.is_visible('#awakening'):t.click('#awakening .omit')
 t.locator('.pin.active').first.click()
 if t.is_visible('#awakening'):t.click('#awakening .omit')
 t.wait_for_selector('#game',state='visible')
 if t.is_visible('#lesson'):t.locator('#lesson .lessonTop button[aria-label="Exit tutorial"]').click()
 ready(t);assert not visible(t);ticks(t,30);assert not auto(t)
 t.click('[data-action="a9"]');assert not t.locator('#desktopPanel [data-id="updates"]').is_visible();ticks(t,30);assert not auto(t)
 t.click('#leaveBattle');t.wait_for_selector('#home',state='visible');t.wait_for_selector('#updater',state='visible')
 ticks(t,15);assert auto(t)==[{'action':'autoInstall','value':'0.33.35'}];c.close()
 # A separate home Settings modal is not interrupted. Custom release sources
 # must never trigger automatic installation.
 c,t=load();t.click('[data-action="a1"]');ready(t);assert not visible(t);ticks(t,30);assert not auto(t)
 t.click('[data-action="a6"]');t.wait_for_selector('#updater',state='visible');ticks(t,15);assert len(auto(t))==1;c.close()
 c,t=load();t.evaluate('qa.emit({locked:false,status:"ready",next:"0.33.35",total:1000,notes:""})');assert not visible(t);ticks(t,30);assert not auto(t);c.close()
 b.close()
 print('PASS launcher UI: foreground automatic restart, focus/hidden reset, Later, manual-open download, real battle, other modal, custom source')
