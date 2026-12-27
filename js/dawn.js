;(()=>{
 const touch=matchMedia('(pointer:coarse)')
 if(touch.matches){
// Top-layer touch movement is reported in screen coordinates, even when
// the portrait fallback rotates the dialog. Leave taps and sliders native.
{
 const panel=options.querySelector('.settingsBody')
 const rotated=matchMedia('(pointer:coarse) and (orientation:portrait)')
 let origin=null
 panel.addEventListener('touchstart',e=>{
  origin=rotated.matches&&e.touches.length===1&&!e.target.closest('input[type=range]')
   ?{x:e.touches[0].clientX,y:e.touches[0].clientY,top:panel.scrollTop}:null
 },{passive:true})
 panel.addEventListener('touchmove',e=>{
  if(!origin||!rotated.matches||e.touches.length!==1)return
  const dx=e.touches[0].clientX-origin.x,dy=e.touches[0].clientY-origin.y
  if(Math.abs(dx)<=Math.max(5,Math.abs(dy)))return
  if(e.cancelable)e.preventDefault()
  panel.scrollTop=origin.top+dx
 },{passive:false})
}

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
 const motion=matchMedia("(prefers-reduced-motion: reduce)")
 const setting=document.querySelector("#menuMotion")
 try{setting.value=localStorage.getItem("wilds.menuMotion")||"system"}catch{}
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
 // A small transparent layer aligned to the original 1672 by 941 cover image.
 const water=document.createElement('canvas')
 water.width=680;water.height=300
 water.style.position='absolute'
 sky.prepend(water)
 const g=water.getContext('2d')
 g.scale(2,2);g.translate(-450,-195)
 function align(){
  if(home.hidden||home.inert||document.hidden)return
  const w=home.clientWidth,h=home.clientHeight
  const scale=Math.max(w/1672,h/941)*1672/800
  // The first two layers are gradients at 0%. Read the actual art layer.
  const css=getComputedStyle(home)
  const anchor=parseFloat(css.backgroundPositionX.split(',').at(-1))/100
  const vertical=parseFloat(css.backgroundPositionY.split(',').at(-1))/100
  Object.assign(water.style,{width:340*scale+'px',height:150*scale+'px',
   left:(w-800*scale)*anchor+450*scale+'px',top:(h-941*800/1672*scale)*vertical+195*scale+'px'})
 }
 new ResizeObserver(align).observe(home)
 // Cache the four clip paths and immutable strand values once; the
 // flowing water uses exactly the original strokes, alpha, canvas and rate.
 const falls=[[683,210,22,82,-10],[735,266,10,48,-5],[557,250,8,47,-3],[483,247,5,26,-4]].map(([x,y,w,h,dx])=>{
  const clip=new Path2D()
  clip.moveTo(x,y);clip.lineTo(x+w,y)
  clip.quadraticCurveTo(x+w+dx,y+h*.27,x+w+dx,y+h)
  clip.lineTo(x+dx,y+h);clip.quadraticCurveTo(x+dx,y+h*.25,x,y)
  const strands=Array.from({length:w*2},(_,i)=>({
   speed:.00068+.0001*(i%5),phase:i*.618,u:x+w*((i*.3819)%1),
   tail:.05+.13*(i%4)/3,ink:i%4?'#f0fcff':'#396481',width:.5+(i%3)*.4,sign:i%2?1:-1
  }))
  return {clip,strands,y,h,dx}
 })
 let frame=0,last=0,phaseClock=0
 const waterVisible=()=>!home.hidden&&!home.inert&&!document.hidden&&sky.isConnected
 function paint(ms){
  frame=0
  if(!waterVisible())return
  frame=requestAnimationFrame(paint)
  if(last&&ms-last<32)return
  if(last)phaseClock+=Math.min(100,Math.max(0,ms-last))
  last=ms
  g.clearRect(450,195,340,150)
  for(const {clip,strands,y,h,dx} of falls){
   g.save();g.clip(clip)
   for(const strand of strands){
    const t=(phaseClock*strand.speed+strand.phase)%1
    const a=t*(.4+.6*t),b=Math.min(1,a+strand.tail)
    const sine=Math.sin(t*Math.PI),u=strand.u
    g.strokeStyle=strand.ink;g.globalAlpha=sine*.32;g.lineWidth=strand.width
    g.beginPath();g.moveTo(u+dx*Math.sqrt(a),y+a*h)
    g.lineTo(u+dx*Math.sqrt(b),y+b*h);g.stroke()
    const r=2+t*6
    g.globalAlpha=.045*sine;g.fillStyle='#edfeff'
    g.beginPath();g.ellipse(u+dx+strand.sign*t*9,y+h-t*9,r,r*.75,0,0,7);g.fill()
   }
   g.restore()
  }
 }
 function sync(){
  const enabled=quality.value!=='Low'&&(setting.value==='on'||setting.value==='system'&&!motion.matches)
  document.documentElement.classList.toggle('stillMenus',!enabled)
  document.documentElement.classList.toggle('motionEnabled',enabled)
  if(typeof loop==='function')loop.still=false
  document.documentElement.classList.toggle('motionSuspended',document.hidden)
  if(enabled&&!sky.isConnected)home.prepend(sky)
  if(!enabled)sky.remove()
  if(!enabled||!waterVisible()){
   if(frame)cancelAnimationFrame(frame)
   frame=0;last=0;return
  }
  if(!frame){align();frame=requestAnimationFrame(paint)}
 }
 setting.onchange=()=>{try{localStorage.setItem('wilds.menuMotion',setting.value)}catch{}sync()}
 motion.addEventListener('change',sync)
 quality.addEventListener('change',sync)
 document.addEventListener('visibilitychange',sync)
 new MutationObserver(sync).observe(home,{attributes:true,attributeFilter:['hidden','inert']})
 sync()
 function syncMenuMotionTier(){
  const active=setting.value==='on'||setting.value==='system'&&!motion.matches
  document.documentElement.classList.toggle('menuMotionHigh',active&&quality.value==='High')
  document.documentElement.classList.toggle('menuMotionMedium',active&&quality.value==='Medium')
 }
 // Menu motion tier listeners: quality and preference changes only, no frame work.
 quality.addEventListener('change',syncMenuMotionTier)
 setting.addEventListener('change',syncMenuMotionTier)
 motion.addEventListener('change',syncMenuMotionTier)
 syncMenuMotionTier()
})()
