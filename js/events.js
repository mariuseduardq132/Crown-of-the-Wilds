document.querySelector('[data-action="a1"]').onclick = () => { options.showModal() }
document.querySelector('[data-action="a3"]').onclick = () => { showBook('Saves') }
document.querySelector('[data-action="a6"]').onclick = () => { options.close() }
document.querySelector('[data-action="a9"]').onclick = () => { options.showModal() }
document.querySelector('[data-action="a11"]').onclick = () => { zoomBy(.8) }
document.querySelector('[data-action="a12"]').onclick = () => { zoomBy(1/(cameraTarget||view).z) }
document.querySelector('[data-action="a13"]').onclick = () => { zoomBy(1.25) }
document.querySelector('[data-action="a14"]').onclick = () => { muster() }
document.querySelector('[data-action="a15"]').onclick = () => { screenOf(home) }
document.querySelector('[data-action="a16"]').onclick = () => { options.showModal() }
document.querySelector('[data-action="a17"]').onclick = () => { switchRealms(0) }
document.querySelector('[data-action="a18"]').onclick = () => { switchRealms(1) }
document.querySelector('[data-action="a19"]').onclick = () => { selectRealm() }

const battleSaves=document.getElementById('battleSaves')
battleSaves.onclick=()=>{options.close();showBook('Saves')}
options.addEventListener('beforetoggle',()=>{
 battleSaves.hidden=session==='Tutorial'||end
 back.hidden=session!=='Story'&&!['defense','escort','ember'].includes(state?.challenge?.kind)
 if(!game.hidden&&['defense','escort','ember'].includes(state?.challenge?.kind))missionName.textContent=objective.textContent
 else if(!game.hidden)missionName.textContent=[game.querySelector('strong').textContent,game.querySelector('strong').title].filter(Boolean).join(' · ')+' · '+(session==='Story'?battleStarDetails(end,victory):session)
})
for(const id of ['reset'])document.getElementById(id).addEventListener('click',()=>options.close(),true)

// The star breakdown is also reachable by touch, without a hover tooltip.
clockBar.onclick=()=>{if(session==='Story'&&!end)options.showModal()}
clockBar.onkeydown=e=>{
 if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();clockBar.click()}
}
for(const [i,id] of ['emberSend','emberLeft','emberRight'].entries()){
 document.getElementById(id).onclick=()=>emberOrder(i===0?-1:state.challenge?.phase===3?i:i-1)
}
document.getElementById('escortOrder').onclick=()=>sendConvoyGuard()
document.getElementById('escortCover').onclick=()=>sendConvoyCover()
