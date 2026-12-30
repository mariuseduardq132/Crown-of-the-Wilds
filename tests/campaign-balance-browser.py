"""Actual game entry, isolated test-entitlement save/reload and representative campaign plays.
Run with CHROMIUM_PATH pointing to a local Chromium executable, or use installed Playwright Chromium.
No external checkout or user profile is accessed."""
from pathlib import Path
import http.server, threading, os, subprocess, json
from campaign_entry import start_campaign
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
class Quiet(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(root))
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 kwargs={'executable_path':os.environ['CHROMIUM_PATH']} if os.environ.get('CHROMIUM_PATH') else {}
 browser=pw.chromium.launch(**kwargs)
 ctx=browser.new_context(viewport={'width':1366,'height':768},service_workers='block')
 page=ctx.new_page();page.set_default_timeout(120000)
 errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 receipt=json.loads(subprocess.check_output(['node','tests/local-checkout.mjs'],cwd=root))
 config={'publicKey':receipt['publicKey'],'checkout':'https://example.invalid'}
 page.route('**/expansion-config.js',lambda route:route.fulfill(body='const expansionConfig='+json.dumps(config),content_type='application/javascript'))
 page.add_init_script('localStorage.setItem("wilds.chapter2.receipt",'+json.dumps(receipt['code'])+'); for(let f=0;f<8;f++)localStorage.setItem("wilds.quest"+f,"24");')
 page.goto('http://127.0.0.1:%s/'%server.server_port)
 page.wait_for_function('expansion.owned()')
 start_campaign(page);page.locator('.flag').first.click()
 if page.is_visible('#awakening'): page.locator('#awakening .omit').click()
 comparison=page.evaluate('''()=>{
 const enter=(f,j)=>{seed=12;session='Story';faction=f;route=[f,...Array.from({length:24},(_,n)=>campaignEnemy(n,f))];battle(j);run=false}
 const snapshot=()=>({map:nodes.map(a=>[a.x,a.y,!!a.castle,!!a.tower]),roads:lanes.map(l=>l.map(p=>[p.x,p.y])),owners:nodes.map(a=>a.o),deadline:state.deadline,stock:stock.slice(),selected:sel});
 const adjust=adjustStartingTerritory;
 adjustStartingTerritory=()=>{};enter(1,5); const before=snapshot();const old=JSON.parse(JSON.stringify(capture()));
 adjustStartingTerritory=adjust;enter(1,5); const fresh=snapshot();
 if(JSON.stringify(before.map)!==JSON.stringify(fresh.map)||JSON.stringify(before.roads)!==JSON.stringify(fresh.roads)||before.deadline!==fresh.deadline)throw Error('map changed');
 if(fresh.owners.filter(o=>o===1).length!==3||before.owners.filter(o=>o===1).length<fresh.owners.filter(o=>o===1).length)throw Error('curated large-map ownership');
 restore(old);run=false;const restored=snapshot();
 if(JSON.stringify(restored.owners)!==JSON.stringify(before.owners)||restored.selected!==before.selected||restored.deadline!==before.deadline)throw Error('old battle changed');
 enter(1,5);const saved=JSON.parse(JSON.stringify(capture()));restore(saved);run=false;
 if(JSON.stringify(snapshot().owners)!==JSON.stringify(fresh.owners))throw Error('new save changed');
 if(state.origin!==fresh.selected||nodes[state.origin].o!==1)throw Error('home lost');
 return {base:before.owners.filter(o=>o===1).length,fresh:fresh.owners.filter(o=>o===1).length,saved:restored.owners.filter(o=>o===1).length};
 }''')
 print('PASS actual campaign entry and old/new save roundtrip',comparison,flush=True)
 # Deterministic game-only probe on the actual browser runtime and loaded art.
 cases=[(1,6,1),(3,3,2),(4,3,1)]
 for f,mission,d in cases:
  result=page.evaluate('''([f,j,d])=>{
   const random=Math.random;let value=31+f*100+j;Math.random=()=>((value=(Math.imul(value,1664525)+1013904223)>>>0)/4294967296);
   try{
    seed=12;session='Story';faction=f;route=[f,...Array.from({length:24},(_,n)=>campaignEnemy(n,f))];difficulty.selectedIndex=d;battle(j);run=false;
    if(game.hidden||level!==j||nodes[sel].o!==1)throw Error('entry '+j);
    const before=nodes.filter(a=>a.o===1).length;let target=null;
    for(let round=0;round<180&&!end;round++){
     const bases=nodes.filter(a=>a.o===1&&operational(a));const distance=(a,b)=>paths[nodes.indexOf(a)][nodes.indexOf(b)].d,near=b=>Math.min(...bases.map(a=>distance(a,b)));
     if(!target||target.o===1){const gates=[...new Set(bases.flatMap(a=>paths[nodes.indexOf(a)].map(p=>p.p.find(v=>nodes.includes(v)&&v.o!==1))).filter(Boolean))];target=gates.sort((a,b)=>near(a)-near(b))[0]}
     if(target&&bases.length){const a=bases.sort((a,b)=>distance(a,target)-distance(b,target))[0];sel=nodes.indexOf(a);
      if(stock[0]>=300&&emptySlot(a)&&!built(a,0)){charge(plotCosts[0]);placeBuilding(a,0,emptySlot(a))}
      if(stock[0]>=520&&a.tier<3)buyTier(a,stock,0)
      if(stock[0]>=220&&emptySlot(a)&&squadCount()>=squadLimit()){charge(plotCosts[5]);placeBuilding(a,5,emptySlot(a))}
      for(let k=0;k<4&&squadCount()<squadLimit();k++){if(a.castle&&stock[0]>=120&&k%2===0)levy(1);else if(a.tier>=2&&stock[0]>=180)levy(2);else if(a.castle&&stock[0]>=120&&k%2)levy(1);else if(a.tower)recruit(5);else levy(0)}
      if(f===3&&time>=readyAt&&stock[1]>=NATIONAL_MANA){
       const visible=team.find(u=>u.o>1&&seen(u)&&nationalIsOrdinary(u)&&team.some(v=>v.o===1&&dist(v,u)<65));
       if(visible)cast({x:visible.x,y:visible.y});
      }
      const army=team.filter(u=>u.o===1&&u.hp>0&&!nodes[u.inside]?.rebuilding&&u.dest!==target);marchUnits(army,target)
     }
     for(let i=0;i<60&&!end;i++)tick(.05)
    }
    const score={f,mission:j+1,d,before,result:end?victory?'win':'loss':'timeout',time:Math.round(time),stars:end&&victory?missionScore():0,remaining:owned().length,sites:nodes.length};
    if(team.some(u=>!Number.isFinite(u.x+u.y+u.hp)))throw Error('nonfinite soldier');
    run=false;draw();return score;
   }finally{Math.random=random}
  }''',[f,mission-1,d])
  print('Browser play',result,flush=True)
  assert result['result']=='win' and 1<=result['stars']<=3,result
  # Screenshots only from this isolated QA page, not from any player's save.
  if f==1 and os.environ.get('BALANCE_SCREENSHOT'):page.screenshot(path=os.environ['BALANCE_SCREENSHOT'])
 assert not errors,errors
 browser.close()
