from pathlib import Path
import http.server,threading,os
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parents[1])
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=s.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium')
 t=b.new_page(viewport=dict(width=1366,height=768))
 t.set_default_timeout(60000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 start_campaign(t);t.locator('.flag').first.click()
 if t.is_visible('#awakening'):t.click('#awakening .omit')
 t.wait_for_function('atlasLayer?.surface.dataset.ready==="true"',timeout=120000)
 t.evaluate("""()=>{
  menuMotion.value='on'
  window.firstAtlas=atlasLayer.surface
  battle(0);finish(true);go.click()
  if(!atlas.querySelector('.provinceReveal'))throw Error('missing animation')
 }""")
 t.wait_for_function("!atlas.querySelector('.provinceReveal')")
 print(t.evaluate("""()=>{
  const canvas=firstAtlas,g=canvas.getContext('2d')
  const {w,h,cols,masks,base}=atlasLayer
  function pixels(){return new Uint32Array(g.getImageData(0,0,w,h).data.buffer)}
  let last=new Uint32Array(base.data.buffer)
  for(let turn=1;turn<=12;turn++){
   if(turn>1){
    menuMotion.value='off'
    battle(turn-1);finish(true);go.click()
   }
   if(atlasLayer.count!==turn||canvas!==atlasLayer.surface||atlas.querySelector('.provinceReveal'))throw Error('cache or count '+turn)
   const m=masks[turn-1],next=pixels()
   let changed=0
   for(let k=0;k<last.length;k++){
    if(next[k]===last[k])continue
    changed++
    const x=((k%w)>>1)-m.left,y=((k/w)>>1)-m.top
    if(x<0||x>=m.width||y<0||y>=m.height||!m.alpha[y*m.width+x])throw Error('outside '+turn)
   }
   if(changed<500)throw Error('empty '+turn)
   last=next
  }
  menuMotion.value='on'
  battle(0);finish(true);go.click()
  if(atlas.querySelector('.provinceReveal')||pixels().some((v,i)=>v!==last[i]))throw Error('replay')
  return [progress[0],atlasLayer.count,atlasLayer.masks.reduce((s,m)=>s+m.alpha.byteLength,0)]
 }"""),flush=True)
 t.locator('#atlas').screenshot(path='/tmp/completed338.png')
 t.reload();start_campaign(t);t.locator('.flag').first.click()
 if t.is_visible('#awakening'):t.click('#awakening .omit')
 t.wait_for_function('atlasLayer?.count===12',timeout=120000)
 assert not t.locator('.provinceReveal').count()
 assert not errors,errors
 print('PASS 12 regions, localized pixels, reuse, replay, reduced motion and reload')
