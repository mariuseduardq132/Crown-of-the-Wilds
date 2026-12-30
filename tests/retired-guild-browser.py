"""Actual in-game roster, refund and legacy saved units on isolated browsers."""
import http.server, threading, os, subprocess, json
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(ROOT))
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
threading.Thread(target=server.serve_forever,daemon=True).start()
receipt=json.loads(subprocess.check_output(['node','tests/local-checkout.mjs'],cwd=ROOT))
out=os.environ.get('ROSTER_SCREENSHOTS')
if out:Path(out).mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 kw={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 browser=pw.chromium.launch(**kw)
 for width,height,touch in [(1366,768,False),(844,390,True)]:
  ctx=browser.new_context(viewport={'width':width,'height':height},has_touch=touch,is_mobile=touch,service_workers='block',reduced_motion='reduce')
  p=ctx.new_page();p.set_default_timeout(120000);errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('**/expansion-config.js',lambda r:r.fulfill(body='const expansionConfig='+json.dumps(dict(publicKey=receipt['publicKey'],checkout='https://example.invalid')),content_type='application/javascript'))
  initial={"scores":[3,3]+[0]*22,"gifts":[True,True,True,False,False,False,False],"paid":[2,3],"edicts":[]}
  p.add_init_script("localStorage.setItem('wilds.chapter2.receipt',"+json.dumps(receipt['code'])+");for(let f=0;f<8;f++){localStorage.setItem('wilds.quest'+f,'2');localStorage.setItem('wilds.medals'+f,JSON.stringify("+json.dumps(initial)+"))}")
  p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('expansion.owned()')
  p.evaluate('()=>{for(let r=0;r<8;r++)loadLand(r)}');p.wait_for_function('()=>art.every(img=>img.naturalWidth)&&woodland.naturalWidth&&keeps.naturalWidth&&hosts.naturalWidth')
  nations=list(range(8)) if not touch else [0,3,7]
  for f in nations:
   result=p.evaluate("""f=>{seed=12;session='Story';faction=f;route=[f,...Array.from({length:24},(_,n)=>campaignEnemy(n,f))];battle(0,-1,false,true);if(typeof campaignGuide!=='undefined'&&campaignGuide)endCampaignGuide();run=false;fog.checked=false;
    const site=nodes.find(a=>a.castle&&a.o===1);site.tier=3;stock[0]=1000;sel=nodes.indexOf(site);openMarket(site);dirty=true;ui();refreshGuild()
    const cards=[...shop.querySelectorAll('button[data-kind=guild]')].map(b=>Number(b.dataset.role)),native=[...shop.querySelectorAll('button[data-kind=native]')].map(b=>Number(b.dataset.role)),shopNames=[...guildList.children].map(b=>b.childNodes[1].textContent)
    if(cards.join(',')!=='1,3,4,5,6'||native.join(',')!=='0,1,2,3'||shopNames.length!==5)throw Error('wrong roster')
    if(medals[f].paid.includes(2)||balance(f)!==3||licensed(f,0)||licensed(f,2))throw Error('incorrect startup refund')
    const oldCount=team.length,oldGold=stock[0];purchase(0);purchase(2);spendStar(0);spendStar(2)
    if(team.length!==oldCount||stock[0]!==oldGold||balance(f)!==3)throw Error('retired purchase')
    const enemySite=nodes.find(a=>a.o>1),budget={foe:1000};if(raiseCompany(enemySite,f,0,false,budget).length||raiseCompany(enemySite,f,2,false,budget).length||budget.foe!==1000)throw Error('retired AI recruit')
    // Encode exactly the two former guild recruits using their original
    // stable art and stats, not newly available cards.
    const legacy=[0,2].map(i=>{const u=spawn(site,i);trainSpecialist(u,f);u.initialSize=1;u.assigned=true;enter(u,site);return u});
    const old=legacy.map(u=>({i:u.i,skin:u.skin,title:u.title,hp:u.hp,max:u.max,atk:u.atk,speed:u.speed,range:u.range}));const saved=JSON.parse(JSON.stringify(capture()));
    saved.medals[f].paid.push(2);validateSave(saved);restore(saved);run=false;
    const restored=team.filter(u=>!u.guard&&[0,2].includes(u.i)&&u.o===1).map(u=>({i:u.i,skin:u.skin,title:u.title,hp:u.hp,max:u.max,atk:u.atk,speed:u.speed,range:u.range}));
    if(JSON.stringify(old)!==JSON.stringify(restored))throw Error('retired legacy stats/art changed')
    if(balance(f)!==3||medals[f].paid.includes(2))throw Error('duplicate old save charge')
    restore(saved);run=false;if(balance(f)!==3)throw Error('repeat refund changed balance')
    battle(0,-1,false,true);if(typeof campaignGuide!=='undefined'&&campaignGuide)endCampaignGuide();run=false;if(team.some(u=>!u.guard&&!u.boss&&[0,2].includes(u.i)))throw Error('retired unit carried into new battle')
    const home=nodes.find(a=>a.castle&&a.o===1);home.tier=3;sel=nodes.indexOf(home);openMarket(home);dirty=true;ui();return {f,cards,native,shopNames,legacy:restored.length,balance:balance(f)}
   }""",f)
   assert result['legacy']==2 and result['balance']==3,result
   if out and f==0:p.screenshot(path=str(Path(out)/f'roster-{width}.png'))
   print('PASS',width,result,flush=True)
  p.wait_for_function('()=>marchArt[0].naturalWidth>0')
  for foe in [0,1]:
   boss=p.evaluate("""foe=>{seed=12;session='Story';faction=3;route=[3,...Array(24).fill(foe)];battle(1);run=false;if(team.some(u=>u.boss))throw Error('intermediate base level boss should wait for finale');progress[3]=12;battle(13);run=false;const u=team.find(u=>u.boss);
    if(!u||u.skin!==nationalSkin(foe,2)||u.i!==[0,2][foe]||u.max!==84||Math.abs(u.atk-7.94)>.001||u.speed!==14)throw Error('wrong warden profile');
    // A named warden uses its dedicated atlas even without a legacy skin.
    // Compare against the generic combat role, not a second named warden.
    const design=bossVisual(u);
    if(!design||design.source[0]!==0||design.source[1]!==[2,5][foe])throw Error('wrong named art');
    const old={...u,boss:false};delete old.skin;const oldArt=miniature(old,76).toDataURL();const currentArt=miniature(u,76).toDataURL();
    const legacy={...u};delete legacy.skin;
    if(miniature(legacy,76).toDataURL()!==currentArt)throw Error('lost named warden art on legacy save');
    return {title:u.title,skin:u.skin,different:oldArt!==currentArt,role:u.i}
   }""",foe)
   assert boss['different'],boss
   print('PASS named warden uses native art without replacing combat type',width,boss,flush=True)
  assert not errors,errors;ctx.close()
 browser.close()
server.shutdown()
