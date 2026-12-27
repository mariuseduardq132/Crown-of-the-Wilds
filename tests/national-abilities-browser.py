"""Actual national ability medallions, rank wallet, field casts and fair AI.
Uses a disposable browser with the repository's existing synthetic DLC test
signer. No purchase, production license, personal profile or external account.
SCREENSHOTS is optional; all captured field units are controlled QA fixtures.
"""
import functools,http.server,json,os,subprocess,threading,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=os.environ.get('NATIONAL_SCREENSHOTS')
if out: Path(out).mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(root)))
threading.Thread(target=s.serve_forever,daemon=True).start()
license_fixture=json.loads(subprocess.check_output(['node','tests/local-checkout.mjs'],cwd=root))
engine=sys.argv[1] if len(sys.argv)>1 else 'chromium'
options={}
if engine=='chromium' and os.environ.get('CHROMIUM_PATH'):options={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']}
with sync_playwright() as pw:
 b=getattr(pw,engine).launch(**options)
 for W,H,mobile in ([(852,393,True),(393,852,True)] if os.environ.get('NATIONAL_MOBILE_ONLY') else [(1366,768,False),(852,393,True),(393,852,True)]):
  ctx=b.new_context(viewport={'width':W,'height':H},is_mobile=mobile,has_touch=mobile,service_workers='block',reduced_motion='no-preference');p=ctx.new_page();p.set_default_timeout(60000);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('**/expansion-config.js',lambda r:r.fulfill(body='const expansionConfig='+json.dumps(dict(publicKey=license_fixture['publicKey'],checkout='https://example.invalid')),content_type='application/javascript'))
  p.add_init_script("localStorage.setItem('wilds.chapter2.receipt',"+json.dumps(license_fixture['code'])+")")
  p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function('expansion.owned()')
  p.evaluate("()=>{faction=0;session='Story';medals[0].scores[0]=medals[0].scores[1]=medals[0].scores[2]=3;remember(0);showWorld();openGuild()}")
  p.wait_for_selector('#nationalUpgrade:visible')
  assert 'Rank I/III' in p.locator('#nationalUpgrade h3').inner_text()
  p.locator('#nationalUpgrade button').click();assert p.evaluate('nationalSpellRank(0)===2&&balance(0)===6&&nationalSpellRank(1)===1')
  p.locator('#nationalUpgrade button').click();assert p.evaluate('nationalSpellRank(0)===3&&balance(0)===1&&validMedals(medals)')
  assert p.locator('#nationalUpgrade button').is_disabled()
  if out:p.locator('#guild').screenshot(path=str(Path(out)/f'{W}-rank.jpg'))
  assert p.evaluate('guild.scrollWidth<=guild.clientWidth+1&&Array.from(document.querySelector("#nationalUpgrade").children).every(el=>el.getBoundingClientRect().bottom<=document.querySelector("#nationalUpgrade").getBoundingClientRect().bottom+1)')
  p.reload();p.wait_for_function('expansion.owned()');assert p.evaluate('nationalSpellRank(0)===3&&balance(0)===1')
  p.evaluate('()=>{for(let f=0;f<8;f++)loadLand(f)}');p.wait_for_function('()=>art.every(img=>img.naturalWidth)&&terrainTwo.naturalWidth&&keeps.naturalWidth&&newArt.naturalWidth')
  print('PASS',W,H,'actual guild click, shared star wallet, rank reload',flush=True)
  for f in ([] if os.environ.get('NATIONAL_AI_ONLY') else [int(os.environ['NATIONAL_CASE'])] if 'NATIONAL_CASE' in os.environ else range(8)):
   setup=p.evaluate('''f=>{faction=f;session='Story';route=[f,...Array.from({length:24},(_,j)=>campaignEnemy(j,f))];quality.value='High';battle(0,-1,false,true);if(typeof campaignGuide!=='undefined'&&campaignGuide)endCampaignGuide();run=false;paused=false;fog.checked=false;stock[1]=25;time=10;readyAt=0;state.nationalReadyAt=1000;for(const budget of Object.values(state.realms||{}))budget.nationalReadyAt=1000;
    const a=nodes.find(a=>a.o===1&&a.castle),e=nodes.find(a=>a.o>1&&a.castle);const friends=[0,5,6].includes(f),src=friends?a:e,nation=architecture(src);
    const lane=lanes[Math.floor(lanes.length/2)],point=f===4?{x:e.x,y:e.y}:walkablePoint(lane[Math.floor(lane.length/2)]);
    team.length=0;for(let i=0;i<3;i++){const u=enlist(src,nation,0);Object.assign(u,{x:clamp(point.x+(f===3?-28+i*28:-9+i*9),8,632),y:clamp(point.y+9,8,324),inside:-1,home:null,dest:null,path:[],hp:f===3?u.hp:Math.min(u.hp,4),poison:f===3?0:5,assigned:true});u.protect=0;}
    if(f===3){const hero=enlist(e,architecture(e),0);Object.assign(hero,{boss:true,inside:-1,x:point.x,y:clamp(point.y+35,8,324),home:null,dest:null,path:[]})}
    field=team.filter(u=>!sheltered(u));view.z=1.5;aim(point.x-640/view.z/2,point.y-332/view.z/2);cameraTarget=null;draw();ui();
    return {point,side:src.o,nation,initial:team.map(({id,hp,o,nation,boss})=>({id,hp,o,nation,boss})),garrison:e.n,e:nodes.indexOf(e),rank:nationalSpellRank(f)}
   }''',f)
   p.wait_for_function('()=>ground&&keeps.naturalWidth&&art[0].naturalWidth&&sheet.naturalWidth&&newArt.naturalWidth')
   assert p.locator('#magic').is_enabled(),(W,f,p.locator('#magic').get_attribute('aria-label'))
   assert (f==0 and 'Rank III' in p.locator('#magic').get_attribute('aria-label')) or (f!=0 and 'Rank I' in p.locator('#magic').get_attribute('aria-label'))
   # Use the actual medallion and canvas pointer event for the cast, not a
   # screenshot composite or a replacement renderer. Stop RAF simulation
   # immediately afterward so the fixed-time VFX is deterministic.
   p.locator('#magic').tap() if mobile else p.locator('#magic').click()
   assert p.locator('#magic').get_attribute('aria-pressed')=='true'
   coords=p.evaluate('''p=>{const r=map.getBoundingClientRect(),x=(p.x-view.x)*view.z/640,y=(p.y-view.y)*view.z/332;return matchMedia('(pointer:coarse) and (orientation:portrait)').matches?[r.x+(1-y)*r.width,r.y+x*r.height]:[r.x+x*r.width,r.y+y*r.height]}''',setup['point'])
   if out:
    p.evaluate('p=>{pointer=p;draw()}',setup['point']);p.locator('#game article').screenshot(path=str(Path(out)/f'{W}-{f}-target.png'))
   if mobile:p.touchscreen.tap(*coords)
   else:p.mouse.click(*coords)
   p.evaluate('()=>{run=false;draw();ui()}')
   result=p.evaluate('''()=>({spent:stock[1],readyAt,wave,team:team.map(({id,hp,o,nation,boss,frozen,poison,haste,converted})=>({id,hp,o,nation,boss,frozen,poison,haste,converted})),nodes:nodes.map(a=>a.n),time})''')
   assert result['wave'] and result['wave']['key']=='spell'+str(f), (W,f,coords,result,p.locator('#magic').get_attribute('aria-label'))
   assert result['spent']<9 and result['readyAt']-result['time']>=21,(W,f,result)
   if f==0:assert all(u['hp']>4 for u in result['team'])
   if f==1:assert all(u['frozen']>=14 for u in result['team'])
   if f==2:assert all(u['poison']>=6.8 for u in result['team'])
   if f==3:assert sum(u['o']==1 for u in result['team'])==1 and any(u['boss'] and u['o']!=1 for u in result['team']),(setup,result);assert len(result['team'])==len(setup['initial']),(setup,result)
   if f==4:assert result['nodes'][setup['e']]<=setup['garrison']-14,(setup,result)
   if f==5:assert all(u['hp']>4 and u['poison']==0 for u in result['team'])
   if f==6:assert all(u['haste']>=20 for u in result['team'])
   if f==7:assert all(u['hp']<4 for u in result['team'])
   if out:
    p.evaluate('()=>{time=wave.start+.24;run=false;draw()}');p.locator('#game article').screenshot(path=str(Path(out)/f'{W}-{f}-cast.png'))
   print('PASS',W,f,'real medallion pointer cast, ranked effect and mana/cooldown',flush=True)
  ai=p.evaluate('''()=>{session='Skirmish';faction=0;custom={rich:1,count:1,land:0,house:0};route=[0,...Array(24).fill(1)];battle(0);run=false;paused=false;time=20;state.foeMana=25;state.peace=0;const a=nodes.find(a=>a.o===1),e=nodes.find(a=>a.o===2&&a.castle);team.length=0;
   const troops=Array.from({length:4},()=>enlist(a,0,0));for(let i=0;i<troops.length;i++){const u=troops[i];Object.assign(u,{x:e.x+i*4,y:e.y+15,inside:-1,home:null,dest:null,path:[]})}
   field=troops;driveNationalAI();const first=state.foeMana,cool=state.nationalReadyAt,frozen=troops.every(u=>u.frozen===24);time+=3;state.foeMana=25;driveNationalAI();const held=state.foeMana;const save=JSON.parse(JSON.stringify(capture()));return {first,cool,frozen,held,saved:validateSave(save).state.nationalReadyAt}
  }''')
  assert ai=={'first':7,'cool':42,'frozen':True,'held':25,'saved':42},ai
  # Every opposing nation must have an achievable, meaningful cast. In this
  # disposable fixture only, position native soldiers where ordinary armies
  # would contest a stronghold, then invoke the production AI decision.
  for f in range(8):
   actual=p.evaluate('''f=>{session='Skirmish';faction=(f+1)%8;custom={rich:1,count:1,land:f,house:0};route=[faction,...Array(24).fill(f)];battle(0);run=false;paused=false;time=20;state.foeMana=25;state.peace=0;
    const home=nodes.find(a=>a.o===1&&a.castle),base=nodes.find(a=>a.o===2&&a.castle),friendly=[0,5,6].includes(f),src=friendly?base:home,center=base;team.length=0;let group=[];
    if(f===4){const scout=enlist(base,f,0);Object.assign(scout,{x:home.x,y:clamp(home.y+25,8,324),inside:-1,home:null,dest:null,path:[]})}
    else for(let i=0;i<3;i++){const u=enlist(src,architecture(src),0);Object.assign(u,{x:clamp(center.x-12+i*12,8,632),y:clamp(center.y+18,8,324),inside:-1,home:null,dest:friendly?home:null,path:[],hp:friendly?1:u.hp,poison:0});group.push(u)}
    const before=nodes.filter(a=>a.o===1).map(a=>a.n),hp=group.map(u=>u.hp);field=team.filter(u=>!sheltered(u));driveNationalAI();
    const expected=f===0?group.every(u=>u.hp>1):f===1?group.every(u=>u.frozen===24):f===2?group.every(u=>u.poison===7):f===3?group.filter(u=>u.o===2).length===1:f===4?nodes.filter(a=>a.o===1).some((a,i)=>before[i]-a.n>=15):f===5?group.every(u=>u.hp>1&&u.poison===0):f===6?group.every(u=>u.haste===30):group.every((u,i)=>hp[i]-u.hp===7);
    return {mana:state.foeMana,cooldown:state.nationalReadyAt,key:nationalWaves.at(-1)?.key,expected}
   }''',f)
   assert actual=={'mana':7,'cooldown':42,'key':'spell'+str(f),'expected':True},(f,actual)
  print('PASS',W,H,'all 8 real AI national effects and own mana treasury',flush=True)
  assert not errors,errors
  print('PASS',W,H,'AI uses same local mana, cooldown, save validation',flush=True)
  ctx.close()
 b.close()
s.shutdown()
