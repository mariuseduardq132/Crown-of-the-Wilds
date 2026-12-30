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
 t=b.new_page(service_workers='block',viewport=dict(width=1366,height=768))
 t.set_default_timeout(60000)
 errors=[]
 t.on('pageerror',lambda e: errors.append(str(e)) or print(e,flush=True))
 import subprocess,json
 data=json.loads(subprocess.check_output(['node','tests/local-checkout.mjs']))
 config=dict(publicKey=data['publicKey'],checkout='https://example.invalid')
 t.route('**/expansion-config.js',lambda r:r.fulfill(body='const expansionConfig='+json.dumps(config),content_type='application/javascript'))
 t.add_init_script("localStorage.setItem('wilds.chapter2.receipt',"+json.dumps(data['code'])+");")
 t.goto('http://127.0.0.1:%s/'%s.server_port)
 t.wait_for_function('expansion.owned()')
 start_campaign(t);t.locator('.flag').first.click()
 if t.is_visible('#awakening'):t.click('#awakening .omit')
 t.evaluate("""()=>{
  menuMotion.value='on'
  for(let f=0;f<8;f++){
   faction=f
   for(let n=0;n<=12;n++){
    progress[f]=n
    arrival=n?{f,ch:0,turn:n,won:n}:null
    showWorld()
    const visible=atlas.querySelectorAll('.pin:not([hidden])')
    const trails=atlas.querySelectorAll('.campaignTrails g')
    const sides=f>=4?0:sideParents.filter(id=>wildOrders[f].indexOf(id)<n).length
    const count=Math.min(12,n+1)+sides
    if(visible.length!==count||trails.length!==count-1)throw Error([f,n,count,visible.length,trails.length])
    const moving=[...trails].filter(g=>g.firstChild.getAnimations().length)
    for(const g of moving){
     const delays=[...g.children].map(c=>c.getAnimations()[0].effect.getTiming().delay)
     if(delays.some((d,i)=>i&&Math.abs(d-delays[i-1]-100)>.001))throw Error('timing')
    }
    if(n&&n<12&&!moving.length)throw Error('missing reveal '+f+' '+n)
    showWorld()
    if(atlas.getAnimations().length||atlas.querySelector('circle')?.getAnimations().length)throw Error('repeated')
   }
  }
  faction=0;progress[0]=0;showWorld()
 }""")
 print('PASS 8 nations, 104 stages',flush=True)
 t.click('.pin.active')
 t.evaluate('finish(true);go.click()')
 t.wait_for_function('!atlas.parentElement.classList.contains("enlarged")')
 assert t.locator('.pin:visible').count()==2
 t.reload()
 start_campaign(t);t.locator('.flag').first.click()
 if t.is_visible('#awakening'):t.click('#awakening .omit')
 assert t.evaluate("progress[0]===1 && !atlas.getAnimations().length")
 assert not errors,errors
 print('PASS reload')
