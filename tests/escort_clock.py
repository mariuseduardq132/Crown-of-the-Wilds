"""Control only the simulation in the browser fixture. Keep RAF, input and painting live."""
def install_clock(page):
 page.add_init_script("""document.addEventListener('DOMContentLoaded',()=>{
  const simulate=tick
  // init, orders and restored games all write run. Never race them with RAF.
  tick=()=>{}
  window.stream=31
  window.step=()=>{
   const original=Math.random
   try{
    Math.random=()=>((window.stream=(Math.imul(window.stream,1664525)+1013904223)>>>0)/4294967296)
    simulate(.05)
   }finally{Math.random=original}
  }
  window.snapshot=()=>[time,run,paused,difficulty.selectedIndex,stock,ai,state.challenge,
   team.map(u=>[u.id,u.o,u.squad,u.hp,u.x,u.y,u.inside,u.path.length])]
 })""")
