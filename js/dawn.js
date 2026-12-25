;(()=>{
 const touch=matchMedia('(pointer:coarse)')
 if(touch.matches){
  const lock=async()=>{try{await screen.orientation?.lock?.('landscape')}catch{/* CSS handles unsupported orientation locks. */}}
  lock()
  document.addEventListener('pointerup',lock,{once:true})
  window.addEventListener('resize',()=>{
   clearTimeout(holdTimer)
   fingers.clear()
   drag=null
   pointer=null
   hoverLot=null
  })
 }
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const sky=document.createElement('div')
 sky.className='sunrise'
 sky.setAttribute('aria-hidden','true')
 const wing='M52 31Q43 10 29 10L6 0Q15 6 18 18Q24 14 29 22Q35 18 40 27L49 34Z'
 for(let i=0;i<3;i++){
  const flight=document.createElement('div')
  flight.className='wyrm'
  flight.innerHTML='<svg viewBox="0 0 100 60"><path class="far" d="'+wing+'"/><path d="M1 43Q15 49 29 38Q38 30 49 29L45 25L54 28L52 24L61 28Q69 30 76 24L82 18L79 13L86 17L85 12L90 18L98 21L94 24L87 23Q74 34 64 34L68 40L74 40L69 43L62 39L57 35L48 35L41 40L38 44L36 42L40 36Q32 37 24 43Q15 49 1 43Z"/><path class="near" d="'+wing+'"/></svg>'
  sky.append(flight)
 }
 for(let i=0;i<14;i++){
  const mote=document.createElement('i')
  mote.style.cssText='left:'+((i*37)%95)+'%;animation-delay:-'+i*1.7+'s;animation-duration:'+(6+i%6)+'s'
  sky.append(mote)
 }
 home.prepend(sky)
})()
