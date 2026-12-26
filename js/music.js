// Preserve the existing authored soundtrack. Fade a single media element at
// track changes (no simultaneous tracks or decoding a second soundtrack).
const player=new Audio(),urls=['assets/audio/music/dawn-in-the-vale.mp3', 'assets/audio/music/the-dancing-stag.mp3', 'assets/audio/music/march-of-the-wilds.mp3']
let song=0,started=false,musicTimer=0,musicMix=1,pendingSong=null
const musicLevel=()=>Math.max(0,Math.min(1,(+volume.value||0)/100))
function musicAllowed(){return !document.hidden&&!document.querySelector('#awakening:not([hidden])')}
function musicGain(){
 const gain=musicLevel()
 player.muted=gain===0
 player.volume=gain*.83*musicMix
}
function playMusic(){
 if(!musicAllowed()||!musicLevel())return
 started=true
 try{player.play()?.catch(e=>{if(e.name!=='AbortError')started=false})}catch{started=false}
}
function cancelMusicFade(){clearInterval(musicTimer);musicTimer=0;pendingSong=null;musicMix=1;musicGain()}
function choose(i){
 const next=((i%urls.length)+urls.length)%urls.length
 if(next===song&&!player.ended&&pendingSong===null)return
 if(next===pendingSong)return
 cancelMusicFade()
 if(player.paused||player.ended||!musicAllowed()||!musicLevel()){
  song=next;player.src=urls[song];musicGain();playMusic();return
 }
 pendingSong=next
 let step=0,switched=false
 musicTimer=setInterval(()=>{
  if(!musicAllowed()||!musicLevel()){cancelMusicFade();return}
  step++
  if(!switched){
   musicMix=Math.max(0,1-step/6);musicGain()
   if(step===6){
    song=next;player.src=urls[song];switched=true;playMusic()
   }
  }else{
   musicMix=Math.min(1,(step-6)/8);musicGain()
   if(step>=14)cancelMusicFade()
  }
 },35)
}
player.onended=()=>choose(song+1)
player.src=urls[0]
function resumeMusic(){if(musicAllowed()&&musicLevel()&&(player.paused||!started))playMusic()}
function syncMusicVisibility(){
 if(!musicAllowed()){cancelMusicFade();player.pause();return}
 resumeMusic()
}
document.addEventListener('click',resumeMusic)
document.addEventListener('keydown',resumeMusic)
document.addEventListener('visibilitychange',syncMusicVisibility)
window.addEventListener('load',resumeMusic)
for(let el of [volume,effects,limit,quality,counter]){
 try{let v=localStorage.getItem('wilds.'+el.id);if(v!=null){if(el==counter)el.checked=v=='true';else el.value=el===quality&&v==='Ultra'?'High':v}}catch{}
 el.oninput=()=>{
  musicGain();percent.value=volume.value+'%';amount.value=effects.value+'%';meter.hidden=!counter.checked
  if(el===volume){if(!musicLevel()){cancelMusicFade();player.pause()}else resumeMusic()}
  if(el===effects&&typeof syncGameAudio==='function')syncGameAudio()
  try{localStorage.setItem('wilds.'+el.id,el==counter?el.checked:el.value)}catch{}
 }
 el.oninput()
}
window.boot=false;
