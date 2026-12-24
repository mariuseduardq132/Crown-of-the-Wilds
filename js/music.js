const player=new Audio(),tracks=['Dawn in the Vale','The Dancing Stag','March of the Wilds'],urls=['assets/audio/music/dawn-in-the-vale.mp3', 'assets/audio/music/the-dancing-stag.mp3', 'assets/audio/music/march-of-the-wilds.mp3']
let song=0,started=false,ac
function refresh(){
 toggle.textContent=player.paused?'▶':'Ⅱ'
 playback.textContent=player.paused?'Play':'Pause'
 nowPlaying.textContent=tracks[song].slice(0,28)
 songs.replaceChildren()
 tracks.forEach((v,i)=>{let b=document.createElement('button');b.textContent='0'+(i+1)+'　'+v;b.className=i===song?'current':'';b.onclick=()=>choose(i);songs.append(b)})
}
function playMusic(){started=true;player.play().catch(e=>{if(e.name!='AbortError')statusLine.textContent='Cannot play this file. Select another track.'})}
function choose(i){song=(i+tracks.length)%tracks.length;player.src=urls[song];playMusic();refresh()}
player.onplay=player.onpause=refresh
player.onended=next.onclick=()=>choose(song+1)
prev.onclick=()=>choose(song-1)
toggle.onclick=playback.onclick=()=>player.paused?playMusic():player.pause()
file.onchange=()=>{let n=tracks.length;for(let f of file.files){tracks.push(f.name);urls.push(URL.createObjectURL(f))}if(n<tracks.length)choose(n)}
player.src=urls[0];refresh()
for(let el of [volume,effects,limit,quality,counter]){
 try{let v=localStorage.getItem('wilds.'+el.id);if(v!=null){if(el==counter)el.checked=v=='true';else el.value=v}}catch{}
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