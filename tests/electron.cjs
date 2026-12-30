const { _electron }=require('playwright')
const assert=require('node:assert')
;(async()=>{
 const app=await _electron.launch({executablePath:process.env.PACKAGED_GAME||process.env.RUNTIME||require('electron'),args:process.env.PACKAGED_GAME?[]:[...(process.env.RUNTIME?['--no-sandbox']:[]),'.'],timeout:60000})
 try{
 const w=await app.firstWindow({timeout:60000})
 w.on('pageerror',console.error)
 w.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
 await w.waitForSelector('#start')
 const prefs=await app.evaluate(({BrowserWindow})=>{
  const p=BrowserWindow.getAllWindows()[0].webContents.getLastWebPreferences()
  return [p.sandbox,p.contextIsolation,p.nodeIntegration,p.webSecurity!==false]
 })
 assert.deepStrictEqual(prefs,[true,true,false,true])
 const security=await w.evaluate(async()=>{
  const page=await fetch(location.href)
  return {policy:page.headers.get('content-security-policy'),node:typeof window.require,version:window.CROWN_BUILD_VERSION}
 })
 assert.match(security.policy,/script-src 'self';/)
 assert.match(security.policy,/frame-ancestors 'none'/)
 assert.equal(security.node,'undefined')
 assert.equal(security.version,require('../package.json').version)
 console.log('PASS packaged desktop isolation, security policy and version')
 // Only the disposable test process intercepts shell handoffs. No checkout request.
 await app.evaluate(({shell})=>{
  globalThis.externalCalls=[]
  shell.openExternal=async url=>{globalThis.externalCalls.push(url)}
  if(!shell.openExternal.toString().includes('externalCalls'))throw Error('External navigation mock unavailable')
 })
 // Electron may report navigator.onLine=true for local protocols even when
 // network requests are blocked. Verify transport using an ephemeral loopback server.
 const probe=require('node:http').createServer((_req,res)=>res.end('local-only'))
 await new Promise(resolve=>probe.listen(0,'127.0.0.1',resolve))
 const probeUrl='http://127.0.0.1:'+probe.address().port+'/'
 try{
  for(const offline of [false,true]){
   const reachable=await app.evaluate(async({session},{offline,probeUrl})=>{
    const s=session.defaultSession
    let blocked=false
    s.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},offline?(details,done)=>{if(details.url===probeUrl)blocked=true;done({cancel:true})}:null)
    try{return await (await s.fetch(probeUrl,{cache:'no-store'})).text()==='local-only'}
    catch(e){if(!offline||!blocked)throw e;return false}
   },{offline,probeUrl})
   assert.equal(reachable,!offline)
   await w.reload({waitUntil:'domcontentloaded'})
   await w.waitForSelector('#start')
   const result=await w.evaluate(async()=>{
    const response=await fetch(location.href)
    const link=expansionConfig.checkout
    window.open(link,'_blank','noopener,noreferrer')
    return {link,policy:response.headers.get('content-security-policy')}
   })
   assert.equal(result.policy,security.policy)
   assert.equal(new URL(result.link).origin,'https://buy.stripe.com')
   assert.deepStrictEqual(await app.evaluate(()=>globalThis.externalCalls.splice(0)),[result.link])
   assert.equal(w.url(),'wilds://game/index.html')
   console.log('PASS CSP and intercepted checkout handoff',offline?'offline':'online')
  }
 }finally{
  probe.close()
  await app.evaluate(({session})=>session.defaultSession.webRequest.onBeforeRequest(null))
 }

 console.log(await w.title(),await w.evaluate(()=>window.crownDesktop.call('status')))
 await w.click('nav button:has-text("Settings")')
 await w.selectOption('#menuMotion','off')
 assert.equal(await w.locator('.wyrm').count(),0)
 await w.selectOption('#menuMotion','on')
 assert.equal(await w.locator('.wyrm').count(),3)
 const skyState=()=>w.evaluate(()=>[document.querySelector('.sunrise canvas').toDataURL(),document.querySelector('.wyrm').getBoundingClientRect().x])
 const firstSky=await skyState()
 await w.waitForFunction(([water,x])=>document.querySelector('.sunrise canvas').toDataURL()!==water&&document.querySelector('.wyrm').getBoundingClientRect().x!==x,firstSky,{timeout:10000})
 console.log('PASS animated waterfall and dragon flight')
 await w.click('[data-id="updates"]')
 assert(await w.isVisible('#updater'))
 await w.click('#updater form button')
 await w.click('[data-id="fullscreen"]')
 await w.waitForTimeout(800)
 console.log('Fullscreen',await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isFullScreen()))
 await w.keyboard.press('F11')
 await w.click('#options button:has-text("Done")')
 assert(!(await w.isVisible('#training')),'Standalone tutorial should be hidden')
 await w.click('#start');if(await w.isVisible('#playerWelcome[open]'))await w.click('#playerSkipName');await w.locator('.flag').first().click();if(await w.isVisible('#awakening'))await w.click('#awakening .omit');await w.click('.active');if(await w.isVisible('#awakening'))await w.click('#awakening .omit');await w.waitForSelector('#lesson');await w.click('#lesson .lessonTop button[aria-label="Exit tutorial"]');assert(await w.isVisible('#game')&&!(await w.isVisible('#lesson')))
 await w.waitForFunction(()=>ground&&keeps.naturalWidth&&crags.naturalWidth)
 assert(await w.evaluate(()=>{
  const pixels=ground.getContext('2d').getImageData(0,0,1920,996).data
  for(let i=0;i<pixels.length;i+=4*79){
   if(!pixels[i+3]||pixels[i]+pixels[i+1]+pixels[i+2]<5)return false
  }
  return true
 }),'Incomplete terrain at level entry')
 await w.keyboard.press("Escape")
 await w.waitForSelector("#battleMenu")
 assert.equal(await w.locator("#battleMenu button").count(),4)
 assert(!(await w.isVisible('[data-id="updates"]')))
 assert(!(await w.isVisible('#journalBtn')))
 assert.equal(await w.locator("#gold b").count(),2)
 await w.keyboard.press("Escape")
 await w.waitForSelector("#options",{state:"hidden"})
 // The new icon keeps the actual spell action, tap-to-target and cancel.
 assert.equal(await w.locator('#magic svg').count(),1)
 assert((await w.locator('#magic').getAttribute('aria-label')).includes('18'))
 await w.evaluate(()=>{
  // Sample both sides of each actual click in the same task. Mana regenerates between frames.
  window.qaManaCosts=[]
  let prior
  magic.addEventListener('click',()=>{prior=stock[1]},true)
  magic.addEventListener('click',()=>window.qaManaCosts.push(prior-stock[1]))
 })
 await w.click('#magic')
 assert.equal(await w.locator('#magic').getAttribute('aria-pressed'),'true')
 await w.click('#magic')
 assert.equal(await w.locator('#magic').getAttribute('aria-pressed'),'false')
 assert.deepEqual(await w.evaluate(()=>window.qaManaCosts),[0,0])
 console.log('PASS targeting and cancellation cost exactly zero mana')
 const startPoint=await w.evaluate(()=>{const a=nodes[sel],r=map.getBoundingClientRect();return [r.x+r.width*a.x/640,r.y+r.height*(a.y-8)/332]})
 await w.mouse.click(...startPoint)
 assert(!(await w.isVisible('#dock')))
 assert.equal(await w.locator("#cityBook, #manageBtn").count(),0)
 await w.click('#tabs button:text-is("Recruit")');await w.click('#shop button:has-text("Goblin")')
 assert.equal(await w.evaluate(()=>team.length),9)
 assert(await w.evaluate(()=>!selected&&!picked.size&&team.every(u=>sheltered(u)&&u.inside===sel)&&new Set(team.map(u=>u.squad)).size===1))
 await w.evaluate(()=>{selectUnits(team);ui()})
 assert(await w.isVisible('#squadAbility'))
 assert.equal(await w.locator('#squadAbility svg').count(),1)
 // Measure the exact synchronous click transaction rather than allowing
 // live resource regeneration between separate Playwright round trips.
 await w.evaluate(()=>{
  squadAbilityButton.addEventListener('click',()=>{window.qaSkillBefore=stock[1]}, {capture:true,once:true})
  squadAbilityButton.addEventListener('click',()=>{window.qaSkillAfter=stock[1]}, {once:true})
 })
 await w.click('#squadAbility')
 const paid=await w.evaluate(()=>({cost:window.qaSkillBefore-window.qaSkillAfter,cooldown:selected.cool-time}))
 assert(Math.abs(paid.cost-8)<.001&&paid.cooldown>0,'Ability did not charge exactly 8 mana or set cooldown')
 assert(await w.locator('#squadAbility').isDisabled())
 await w.evaluate(()=>{selectUnits([]);ui()})
 console.log('PASS contextual ability icon, mana and cooldown')
 await w.keyboard.press('Escape')
 await w.click('#back')
 await w.click('#journalBtn')
 assert.equal(await w.locator('.record').count(),24)
 await w.keyboard.press('Escape')
 // Record initial state synchronously on battle entry before the first simulation frame.
 await w.evaluate(()=>{
  const startBattle=begin
  begin=(saved=false)=>{
   startBattle(saved)
   window.qaFreshEntry=[time,team.length,localStorage.getItem(keyOf('auto')),run]
   begin=startBattle
  }
 })
 await w.click('.pin.active');if(await w.isVisible('#awakening'))await w.click('#awakening .omit')
 assert.deepEqual(await w.evaluate(()=>window.qaFreshEntry),[0,0,null,true])
 await w.screenshot({path:'desktop-test.png'})
 // Optional neutral encounter is a real interactive route, not a victory node.
 await w.evaluate(()=>{battle(4);fog.checked=false;quality.value='High'})
 await w.waitForFunction(()=>ground&&state.guardian&&guardianSprite&&pendingArt.length===0,{timeout:30000})
 const fresh=await w.evaluate(()=>JSON.parse(JSON.stringify(capture())))
 const prep=await w.evaluate(()=>{
  const g=state.guardian,a=nodes[state.origin];stock[0]=300
  const list=[]
  for(let i=0;i<9;i++){const u=spawn(a,3);list.push(u);enter(u,a)}
  organise(list);selectUnits(list)
  dispatchClick({x:g.x,y:g.y-10})
  run=false;ai=9999
  return {ordered:list.every(u=>guardianDestination(u.dest)),formations:formations.size,save:JSON.parse(JSON.stringify(capture()))}
 })
 assert(prep.ordered&&prep.formations>0,'Guardian tap did not issue actual squad orders')
 const journey=await w.evaluate(()=>{
  const g=state.guardian,initial=g.hp,n=nodes.length
  for(let i=0;i<2200&&!g.claimed&&team.some(u=>u.o===1)&&!end;i++)tick(.05)
  return {initial,hp:g.hp,claimed:g.claimed,sites:nodes.length,originalSites:n,units:team.filter(u=>u.o===1).length}
 })
 console.log('Guardian journey:',journey)
 assert(journey.claimed&&journey.hp===0&&journey.sites===journey.originalSites,'Guardian did not defeat correctly or changed victory sites')
 if(journey.claimed){
  const cleared=await w.evaluate(()=>JSON.parse(JSON.stringify(capture())))
  await w.evaluate(save=>restore(save),cleared)
  assert(await w.evaluate(()=>state.guardian.claimed&&state.guardian.hp===0))
 }
 await w.evaluate(save=>restore(save),prep.save)
 assert(await w.evaluate(()=>state.guardian&&team.filter(u=>u.o===1).every(u=>guardianDestination(u.dest))))
 delete fresh.state.guardian
 await w.evaluate(save=>restore(save),fresh)
 assert(await w.evaluate(()=>state.guardian===undefined),'Legacy save unexpectedly gains guardian')
 await w.evaluate(()=>{battle(4);fog.checked=false;view.z=2})
 await w.waitForFunction(()=>ground&&state.guardian&&guardianSprite)
 await w.screenshot({path:'guardian-test.png'})
 console.log('PASS optional guardian, movement and save migration')
 // Tower-only native recruitment, including single trolls and actual sprite rendering.
 await w.waitForFunction(()=>wildsSpecialists.naturalWidth===2816)
 for(const nation of [0,1,2,3]){
  const info=await w.evaluate(n=>{
   faction=n;route=[n,...Array.from({length:24},(_,j)=>campaignEnemy(j,n))];battle(4)
   const castle=nodes.find(x=>x.o===1&&x.castle)||nodes[state.origin];castle.tier=3;sel=nodes.indexOf(castle)
   stock[0]=500;view={x:0,y:0,z:1};openMarket(castle);mode='Recruit';dirty=true;ui()
   const name=realmTroopTitle(faction,supportRole,3)
   const castleVisible=[...shop.querySelectorAll('button[data-kind=native]')].some(b=>b.textContent.includes(name))
   const tower=nodes.find(x=>x.tower);tower.o=1;tower.tier=3;sel=nodes.indexOf(tower)
   openMarket(tower);mode='Recruit';dirty=true;ui()
   return {name,castleVisible}
  },nation)
  assert(!info.castleVisible,'Specialist offered at a castle')
  assert.equal(await w.locator('#tabs button[data-mode=Realm]').count(),0)
  assert.equal(await w.locator('#tabs button[data-mode=Recruit]').count(),1)
  assert(await w.locator('#shop button[data-kind=guild]').count()>0,'Guild recruits disappeared')
  const supportCard=w.locator('#shop button[data-kind=native]').filter({hasText:info.name})
  assert.equal(await supportCard.count(),1)
  assert.equal(await supportCard.locator('canvas.recruitSeal').count(),1)
  const recruitSealPixels=await supportCard.locator('canvas.recruitSeal').evaluate(c=>c.toDataURL())
  await supportCard.click()
  const check=await w.evaluate(()=>{
   run=false
   const group=team.filter(u=>u.o===1&&u.role===supportRole),u=group[0]
   const pixels=miniature(u,228).getContext('2d').getImageData(0,0,228,228).data
   let opaque=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>150)opaque++
   const saved=JSON.parse(JSON.stringify(capture()))
   restore(saved)
   const restored=team.filter(v=>v.o===1&&v.role===supportRole)
   return {size:restored.length,expected:faction===1?1:5,title:troopTitle(restored[0]),art:wildsUnitArt(restored[0]),opaque,seal:troopSeal(restored[0],restored[0].nation).toDataURL()}
  })
  assert.equal(check.size,check.expected);assert.equal(check.title,info.name);assert.equal(check.seal,recruitSealPixels,'Recruit seal differs from actual field seal')
  assert(check.art>=0&&check.opaque>500,'Sprite not rendered')
 }
 console.log('PASS tower recruitment, original art pixels, single Frost Troll and save restoration')
 // Actual optional missions retain mission id, enemy, battlefield and manual slot UI.
 await w.evaluate(()=>{
  session='Story';
  for(let n=0;n<4;n++){
   faction=n;route=[n,...Array.from({length:24},(_,j)=>campaignEnemy(j,n))];
   for(let i=0;i<4;i++){
    battle(sideLevels[i],i);run=false;
    const saved=JSON.parse(JSON.stringify(capture())),positions=JSON.stringify(nodes.map(({x,y})=>[x,y]));
    restore(saved);
    if(sideMission!==i||enemy!==saved.enemy||level!==saved.level||JSON.stringify(nodes.map(({x,y})=>[x,y]))!==positions)throw Error('Optional mission roundtrip '+n+':'+i);
   }
  }
 });
 await w.keyboard.press('Escape');
 await w.click('#battleSaves');
 await w.getByRole('button',{name:'Save I',exact:true}).click();
 assert(await w.evaluate(()=>JSON.parse(campaignStore.getItem(keyOf('I'))).sideMission===3));
 assert(await w.getByRole('button',{name:'Export JSON',exact:true}).isVisible());
 await w.getByRole('button',{name:/^Load I ·/}).click();
 assert(await w.evaluate(()=>sideMission===3&&level===sideLevels[3]));
 console.log('PASS all 16 optional mission saves, real in-battle slot and export UI');

 await w.keyboard.press('Escape');await w.click('#leaveBattle');await w.waitForSelector('#start')
 console.log('PASS')
 } finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
