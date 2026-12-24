const { _electron }=require('playwright')
const assert=require('node:assert')
;(async()=>{
 const app=await _electron.launch({executablePath:process.env.PACKAGED_GAME||process.env.RUNTIME||require('electron'),args:process.env.PACKAGED_GAME?[]:[...(process.env.RUNTIME?['--no-sandbox']:[]),'.'],timeout:60000})
 try{
 const w=await app.firstWindow({timeout:60000})
 w.on('pageerror',console.error)
 w.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
 await w.waitForSelector('#start')
 console.log(await w.title(),await w.evaluate(()=>window.crownDesktop.call('status')))
 await w.click('nav button:has-text("Settings")')
 await w.click('[data-id="updates"]')
 assert(await w.isVisible('#updater'))
 await w.click('#updater form button')
 await w.click('[data-id="fullscreen"]')
 await w.waitForTimeout(800)
 console.log('Fullscreen',await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isFullScreen()))
 await w.keyboard.press('F11')
 await w.click('#options button:has-text("Done")')
 await w.click('#start');await w.locator('.flag').first().click();await w.click('.active')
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
 assert(!(await w.isVisible('[data-id="updates"]')))
 assert(!(await w.isVisible('#journalBtn')))
 assert.equal(await w.locator("#gold b").count(),2)
 await w.keyboard.press("Escape")
 await w.waitForSelector("#options",{state:"hidden"})
 await w.click('#tabs button:text-is("Recruit")');await w.click('#shop button:has-text("Goblin")')
 assert.equal(await w.evaluate(()=>team.length),9)
 assert(await w.evaluate(()=>team.every(u=>sheltered(u)&&u.inside===sel)&&new Set(team.map(u=>u.squad)).size===1))
 await w.keyboard.press('Escape')
 await w.click('#back')
 await w.click('#journalBtn')
 assert.equal(await w.locator('.record').count(),14)
 await w.keyboard.press('Escape')
 await w.click('.pin.active')
 assert(await w.evaluate(()=>time===0&&!team.length&&!localStorage.getItem(keyOf('auto'))))
 await w.screenshot({path:'desktop-test.png'})
 console.log('PASS')
 } finally{await app.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
