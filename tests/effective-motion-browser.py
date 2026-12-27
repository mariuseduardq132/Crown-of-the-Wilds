"""Actual game clock and original sprite/dragon articulation checks (no live saves)."""
import base64,http.server,os,sys,threading,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(ROOT))
 def log_message(self,*args):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
threading.Thread(target=s.serve_forever,daemon=True).start()
engine=sys.argv[1] if len(sys.argv)>1 else 'chromium'
output=os.environ.get('MOTION_SCREENSHOTS')
if output:Path(output).mkdir(parents=True,exist_ok=True)
def frame(name,data):
 if output:(Path(output)/(name+'.png')).write_bytes(base64.b64decode(data.split(',',1)[1]))
with sync_playwright() as pw:
 args={}
 if engine=='chromium' and os.environ.get('CHROMIUM_PATH'):
  args['executable_path']=os.environ['CHROMIUM_PATH'];args['args']=['--no-sandbox','--disable-dev-shm-usage']
 b=getattr(pw,engine).launch(**args)
 for width,height,touch in [(1366,768,False),(852,393,True),(393,852,True)]:
  ctx=b.new_context(viewport={'width':width,'height':height},has_touch=touch,is_mobile=touch,service_workers='block',reduced_motion='reduce')
  t=ctx.new_page();errors=[];t.on('pageerror',lambda e:errors.append(str(e)));t.goto(f'http://127.0.0.1:{s.server_port}/');t.wait_for_function("typeof battle==='function'")
  def pref(value):
   t.evaluate("v=>{menuMotion.value=v;menuMotion.dispatchEvent(new Event('change'))}",value)
  assert not t.evaluate('pilotMotion()');pref('on');assert t.evaluate("pilotMotion()&&document.documentElement.classList.contains('menuMotionHigh')&&!!document.querySelector('.sunrise')")
  t.evaluate("faction=0;session='Story';progress[0]=6;route=[0,...Array.from({length:24},(_,n)=>campaignEnemy(n,0))];battle(4);run=false;quality.value='High';refreshLands();")
  t.wait_for_function('()=>pendingArt.length===0&&ground&&marchArt.every(i=>i.naturalWidth)')
  a=t.evaluate("({t:time,p:ambientClock(),image:map.toDataURL(),n:JSON.stringify(nodes.map(n=>[n.n,n.x,n.y,n.o]))})")
  # Canvas software rendering on WebKit CI can take several hundred ms per
  # frame. Observe the actual bounded RAF phase rather than assume 650ms
  # gives enough rendered frames; the finite timeout still detects a freeze.
  t.wait_for_function('p=>ambientClock()>p+.30',arg=a['p'],timeout=20000)
  z=t.evaluate("({t:time,p:ambientClock(),image:map.toDataURL(),n:JSON.stringify(nodes.map(n=>[n.n,n.x,n.y,n.o]))})")
  assert a['t']==z['t']==0 and a['n']==z['n'] and z['p']>a['p']+.15 and a['image']!=z['image'],(a['p'],z['p'])
  frame(f'motion-{width}-before',a['image']);frame(f'motion-{width}-after',z['image'])
  # Independently invoke the production rain and river painters on a scratch
  # canvas with unchanged game state, letting the real RAF phase progress.
  samples='''()=>{const old=c,canvas=document.createElement('canvas');canvas.width=640;canvas.height=332;c=canvas.getContext('2d');const out=[];try{for(const paint of [weather,()=>{c.save();currentArt();c.restore()},grassBreeze]){c.clearRect(0,0,640,332);paint();out.push(canvas.toDataURL())}}finally{c=old}return out}'''
  p1=t.evaluate(samples);phase=t.evaluate('ambientClock()')
  t.wait_for_function('p=>ambientClock()>p+.30',arg=phase,timeout=20000);p2=t.evaluate(samples)
  assert p1[0]!=p2[0] and p1[1]!=p2[1], 'rain and river must both move'
  t.evaluate('paused=true;loop.still=false');t.wait_for_timeout(120)
  a=t.evaluate('ambientClock()');t.wait_for_timeout(250);assert t.evaluate('ambientClock()')==a
  t.evaluate('paused=false;options.showModal()');t.wait_for_timeout(120);a=t.evaluate('ambientClock()');t.wait_for_timeout(250);assert t.evaluate('ambientClock()')==a
  t.evaluate('options.close();game.inert=true');t.wait_for_timeout(120);a=t.evaluate('ambientClock()');t.wait_for_timeout(350);assert t.evaluate('ambientClock()')==a
  t.evaluate('game.inert=false')
  # Read the first observed resumed phase, preserving the no-catch-up bound.
  resumed=t.wait_for_function('p=>ambientClock()>p?ambientClock():false',arg=a,timeout=20000).json_value()
  assert a<resumed<a+.4,(a,resumed)
  pref('off');t.wait_for_timeout(100);a=t.evaluate('ambientClock()');t.wait_for_timeout(220);assert t.evaluate('ambientClock()')==a and not t.evaluate('pilotMotion()')
  pref('system');assert not t.evaluate('pilotMotion()')
  # WebKit delivers media-query updates asynchronously during style/layout.
  # Wait for the real OS emulation and game Canvas/CSS preference to agree.
  t.emulate_media(reduced_motion='no-preference')
  t.wait_for_function("()=>!matchMedia('(prefers-reduced-motion: reduce)').matches&&pilotMotion()&&document.documentElement.classList.contains('menuMotionHigh')",timeout=15000)
  t.emulate_media(reduced_motion='reduce')
  t.wait_for_function("()=>matchMedia('(prefers-reduced-motion: reduce)').matches&&!pilotMotion()&&!document.documentElement.classList.contains('menuMotionHigh')",timeout=15000)
  pref('on');assert t.evaluate('pilotMotion()')
  # In-battle clock is a real elapsed-time phase rather than run or speed.
  # Bring the disposable session up to the rare flight's scheduled window,
  # then inspect all actual generated pose/shadow cells and RAF samples.
  t.evaluate('ambientTime=23+level%7*3+4;skyPass()');t.wait_for_function('()=>skyFlight&&skyShade')
  dragon=t.evaluate('''()=>{const g=skyFlight.getContext('2d'),h=skyShade.getContext('2d'),samples=new Set();let mismatch=0,total=0;for(let i=0;i<16;i++){const x=i%4*256,y=(i>>2)*256,a=g.getImageData(x,y,256,256).data,b=h.getImageData(x,y,256,256).data;let hash=2166136261;for(let k=3;k<a.length;k+=4){hash=Math.imul(hash^a[k],16777619);mismatch+=Math.abs(a[k]-b[k]);total+=a[k]}samples.add(hash)}return{count:samples.size,mismatch,total,art:skyFlight.toDataURL()}}''')
  assert dragon['count']==16 and dragon['mismatch']==0 and dragon['total']>0,dragon['count']
  frame(f'drake-{width}-poses',dragon.pop('art'));frames=[]
  for i in range(6):
   phase=t.evaluate('ambientClock()');t.wait_for_function('p=>ambientClock()>p+.12',arg=phase,timeout=20000);frames.append(t.evaluate('map.toDataURL()'))
  assert len(set(frames))>3
  frame(f'drake-{width}-game',frames[2]);print('PASS',width,'On overrides OS; river/rain move at time=0; pause/modal/inert/Off/System; 16 matching drake poses',dragon,flush=True)
  # Production sprite renderer: show representative painted troops in all
  # four directions at two accepted-distance gait phases and a wind-up.
  # Draw to a separate screenshot canvas, with immutable unit source data.
  t.wait_for_function('()=>detailSheets.every(i=>i.naturalWidth)&&recruitTurns.every(i=>i.naturalWidth)&&wildsSpecialists.naturalWidth')
  units=t.evaluate('''()=>{const site=nodes.find(a=>a.o===1),u=enlist(site,0,0);const skin=u.skin,original=JSON.stringify(u, (k,v)=>k==='home'||k==='dest'?null:v),headings=['east','west','south','north'],panel=document.createElement('canvas');panel.width=960;panel.height=480;const old=c;c=panel.getContext('2d');const hashes=[];try{c.fillStyle='#28372c';c.fillRect(0,0,960,480);for(let col=0;col<4;col++){const q={...u,heading:headings[col],face:col===1?-1:1,pace:1,range:16,hit:0};const art=miniature(q,152),source=art.toDataURL(),r=classOf(q),x=120+240*col;for(let row=0;row<3;row++){const beat=row===0?.8:row===1?3.7:0;const pose=troopMotionPose(q.phase,beat,ambientClock(),r,row===2?0:1,.21,false,false,false,{layers:true,head:true});const y=150+155*row;c.fillStyle='#9bae78';c.fillRect(x-85,y,170,1);drawFighter(q,art,x,y,145,r,row<2,false,beat,row===2?.75:0,row===2?.4:0,row===2?0:1,pose.rise,pose,true);hashes.push(c.getImageData(x-85,y-145,170,145).data.reduce((h,v)=>Math.imul(h^v,16777619),2166136261))}if(art.toDataURL()!==source)throw Error('art texture mutated')}}finally{c=old}return{distinct:new Set(hashes).size,art:panel.toDataURL(),skin,unchanged:JSON.stringify(u,(k,v)=>k==='home'||k==='dest'?null:v)===original}}''')
  assert units['distinct']>=10 and units['unchanged'];frame(f'troop-{width}-poses',units.pop('art'))
  print('PASS',width,'painted four directions, accepted gait and attack, source immutable',units,flush=True)
  # Real accepted-distance gameplay movement. Recruit the exact original
  # field art in this disposable local battle and give an ordinary formation
  # destination, then let the production RAF move it without editing gait.
  group=t.evaluate("""()=>{const from=nodes.find(a=>a.o===1&&a.castle),dest=nodes.find(a=>a!==from&&a.o===1)||nodes.find(a=>a!==from);const troops=Array.from({length:5},()=>enlist(from,0,0));organise(troops);for(const q of troops)enter(q,from);marchUnits(troops,dest);fog.checked=false;paused=false;run=true;view.z=2.4;aim(from.x-640/view.z/2,from.y-332/view.z/2);cameraTarget=null;return troops.map(q=>q.id)}""")
  t.wait_for_function("ids=>team.some(q=>ids.includes(q.id)&&!sheltered(q)&&q.pace>.3&&Number.isFinite(q.gait))",arg=group,timeout=30000)
  moved=t.evaluate("ids=>{const q=team.find(q=>ids.includes(q.id)&&!sheltered(q)&&q.pace>.3);view.z=2.7;aim(q.x-640/view.z/2,q.y-332/view.z/2);draw();return {id:q.id,x:q.x,y:q.y,gait:q.gait,image:map.toDataURL()}}",group)
  frame(f'march-{width}-game',moved.pop('image'))
  t.wait_for_function("v=>team.some(q=>q.id===v.id&&(q.x!==v.x||q.y!==v.y)&&q.gait!==v.gait)",arg=moved,timeout=20000)
  after=t.evaluate("id=>{const q=team.find(q=>q.id===id);return q&&{x:q.x,y:q.y,gait:q.gait,pace:q.pace}}",moved['id'])
  assert after and (after['x']!=moved['x'] or after['y']!=moved['y']) and after['gait']!=moved['gait'],(moved,after)
  print('PASS',width,'real accepted soldier movement advances gait',flush=True)
  assert not errors,errors;ctx.close()
 b.close()
