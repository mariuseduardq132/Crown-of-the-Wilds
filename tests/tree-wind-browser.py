import sys,os,http.server,threading,json
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1];out=Path(os.environ.get('TREE_SCREENSHOTS','/tmp/tree-wind-evidence'));out.mkdir(exist_ok=True,parents=True)
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(root))
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server);threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 opts={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.environ.get('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
 browser=pw.chromium.launch(**opts)
 for width,height,touch in [(1366,768,False),(844,390,True)]:
  page=browser.new_page(viewport={'width':width,'height':height},has_touch=touch,is_mobile=touch,service_workers='block');errors=[];page.on('pageerror',lambda e: errors.append(str(e)));page.add_init_script("for(let f=0;f<8;f++)localStorage.setItem('wilds.quest'+f,'24')")
  page.goto(f'http://127.0.0.1:{server.server_port}/');page.wait_for_function('()=>woodland.naturalWidth');page.evaluate('()=>{for(let r=0;r<4;r++)loadLand(r)}');page.wait_for_function('()=>art.slice(0,4).every(img=>img.naturalWidth)&&woodland.naturalWidth&&keeps.naturalWidth')
  for faction,level in [(0,4),(0,6)]:
   page.evaluate("([f,l])=>{seed=12;session='Story';faction=f;route=[0,...Array.from({length:24},(_,n)=>campaignEnemy(n,f))];battle(l);run=false;fog.checked=false;quality.value='High';document.getElementById('menuMotion').value='on'}",[faction,level]);page.wait_for_function('()=>ground')
   p=page.evaluate("""()=>{paused=true;const trees=(pilot()?foreground:grove).filter(p=>p.realm==null&&p.w>=30&&p.x>120&&p.x<520&&p.y>60&&p.y<272),p=trees.find(p=>p.biome===3)||trees[0];view.z=2.8;view.x=clamp(p.x-640/view.z/2,0,640-640/view.z);view.y=clamp(p.y-332/view.z/2,0,332-332/view.z);const row=flora[p.biome],id=row[Math.floor(p.x*19+p.y*23+10000)%row.length];return {...p,id}}"""); print('tree fixture',width,faction,level,p,flush=True)
   times=page.evaluate("""p=>{const values=Array.from({length:80},(_,i)=>{ambientTime=i*.1;return [treeSway(p.x,p.y,true),ambientTime]});values.sort((a,b)=>a[0]-b[0]);return [values[0][1],values.at(-1)[1]]}""",p)
   for i,t in enumerate(times):
    page.evaluate('t=>{ambientTime=t;draw();loop.still=true}',t);page.screenshot(path=str(out/f'{width}-{faction}-{level}-{i}.png'))
   result=page.evaluate("""p=>{const base=treeFrame(p),a=treeWindFrame(base,p.id,-6),b=treeWindFrame(base,p.id,6),h=base.height,stride=a.width*4,ad=a.getContext('2d').getImageData(0,0,a.width,h).data,bd=b.getContext('2d').getImageData(0,0,b.width,h).data;let changed=0,root=0;for(let i=0;i<ad.length;i+=4){if(ad[i]===bd[i]&&ad[i+1]===bd[i+1]&&ad[i+2]===bd[i+2]&&ad[i+3]===bd[i+3])continue;if(i>=Math.ceil(h*.72)*stride)root++;else changed++}const cache=treeWindFrames.size,t0=performance.now();for(let i=0;i<3000;i++)treeWindFrame(base,p.id,i%2?6:-6);const ms=performance.now()-t0;const same=a===treeWindFrame(base,p.id,-6),prior=quality.value;quality.value='Low';const low=treeWindPhase(p.x,p.y,true);quality.value=prior;document.getElementById('menuMotion').value='off';const quiet=treeWindPhase(p.x,p.y,true);document.getElementById('menuMotion').value='on';return {changed,root,cache,cacheAfter:treeWindFrames.size,ms,same,low,quiet,bytes:treeWindBytes}}""",p)
   assert result['changed']>0 and result['root']==0 and result['low']==result['quiet']==0 and result['same'] and result['cacheAfter']==result['cache'] and result['bytes']<=12*1024*1024,result
   assert not errors,errors;print('PASS actual canopy',result,flush=True)
  page.close()
 browser.close()
server.shutdown()
