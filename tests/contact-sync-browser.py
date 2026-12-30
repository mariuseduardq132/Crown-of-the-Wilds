"""Real battle loop, deterministic sim ticks and renderer."""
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
  p=b.new_page(viewport={'width':W,'height':H},is_mobile=touch,has_touch=touch,service_workers='block');errors=[];p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(f'http://127.0.0.1:{s.server_port}/');p.wait_for_function("typeof battle==='function'")
  p.wait_for_function('()=>hamlets.naturalWidth&&keeps.naturalWidth&&sheet.naturalWidth&&newArt.naturalWidth')
  p.evaluate("()=>{unlockGameAudio()}")
  for preset,motion,volume in [('High','on',65),('Low','on',65),('High','off',0)]:
   for n,r,boss in [(2,2,False),(5,0,True),(0,1,False)]:
    data=p.evaluate("""([preset,motion,volume,n,r,boss])=>{
     faction=2;session='Skirmish';custom={land:2,count:1,house:0,rich:1};route=Array(15).fill(1);quality.value=preset;seed=12;battle(0)
     run=false;paused=false;fog.checked=false;menuMotion.value=motion;menuMotion.dispatchEvent(new Event('change'));team=[];field=[];state.peace=0;ai=100
     effects.value=volume;syncGameAudio()
     const a=nodes.find(n=>n.o===1&&n.castle),b=nodes.find(n=>n.o===2&&n.castle)
     seed=12;const u=enlist(a,n,r),t=enlist(b,1,0)
     for(const v of [u,t])Object.assign(v,{x:220,y:165,inside:-1,path:[],dest:null,cd:0,hp:200,max:200,hit:0,lastAttack:-100,aimTime:-100})
     Object.assign(u,{boss,phase:.4,title:boss?'Leviathan':'',heading:'east',face:1})
     t.frozen=time+10;t.x+=r===1?Math.min(50,u.range-1):15
     field=team.slice();view.z=1;aim(0,0);cameraTarget=null
     const paint=drawFighter,poses=[]
     drawFighter=(...args)=>{
      if(args[0]===u)poses.push([time+0,args[9],args[10]])
      return paint(...args)
     }
     const resolve=strike,transactions=[]
     strike=(a,b)=>{
      const hp=b.hp
      resolve(a,b)
      if(a===u&&b===t)transactions.push([time+0,hp-b.hp,a.cd])
     }
     const hits=[],old=projectileImpact,orig=cue,events=[],calls=[]
     projectileImpact=(g,f,...args)=>{if(f.impactStyle&&f.ttl===f.duration)hits.push(time+0);return old(g,f,...args)}
     cue=k=>{if(['arrow','heavy-clash','shield-clash','melee','spell-hit'].includes(k))calls.push(time+0);return orig(k)}
     effectLast.clear();combatAudioAt=-Infinity
     // damageOf rolls criticals with Math.random separately from map seed.
     const random=Math.random
     let roll=12
     Math.random=()=>((roll=Math.imul(1664525,roll)+1013904223>>>0)/4294967296)
     try{
      for(let i=0;i<165;i++){
       const before=transactions.length
       tick(.02)
       if(u.lastAttack===time||u.closingAt===time||u.cd<.18||Math.abs(time-u.lastAttack-.12)<.005)draw()
       if(transactions.length>before){events.push([time+0,hits.includes(time),calls.includes(time),fx.find(f=>f.impactStyle&&f.ttl===f.duration)?.flight])}
       if(events.length===2)break
      }
      const last=u.lastAttack+0,count=calls.length
      u.frozen=time+4
      for(let i=0;i<60;i++)tick(.02)
      return {transactions,events,wind:poses.some(([at,_,w])=>at<events[0]?.[0]&&w>.1),repeat:poses.some(([at,_,w])=>at>events[0]?.[0]&&w>.1),release:poses.filter(([_,v])=>v===1).length,recover:poses.some(([_,v])=>v>0&&v<1),stopped:u.lastAttack===last&&count===calls.length&&!fx.some(f=>f.impactStyle),audio:effectLast.has('arrow')||effectLast.has('heavy-clash')||effectLast.has('shield-clash')||effectLast.has('melee'),motion:pilotMotion(),skin:u.skin}
     }finally{Math.random=random;strike=resolve;drawFighter=paint;projectileImpact=old;cue=orig;paused=true}
    }""",[preset,motion,volume,n,r,boss])
    print(W,preset,motion,data,flush=True)
    assert len(data['transactions'])==2 and all(x[1]>0 for x in data['transactions']),data
    assert len(data['events'])==2 and all(e[1:]==[True,True,0] for e in data['events']),data
    assert data['stopped'] and data['audio']==bool(volume),data
    if motion=='off':
     assert not data['motion'] and not data['release'] and not data['repeat']
    else:
     assert data['repeat'] and data['release']==2 and data['recover'],data
     if r!=1:assert data['wind'],data
  assert not errors,errors
  p.close()
 b.close()
