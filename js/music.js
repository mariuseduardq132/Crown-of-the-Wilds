const player=new Audio(),urls=['assets/audio/music/dawn-in-the-vale.mp3', 'assets/audio/music/the-dancing-stag.mp3', 'assets/audio/music/march-of-the-wilds.mp3']
let song=0,started=false,ac
function playMusic(){
 started=true
 player.play().catch(e=>{if(e.name!=='AbortError')started=false})
}
function choose(i){song=i%urls.length;player.src=urls[song];playMusic()}
player.onended=()=>choose(song+1)
player.src=urls[0]
function resumeMusic(){if(player.paused&&!document.hidden&&!document.querySelector('#awakening:not([hidden])'))playMusic()}
document.addEventListener('click',resumeMusic)
document.addEventListener('keydown',resumeMusic)
document.addEventListener('visibilitychange',resumeMusic)
window.addEventListener('load',resumeMusic)
for(let el of [volume,effects,limit,quality,counter]){
 try{let v=localStorage.getItem('wilds.'+el.id);if(v!=null){if(el==counter)el.checked=v=='true';else el.value=el===quality&&v==='Ultra'?'High':v}}catch{}
 el.oninput=()=>{player.volume=volume.value/100;percent.value=volume.value+'%';amount.value=effects.value+'%';meter.hidden=!counter.checked;try{localStorage.setItem('wilds.'+el.id,el==counter?el.checked:el.value)}catch{}}
 el.oninput()
}
document.addEventListener('click',e=>{
 if(!e.target.closest('button,canvas,input')||!+effects.value)return
 ac??=new AudioContext()
 let a=ac.createBuffer(1,2400,48000),d=a.getChannelData(0),v=0
 for(let i=0;i<d.length;i++){v=.72*v+.28*(Math.random()-.5);d[i]=v*Math.exp(-i/390)*effects.value/100}
 let s=ac.createBufferSource();s.buffer=a;s.connect(ac.destination);s.start()
})
window.boot=false;