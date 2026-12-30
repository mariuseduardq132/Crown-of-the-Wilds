"""Render all named bosses with the real pose painter, forced atlas misses and static states."""
import functools,http.server,os,threading
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 kw={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.environ.get('CHROMIUM_PATH'):kw['executable_path']=os.environ['CHROMIUM_PATH']
 b=pw.chromium.launch(**kw)
 for W,H,touch in [(1366,768,False),(852,393,True)]:
  p=b.new_page(viewport={'width':W,'height':H},is_mobile=touch,has_touch=touch,service_workers='block');errors=[];p.on('pageerror',lambda e: errors.append(str(e)));p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function("typeof battle==='function'");p.evaluate("()=>{for(let r=0;r<8;r++)loadLand(r);faction=2;session='Skirmish';custom={land:2,count:1,house:0,rich:1};route=Array(15).fill(1);quality.value='High';battle(0);run=false;paused=true;fog.checked=false;menuMotion.value='on';menuMotion.dispatchEvent(new Event('change'));}")
  p.wait_for_function('()=>authoredAtlasReady("leviathan-walk")&&marchArt.every(x=>x.naturalWidth)&&detailSheets.every(x=>x.naturalWidth)&&woodland.naturalWidth&&keeps.naturalWidth')
  p.wait_for_function("()=>['glass-fang','leviathan'].every(k=>['-walk','-front-walk','-rear-walk'].map(v=>authoredAtlasReady(k+v)).every(Boolean))&&authoredAtlasReady('leviathan-cast')&&!!ground")
  result=p.evaluate("""()=>{
    const old=authoredAtlasReady,all=[]
    let out=document.createElement('canvas');out.width=out.height=128;let g=out.getContext('2d',{willReadFrequently:true})
    for(const mode of ['High','Medium','Low','reduced','frozen','fallback']){
     quality.value=['High','Medium','Low'].includes(mode)?mode:'High'
     authoredAtlasReady=mode==='fallback'?()=>false:old
     const counts=[]
     for(const title of Object.keys(bossVisuals))for(const heading of ['east','west','north','south']){
      const u={boss:true,title,heading,face:heading==='west'?-1:1,nation:0,i:8,frozen:mode==='frozen'?time+1:0}
      const im=miniature(u,152,2,true),prev=JSON.stringify(u),unique=new Set()
      for(let j=0;j<16;j++){
       g.clearRect(0,0,128,128)
       paintNamedBossPose(g,u,im,64,106,84,{beat:j*Math.PI/8,blend:1,quiet:mode==='reduced'},true,1,0,0)
       unique.add(out.toDataURL())
      }
      if(JSON.stringify(u)!==prev)throw Error('state')
      counts.push([title,heading,unique.size])
     }
     all.push([mode,counts,bossAnimBytes,rigidBossBytes])
    }authoredAtlasReady=old
    return all
   }""")
  for mode,counts,frames,rig in result:
   print(W,mode,counts,frames,rig,errors,flush=True)
   for title,heading,count in counts:
    axial=heading in ('north','south') and title in ('Glass Fang','Leviathan')
    assert count=={'High':8 if axial else 16,'Medium':8,'fallback':16,'Low':8}.get(mode,1),(mode,title,heading,count)
   assert frames<=12*1024*1024 and rig<=8*1024*1024 and not errors
  p.close()
 b.close()
