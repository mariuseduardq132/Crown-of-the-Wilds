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
 t.click('.pin.active')
 t.wait_for_function('()=>ground&&worksite.naturalWidth&&keeps.naturalWidth&&art[0].naturalWidth&&woodland.naturalWidth')
 t.wait_for_function('()=>nationals.naturalWidth&&sheet.naturalWidth&&marchArt.every(i=>i.naturalWidth)')
 print(t.evaluate("""()=>{
 const u=enlist(nodes[0],0,0),images=new Set()
 field=[u];u.inside=-1
 const canvas=document.createElement('canvas')
 canvas.width=304;canvas.height=304
 const g=canvas.getContext('2d')
 g.fillStyle='#817b45';g.fillRect(0,0,304,304)
 const army=[u,enlist(nodes[0],1,1),spawn(nodes[0],5),spawn(nodes[0],2)]
 let i=0
 for(const [x,y,h] of [[0,-1,'north'],[0,1,'south'],[-1,0,'west'],[1,0,'east']]){
 for(let k=0;k<8;k++){
 u.safeX=100;u.safeY=80;u.x=100+x;u.y=80+y;separate(.05)
 }
 if(u.heading!==h)throw Error('movement '+h+' '+u.heading)
 images.add(miniature(u).toDataURL())
 army.forEach((v,j)=>{faceAlong(v,x,y);g.drawImage(miniature(v),i*76,j*76)})
 i++
 u.cd=.1;readyStrike(u,{x:u.x-x,y:u.y-y})
 if(u.heading===h)throw Error('target '+h)
 u.aimTime=-1
 }
 for(let id=0;id<31;id++){
 const v=id<24?enlist(nodes[0],Math.floor(id/3),id%3):spawn(nodes[0],id-24)
 const frames=new Set()
 for(const [x,y] of [[0,-1],[0,1],[-1,0],[1,0]]){
 faceAlong(v,x,y)
 frames.add(miniature(v).toDataURL())
 }
 if(frames.size!==4)throw Error('views '+id)
 }
 if(images.size!==4)throw Error('duplicate views')
 window.proof=canvas.toDataURL()
 return 'PASS four directions and target turns'
 }"""))
 import base64
 Path('/tmp/directions.png').write_bytes(base64.b64decode(t.evaluate('proof').split(',')[1]))
 assert not errors,errors
