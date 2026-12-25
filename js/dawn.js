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
  const w=home.clientWidth,h=home.clientHeight
  const scale=Math.max(w/1672,h/941)*1672/800
  const anchor=parseFloat(getComputedStyle(home).backgroundPositionX)/100
  Object.assign(water.style,{width:340*scale+'px',height:150*scale+'px',
   left:(w-800*scale)*anchor+450*scale+'px',top:(h-941*800/1672*scale)/2+195*scale+'px'})
 }
 new ResizeObserver(align).observe(home)
 const falls=[[680,209,26,85,-10],[733,265,11,57,-5],[556,249,10,57,-3],[482,246,6,32,-5]]
 let frame=0,last=0
 function paint(ms){
  if(home.hidden||document.hidden||!sky.isConnected){frame=0;return}
  frame=requestAnimationFrame(paint)
  if(ms-last<32)return
  last=ms
  g.clearRect(450,195,340,150)
  for(const [x,y,w,h,dx] of falls){
   for(let i=0;i<w*2;i++){
    const t=(ms*(.00068+.0001*(i%5))+i*.618)%1
    const a=t*(.4+.6*t),b=Math.min(1,a+.05+.13*(i%4)/3)
    const u=x+w*((i*.3819)%1)
    g.strokeStyle=i%4?'#f0fcff':'#396481'
    g.globalAlpha=Math.sin(t*Math.PI)*.48
    g.lineWidth=.5+(i%3)*.4
    g.beginPath();g.moveTo(u+dx*Math.sqrt(a),y+a*h)
    g.lineTo(u+dx*Math.sqrt(b),y+b*h);g.stroke()
    const r=2+t*6
    g.globalAlpha=.12*Math.sin(t*Math.PI)
    g.fillStyle='#edfeff'
    g.beginPath();g.ellipse(u+dx+(i%2?1:-1)*t*9,y+h-t*9,r,r*.75,0,0,7);g.fill()
   }
  }
 }
 function sync(){
  const enabled=setting.value==='on'||setting.value==='system'&&!motion.matches
  document.documentElement.classList.toggle('stillMenus',!enabled)
  if(enabled&&!sky.isConnected){home.prepend(sky);align()}
  if(!enabled)sky.remove()
  if(enabled&&!frame&&!home.hidden&&!document.hidden)frame=requestAnimationFrame(paint)
 }
 setting.onchange=()=>{try{localStorage.setItem('wilds.menuMotion',setting.value)}catch{}sync()}
 motion.addEventListener('change',sync)
 document.addEventListener('visibilitychange',sync)
 new MutationObserver(sync).observe(home,{attributes:true,attributeFilter:['hidden']})
 sync()
})()
