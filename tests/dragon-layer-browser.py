"""Exercise the actual battlefield painter at a low-altitude roof crossing."""
import base64, functools, http.server, os, threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
output=Path(os.environ.get('DRAGON_LAYER_SCREENSHOTS','/tmp/dragon-layer-evidence'))
output.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 args={'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']}
 if os.environ.get('CHROMIUM_PATH'):args['executable_path']=os.environ['CHROMIUM_PATH']
 b=pw.chromium.launch(**args);results=[]
 for W,H,touch in [(1366,768,False),(852,393,True)]:
  ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=touch,has_touch=touch,service_workers='block',reduced_motion='reduce')
  p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function("typeof battle==='function'")
  p.evaluate("()=>{menuMotion.value='on';menuMotion.dispatchEvent(new Event('change'));faction=0;session='Story';route=[0,...Array.from({length:24},(_,n)=>campaignEnemy(n,0))];quality.value='High';battle(9);run=false;paused=true;fog.checked=false;ambientTime=23+level%7*3+4;skyPass()}")
  p.wait_for_function('()=>skyFlight&&skyShade&&ground&&hamlets.naturalWidth&&keeps.naturalWidth&&sheet.naturalWidth&&newArt.naturalWidth')
  case=p.evaluate('''()=>{let candidate=null;for(let i=0;i<nodes.length;i++){const a=nodes[i],dir=(level+faction)%2?1:-1,phase=((a.x-320)/dir+352)/704,now=23+level%7*3+phase*13,y=72+16*Math.sin(phase*Math.PI)+2*Math.sin(now*2.4),dy=a.y-y;const score=Math.abs(dy-19);if(phase>0&&phase<1&&dy>=-4&&dy<43&&(!candidate||score<candidate.score))candidate={i,x:a.x,y:a.y,flightY:y,phase,now,score}}return candidate}''')
  assert case, 'no real roof crossing in authored mission'
  data=p.evaluate('''a=>{ambientTime=a.now;view.z=2.7;aim(a.x-640/view.z/2,a.flightY-332/view.z/2);cameraTarget=null;const order=[],oldImage=c.drawImage,oldSettlement=drawSettlement,oldPlots=drawPlots,oldAtmosphere=atmosphere;try{c.drawImage=function(img,...args){if(img===skyShade)order.push('shadow');if(img===skyFlight)order.push('dragon');return oldImage.call(this,img,...args)};drawSettlement=function(n,i,...args){if(i===a.i)order.push('roof');return oldSettlement.call(this,n,i,...args)};drawPlots=function(){order.push('plots');return oldPlots()};atmosphere=function(){order.push('atmosphere');return oldAtmosphere()};draw()}finally{c.drawImage=oldImage;drawSettlement=oldSettlement;drawPlots=oldPlots;atmosphere=oldAtmosphere}return {order,image:map.toDataURL(),remembered:paintedDragonFrames.length>0,view:{...view}}}''',case)
  (output/f'roof-{W}.png').write_bytes(base64.b64decode(data.pop('image').split(',',1)[1]))
  print('ROOF CROSSING',W,case,data,flush=True)
  order=data['order'];results.append((W,order));assert not errors,errors
  assert data['remembered'] and order.count('shadow')==order.count('dragon')==1
  p.evaluate("()=>{menuMotion.value='off';menuMotion.dispatchEvent(new Event('change'));draw()}")
  assert p.evaluate('paintedDragonFrames.length===0')
  ctx.close()
 b.close()
 for W,order in results:assert order.index('shadow')<order.index('roof')<order.index('dragon')<order.index('atmosphere') and order.index('plots')<order.index('dragon'),(W,order)
 print('PASS dragon shadow on ground, real roof/plot sprites below flying dragon, atmosphere above, motion-off hit-mask clear',flush=True)
