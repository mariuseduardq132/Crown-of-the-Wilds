"""Visual-only regression: actual game sprites and attacked settlements.
Run: python tests/visual-identity-browser.py chromium|webkit
CHROMIUM_PATH optionally selects a local official headless Chromium binary.
VISUAL_QA_SCREENSHOTS stores representative renderer frames; profiles and
DLC checkout use disposable local test fixtures, never a real payment/save.
"""
import base64,http.server,json,os,subprocess,sys,threading
from pathlib import Path
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(ROOT))
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
threading.Thread(target=s.serve_forever,daemon=True).start()
engine=sys.argv[1] if len(sys.argv)>1 else 'chromium'
url='http://127.0.0.1:%s/'%s.server_port
receipt=json.loads(subprocess.check_output(['node','tests/local-checkout.mjs'],cwd=ROOT))
output=os.environ.get('VISUAL_QA_SCREENSHOTS')
if output:Path(output).mkdir(parents=True,exist_ok=True)
def frame(name,data):
 if output:(Path(output)/(name+'.png')).write_bytes(base64.b64decode(data.split(',',1)[1]))
with sync_playwright() as pw:
 args={}
 if engine=='chromium' and os.environ.get('CHROMIUM_PATH'):
  args['executable_path']=os.environ['CHROMIUM_PATH'];args['args']=['--no-sandbox','--disable-dev-shm-usage']
 b=getattr(pw,engine).launch(**args)
 for width,height,touch in [(1366,768,False),(844,390,True)]:
  context=b.new_context(viewport={'width':width,'height':height},has_touch=touch,is_mobile=touch,service_workers='block',device_scale_factor=2 if touch else 1)
  t=context.new_page();t.set_default_timeout(60000);errors=[];t.on('pageerror',lambda e:errors.append(str(e)))
  t.route('**/expansion-config.js',lambda r:r.fulfill(body='const expansionConfig='+json.dumps(dict(publicKey=receipt['publicKey'],checkout='https://example.invalid')),content_type='application/javascript'))
  t.add_init_script("localStorage.setItem('wilds.chapter2.receipt',"+json.dumps(receipt['code'])+")")
  t.goto(url);t.wait_for_function('expansion.owned()');start_campaign(t);t.locator('.flag').first.click()
  if t.is_visible('#awakening'):t.click('#awakening .omit')
  t.locator('.pin.active').click()
  if t.is_visible('#awakening'):t.locator('#awakening .omit').click()
  if t.is_visible('#lesson'):t.locator('#lesson .lessonTop button[aria-label="Exit tutorial"]').click()
  t.wait_for_function('()=>ground&&keeps.naturalWidth&&woodland.naturalWidth&&nationals.naturalWidth&&hosts.naturalWidth&&marchArt.every(i=>i.naturalWidth)&&detailSheets.every(i=>i.naturalWidth)&&wildsSpecialists.naturalWidth&&recruitTurns.every(i=>i.naturalWidth===1120)')
  stats=t.evaluate('''(touch)=>{
   run=false;paused=true;const units=[];const headings=[['south',1],['north',-1],['east',1],['west',-1]];
   for(let n=0;n<8;n++){
    for(let r=0;r<3;r++)units.push({nation:n,role:r,skin:18+n*3+r,i:realmTypes[n][r],guard:true,range:profiles[n][r][2],face:1,hit:0});
    for(let i=0;i<7;i++)units.push({nation:n,i,skin:74+n*7+i,range:stats(i).range,face:1,hit:0});
   }
   for(let n=0;n<4;n++)units.push({nation:n,skin:supportSkin(n),i:supportUnits[n],role:4,guard:true,range:supportProfiles[n][2],frostTroll:n===1,face:1,hit:0});
   const size=touch?76:152;let mirrors=0;
   for(const base of units){
    const images=headings.map(([heading,face])=>{const u={...base,heading,face},before=JSON.stringify(u);const image=miniature(u,size);if(JSON.stringify(u)!==before)throw Error('sprite mutated battle unit');return image});
    if(new Set(images.map(i=>i.toDataURL())).size!==4)throw Error('direction duplicate '+base.skin);
    // The alpha plane of opposite sides must be the same mirrored silhouette.
    // Lighting on the body deliberately differs, thus compare coverage only.
    const east=images[2].getContext('2d').getImageData(0,0,size,size).data,west=images[3].getContext('2d').getImageData(0,0,size,size).data;
    let diff=0,total=0;for(let y=0;y<size;y++)for(let x=0;x<size;x++){
      const a=east[(y*size+x)*4+3],b=west[(y*size+size-1-x)*4+3];diff+=Math.abs(a-b);total+=a+b;
    }
    if(diff/Math.max(1,total)>.035)throw Error('opposite sides changed silhouette '+base.skin+' '+diff/total);mirrors++;
   }
   const scene=document.createElement('canvas');scene.width=1000;scene.height=700;const old=c,perf={};c=scene.getContext('2d');
   try{
    // Use production pose/draw functions for a stationary attacking crowd (no
    // gameplay tick or changed collision geometry). Include all eight nations.
    const items=Array.from({length:120},(_,i)=>{const u={...units.filter(u=>u.guard&&u.role===0)[i%8],heading:headings[i%4][0],face:headings[i%4][1],hp:10,max:10};return [u,miniature(u,76),classOf(u),hasWildsArt(u)]});
    for(const preset of ['Low','Medium','High']){
     quality.value=preset;const times=[];let before=0;
     for(let frame=0;frame<32;frame++){
      c.clearRect(0,0,scene.width,scene.height);const start=performance.now();
      for(let i=0;i<items.length;i++){
       const [u,im,role,native]=items[i],strike=(i%3===0),phase=(frame%12)/12,pose={stride:0,beat:0,idle:0,swing:0,blend:0,quiet:false,layers:true};
       drawFighter(u,im,37+(i%15)*65,60+Math.floor(i/15)*68,37,role,false,false,0,strike?Math.sin(phase*Math.PI):0,strike?0:.45*phase,0,0,pose,native);
      }
      if(frame>=8)times.push(performance.now()-start);
     }
     times.sort((a,b)=>a-b);perf[preset]={p95:times[Math.floor(times.length*.95)],frames:times.length};
    }
    if(jointBytes>12*1024*1024||atlasCache.detailBytes>12*1024*1024)throw Error('texture cache exceeded bounded budget');
   }finally{c=old}
   return {units:units.length,mirrors,perf,cache:{jointBytes,detailBytes:atlasCache.detailBytes}};
  }''',touch)
  assert stats['units']==84 and stats['mirrors']==84,stats
  print('PASS',engine,width,'84 units / 336 directions; 120-unit render sample',json.dumps(stats),flush=True)
  visited=[]
  for n in range(8):
   t.evaluate('''n=>{session='Story';faction=n;route=[n,...Array.from({length:24},(_,j)=>campaignEnemy(j,n))];battle(0,-1,false,true);run=false;paused=true;sel=null;inspectedSite=null;loop.still=false}''',n)
   t.wait_for_function('()=>!pendingArt.some(i=>!i.complete)&&keeps.naturalWidth');t.evaluate('()=>{loop.still=false;draw()}')
   result=t.evaluate('''n=>{
    const castle=nodes.find(a=>a.castle&&architecture(a)===n)||nodes.find(a=>a.castle);if(!castle)throw Error('castle missing');
    const original=JSON.stringify(nodes.map(({x,y,castle,tower,o})=>[x,y,castle,tower,o]));castle.n=castle.cap*.8;castle.pressure=6;castle.hitAt=time-.15;
    let count=0;for(const q of ['Low','Medium','High']){quality.value=q;for(const z of [1,3]){view.z=z;view.x=Math.max(0,Math.min(640-640/z,castle.x-320/z));view.y=Math.max(0,Math.min(332-332/z,castle.y-166/z));draw();count++}}
    if(JSON.stringify(nodes.map(({x,y,castle,tower,o})=>[x,y,castle,tower,o]))!==original)throw Error('render changed level geometry');
    return {nation:n,architecture:architecture(castle),count,image:map.toDataURL()};
   }''',n)
   assert result['count']==6 and result['architecture']==n,result
   frame(f'{engine}-{width}-castle-{n}',result.pop('image'));visited.append(result)
  assert not errors,errors
  print('PASS',engine,width,'all eight biomes/castle architectures, 3 presets × 2 zooms, no geometry change',json.dumps(visited),flush=True)
  context.close()
 b.close()
s.shutdown()
