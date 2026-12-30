"""Actual game render across all named bosses, all facings and quality buckets.
Legacy regular fixtures deliberately invoke the existing save-resume world entry;
royal encounters spawn through the real last-hostile-site gate. Nothing is saved
outside the isolated browser context. Screen captures use the actual map draw.
"""
import os, http.server, threading, json, subprocess, hashlib, base64, re
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
class Server(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args):super().__init__(*args,directory=str(ROOT))
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),Server)
threading.Thread(target=server.serve_forever,daemon=True).start()
receipt=json.loads(subprocess.check_output(['node','tests/local-checkout.mjs'],cwd=ROOT))
out=Path(os.environ.get('BOSS_SCREENSHOTS', '/tmp/named-bosses'));out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 kw={'executable_path':os.environ['CHROMIUM_PATH'],'args':['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']} if os.environ.get('CHROMIUM_PATH') else {}
 browser=pw.chromium.launch(**kw)
 for width,height,touch in [(1366,768,False),(844,390,True)]:
  ctx=browser.new_context(viewport={'width':width,'height':height},has_touch=touch,is_mobile=touch,service_workers='block')
  page=ctx.new_page();page.set_default_timeout(120000);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.route('**/expansion-config.js',lambda r:r.fulfill(body='const expansionConfig='+json.dumps(dict(publicKey=receipt['publicKey'],checkout='https://example.invalid')),content_type='application/javascript'))
  page.add_init_script("localStorage.setItem('wilds.chapter2.receipt',"+json.dumps(receipt['code'])+");for(let f=0;f<8;f++)localStorage.setItem('wilds.quest'+f,'24')")
  page.goto(f'http://127.0.0.1:{server.server_port}/');page.wait_for_function('expansion.owned()')
  page.evaluate('()=>{for(let r=0;r<4;r++)loadLand(r)}'); page.wait_for_function('()=>marchArt.every(x=>x.naturalWidth)&&art.slice(0,4).every(img=>img.naturalWidth)&&woodland.naturalWidth&&keeps.naturalWidth')
  fixtures=page.evaluate("""()=>{const result=[],found=new Set();for(let f=0;f<8;f++)for(let j=1;j<24;j+=2){const en=campaignEnemy(j,f),title=f<4&&j===11?'Varkhul':en===3&&j<12?(j<6?'Morga':'Seneth'):wardens[en];if(!found.has(title)){found.add(title);result.push({f,j,title,royal:false})}}return [...result,{f:3,j:9,title:'Thornheart',royal:true},{f:3,j:10,title:'Winter Maw',royal:true},{f:3,j:11,title:'Glass Fang',royal:true},{f:0,j:11,title:'Varkhul',royal:true}]}""")
  assert len({f['title'] for f in fixtures})==11,fixtures
  title_hashes={};meta=[]
  for fixture in fixtures:
   slug=re.sub(r'[^a-z0-9]+','-',fixture['title'].lower()).strip('-')+('-royal' if fixture['royal'] else '')
   info=page.evaluate("""({f,j,title,royal})=>{seed=12;session='Story';faction=f;route=[0,...Array.from({length:24},(_,n)=>campaignEnemy(n,f))];battle(j,-1,!royal,true);run=false;paused=true;fog.checked=false;quality.value='High';document.getElementById('menuMotion').value='off';
    if(royal){const r=state.royal;const anchor=r.anchor;for(let i=0;i<nodes.length;i++)if(i!==anchor)nodes[i].o=1;royalFinaleTick()}
    const u=team.find(v=>v.boss&&v.title===title&&(!royal||v.royalBoss));if(!u)throw Error('Missing actual encounter '+title);const a=nodes.find(n=>n===u.home)||nodes[state.royal?.anchor]||nodes.find(n=>n.o>1&&n.castle)||nodes[0];
    const p=siegePosition(u,a);Object.assign(u,{x:p.x,y:p.y,heading:'south',face:1,hit:0,pace:0,inside:-1});view.z=1;view.x=view.y=0;draw();loop.still=true;return {id:u.id,title:u.title,hp:u.hp,royal:!!u.royalBoss,x:u.x,y:u.y}}""",fixture)
   page.wait_for_function('()=>ground&&keeps.naturalWidth&&hamlets.naturalWidth&&marchArt.every(x=>x.naturalWidth)')
   # Test every direction/preset using actual spawned combatant; don't modify roster.
   results=page.evaluate("""id=>{const u=team.find(v=>v.id===id),before=JSON.stringify(u),p=bossVisual(u),r=[];for(const size of [76,152,228])for(const [heading,face] of [['south',1],['north',1],['east',1],['east',-1]]){const copy={...u,heading,face},im=miniature(copy,size,classOf(copy),false),same=im===miniature(copy,size,classOf(copy),false);r.push({size,heading,face,anchor:im.footAnchor,same,src:im.toDataURL('image/png')})}return {p:p.id,entries:r,unchanged:JSON.stringify(u)===before,bytes:atlasCache.detailBytes}}""",info['id'])
   assert results['unchanged'] and results['bytes']<=12*1024*1024 and all(e['same'] and 0.60<=e['anchor']<=1 for e in results['entries']),str((slug,results['p'],[(e['heading'],e['size'],e['anchor'],e['same']) for e in results['entries']]))
   key=hashlib.sha256(results['entries'][0]['src'].encode()).hexdigest()
   if fixture['royal']:assert key==title_hashes[info['title']],(slug,key,title_hashes[info['title']])
   else:
    assert key not in title_hashes.values(),slug;title_hashes[info['title']]=key
    for e in results['entries']:
     if e['size']==228: (out/f'{slug}-{e["heading"]}-{e["face"]}.png').write_bytes(base64.b64decode(e['src'].split(',',1)[1]))
   coords=page.evaluate("""id=>{const u=team.find(v=>v.id===id);draw();loop.still=true;const r=map.getBoundingClientRect();return {x:r.left+(u.x-view.x)*r.width/640*view.z,y:r.top+(u.y-view.y)*r.height/332*view.z,scale:r.width/640*view.z}}""",info['id'])
   if width==1366 or fixture['royal']:page.screenshot(path=str(out/f'{slug}-{width}-overview.png'))
   if width==1366:
    detail=page.evaluate("""id=>{const u=team.find(v=>v.id===id);view.z=2.8;view.x=clamp(u.x-640/view.z/2,0,640-640/view.z);view.y=clamp(u.y-332/view.z/2,0,332-332/view.z);draw();loop.still=true;const r=map.getBoundingClientRect();return{x:r.left+(u.x-view.x)*r.width/640*view.z,y:r.top+(u.y-view.y)*r.height/332*view.z,scale:r.width/640*view.z}}""",info['id']);page.screenshot(path=str(out/f'{slug}-{width}-detail.png'));meta.append({'slug':slug,'title':info['title'],'royal':fixture['royal'],'overview':coords,'detail':detail})
   print('PASS',width,slug,info['hp'],'original HP; 12 cached directional/size entries',flush=True)
   assert not errors,errors
  if width==1366:(out/'meta.json').write_text(json.dumps(meta))
  ctx.close()
 browser.close()
server.shutdown()
