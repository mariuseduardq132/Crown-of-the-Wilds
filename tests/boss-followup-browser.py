"""Real game entrypoint boss scale/depth, health HUD, and articulated poses.
Fixtures invoke actual campaign/legacy/royal encounter entry and use real
strike events. Captures are original map renders, not composited mock-ups.
"""
import os,http.server,threading,json,subprocess,base64,re
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(ROOT))
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server);threading.Thread(target=server.serve_forever,daemon=True).start()
receipt=json.loads(subprocess.check_output(['node','tests/local-checkout.mjs'],cwd=ROOT))
out=Path(os.environ.get('BOSS_SCREENSHOTS','/tmp/boss-followup'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 opts={'args':['--no-sandbox','--disable-dev-shm-usage']}
 if os.environ.get('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
 b=pw.chromium.launch(**opts)
 for width,height,mobile in [(1366,768,False),(844,390,True)]:
  ctx=b.new_context(viewport={'width':width,'height':height},has_touch=mobile,is_mobile=mobile,service_workers='block');p=ctx.new_page();p.set_default_timeout(120000);errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
  p.route('**/expansion-config.js',lambda r:r.fulfill(body='const expansionConfig='+json.dumps(dict(publicKey=receipt['publicKey'],checkout='https://example.invalid')),content_type='application/javascript'))
  p.add_init_script("localStorage.setItem('wilds.chapter2.receipt',"+json.dumps(receipt['code'])+");for(let f=0;f<8;f++)localStorage.setItem('wilds.quest'+f,'24')")
  p.goto(f'http://127.0.0.1:{server.server_port}/');p.wait_for_function('expansion.owned()');p.evaluate('()=>{for(let r=0;r<4;r++)loadLand(r)}');p.wait_for_function('()=>marchArt.every(x=>x.naturalWidth)&&art.slice(0,4).every(img=>img.naturalWidth)&&woodland.naturalWidth&&keeps.naturalWidth')
  fixtures=p.evaluate("""()=>{const result=[],found=new Set();for(let f=0;f<8;f++)for(let j=1;j<24;j+=2){const en=campaignEnemy(j,f),title=f<4&&j===11?'Varkhul':en===3&&j<12?(j<6?'Morga':'Seneth'):wardens[en];if(!found.has(title)){found.add(title);result.push({f,j,title,royal:false})}}return [...result,{f:3,j:9,title:'Thornheart',royal:true},{f:3,j:10,title:'Winter Maw',royal:true},{f:3,j:11,title:'Glass Fang',royal:true},{f:0,j:11,title:'Varkhul',royal:true}]}""")
  assert len({f['title'] for f in fixtures})==11;meta=[]
  for f in fixtures:
   slug=re.sub(r'[^a-z0-9]+','-',f['title'].lower()).strip('-')+('-royal' if f['royal'] else '')
   info=p.evaluate("""({f,j,title,royal})=>{seed=12;session='Story';faction=f;route=[0,...Array.from({length:24},(_,n)=>campaignEnemy(n,f))];battle(j,-1,!royal,true);run=false;paused=true;fog.checked=false;quality.value='High';document.getElementById('menuMotion').value='off';
    if(royal){const r=state.royal;const anchor=r.anchor;for(let i=0;i<nodes.length;i++)if(i!==anchor)nodes[i].o=1;royalFinaleTick()}
    const u=team.find(v=>v.boss&&v.title===title&&(!royal||v.royalBoss));if(!u)throw Error('Missing actual encounter '+title);const a=nodes.find(n=>n===u.home)||nodes[state.royal?.anchor]||nodes.find(n=>n.o>1&&n.castle)||nodes[0];
    const p=siegePosition(u,a);Object.assign(u,{x:p.x,y:p.y,heading:'south',face:1,hit:0,pace:0,inside:-1});view.z=1;view.x=view.y=0;draw();loop.still=true;return {id:u.id,title:u.title,hp:u.hp,royal:!!u.royalBoss,x:u.x,y:u.y,size:troopDisplaySize(u,u.nation??enemy)}}""",f)
   p.wait_for_function('()=>ground&&keeps.naturalWidth&&hamlets.naturalWidth')
   assert info['size']==(35 if f['royal'] else 25),info
   hud=p.evaluate("""()=>{const box=document.getElementById('bossHealth'),track=document.getElementById('bossHealthTrack'),a=box.getBoundingClientRect(),o=objective.getBoundingClientRect(),m=map.getBoundingClientRect();return {name:document.getElementById('bossHealthName').textContent,value:track.getAttribute('aria-valuenow'),max:track.getAttribute('aria-valuemax'),hidden:box.hidden,click:getComputedStyle(box).pointerEvents,safe:a.top>=o.bottom-1&&a.left>=m.left&&a.right<=m.right,top:a.top,bottom:o.bottom}}""")
   assert hud['name']==info['title'] and hud['value']==hud['max'] and not hud['hidden'] and hud['click']=='none' and hud['safe'],(width,slug,hud)
   result=p.evaluate("""id=>{const u=team.find(v=>v.id===id),before=JSON.stringify(u),design=bossVisual(u),checks=[];let warm=0;for(const [heading,face,axis] of [['south',1,3],['north',1,2],['east',1,1],['east',-1,0]]){const copy={...u,heading,face},im=miniature(copy,152,classOf(copy),true),walk=['walk',1,.95],strike=['strike',0,1],a=bossAnimFrame(im,design,axis,walk),b=bossAnimFrame(im,design,axis,strike),ab=a.getContext('2d').getImageData(0,0,a.width,a.height).data,bb=b.getContext('2d').getImageData(0,0,b.width,b.height).data;let changed=0;for(let i=0;i<ab.length;i+=4)if(ab[i]!==bb[i]||ab[i+1]!==bb[i+1]||ab[i+2]!==bb[i+2]||ab[i+3]!==bb[i+3])changed++;const t=performance.now();for(let i=0;i<1000;i++)bossAnimFrame(im,design,axis,i%2?walk:strike);warm+=performance.now()-t;checks.push({changed,same:a===bossAnimFrame(im,design,axis,walk),pad:a.bossPad,anchor:im.footAnchor,projection:bossProjection(im)===bossProjection(im)})}return {checks,warm,bytes:bossAnimBytes,unchanged:JSON.stringify(u)===before}}""",info['id'])
   assert all(c['changed']>200 and c['same'] and c['pad']>0 and c['projection'] and .60<=c['anchor']<=1 for c in result['checks']) and result['bytes']<=12*1024*1024 and result['unchanged'],(slug,result)
   coords=p.evaluate("""id=>{const u=team.find(v=>v.id===id);draw();loop.still=true;const r=map.getBoundingClientRect();return {x:r.left+(u.x-view.x)*r.width/640*view.z,y:r.top+(u.y-view.y)*r.height/332*view.z,scale:r.width/640*view.z}}""",info['id'])
   if width==1366 or f['royal']:p.screenshot(path=str(out/f'{slug}-{width}-overview.png'))
   if width==1366:
    detail=p.evaluate("""id=>{const u=team.find(v=>v.id===id);view.z=2.8;view.x=clamp(u.x-640/view.z/2,0,640-640/view.z);view.y=clamp(u.y-332/view.z/2,0,332-332/view.z);draw();loop.still=true;const r=map.getBoundingClientRect();return {x:r.left+(u.x-view.x)*r.width/640*view.z,y:r.top+(u.y-view.y)*r.height/332*view.z,scale:r.width/640*view.z}}""",info['id'])
    p.screenshot(path=str(out/f'{slug}-{width}-detail.png'));meta.append({'slug':slug,'title':info['title'],'royal':f['royal'],'overview':coords,'detail':detail})
    if not f['royal']:
     # The renderer sees authored movement via the exact existing gait clock.
     # These fixture frames reposition no sprite anchor and use the real draw.
     p.evaluate("""id=>{const u=team.find(v=>v.id===id);document.getElementById('menuMotion').value='on';u.heading='east';u.face=1;u.pace=.95;u.lastAttack=time-10;u.aimTime=time-10;u.hit=0;u.gait=Math.PI/4;draw();loop.still=true}""",info['id']);p.screenshot(path=str(out/f'{slug}-walk-a.png'))
     p.evaluate("""id=>{const u=team.find(v=>v.id===id);u.gait=5*Math.PI/4;draw();loop.still=true}""",info['id']);p.screenshot(path=str(out/f'{slug}-walk-b.png'))
     p.evaluate("""id=>{const u=team.find(v=>v.id===id);u.pace=0;u.aimTime=time;u.cd=.04;draw();loop.still=true}""",info['id']);p.screenshot(path=str(out/f'{slug}-wind.png'))
     event=p.evaluate("""id=>{const u=team.find(v=>v.id===id),site=nodes.find(n=>n.o===1),target=spawn(site,1,500);Object.assign(target,{x:u.x+Math.min(12,u.range*.5),y:u.y,inside:-1,home:null,pace:0});u.cd=0;const hp=target.hp;strike(u,target);u.hit=0;draw();loop.still=true;return {event:u.lastAttack===time,damage:hp-target.hp,head:u.heading}}""",info['id']);assert event['event'] and event['damage']>0,event
     p.screenshot(path=str(out/f'{slug}-strike.png'))
   print('PASS',width,slug,info['size'],hud['name'],[c['changed'] for c in result['checks']],round(result['warm'],2),flush=True)
   assert not errors,errors
  if width==1366:(out/'meta.json').write_text(json.dumps(meta))
  # Actual royal encounter: incoming strike alters HP; serialize active battle,
  # restore, then hide on fog / modal / death. No modifications to source data.
  status=p.evaluate("""()=>{session='Story';faction=3;route=[3,...Array.from({length:24},(_,n)=>campaignEnemy(n,3))];battle(10,-1,false,true);run=false;paused=true;fog.checked=false;const r=state.royal;for(let i=0;i<nodes.length;i++)if(i!==r.anchor)nodes[i].o=1;royalFinaleTick();const u=team.find(v=>v.royalBoss);const site=nodes.find(n=>n.o===1),a=spawn(site,1,500);Object.assign(a,{x:u.x-8,y:u.y,inside:-1,home:null});a.cd=0;const original=u.hp;strike(a,u);const damaged=u.hp;draw();ui();const track=document.getElementById('bossHealthTrack'),fill=document.getElementById('bossHealthFill'),value=track.getAttribute('aria-valuenow'),expected=Math.ceil(damaged),ratio=fill.style.transform,save=JSON.parse(JSON.stringify(capture()));validateSave(save);restore(save);run=false;paused=true;fog.checked=false;draw();ui();const restored=team.find(v=>v.royalBoss),ok=restored.hp===damaged&&track.getAttribute('aria-valuenow')===value;return {original,damaged,value,expected,ratio,ok,id:restored.id}}""")
  assert status['damaged']<status['original'] and int(status['value'])==status['expected'] and status['ok'],status
  p.screenshot(path=str(out/f'live-damage-restored-{width}.png'))
  hidden=p.evaluate("""id=>{const u=team.find(v=>v.id===id),box=document.getElementById('bossHealth');fog.checked=true;const original=lights;lights=[];updateBossHud();const fogged=box.hidden;lights=original;fog.checked=false;updateBossHud();const normal=!box.hidden;options.showModal();updateBossHud();const modal=box.hidden;options.close();updateBossHud();u.hp=0;royalFinaleTick();updateBossHud();return {fogged,normal,modal,dead:box.hidden}}""",status['id'])
  assert all(hidden.values()),hidden;assert not errors,errors;print('PASS HUD damage/save/fog/modal/death',width,status,hidden,flush=True)
  ctx.close()
 b.close()
server.shutdown()
