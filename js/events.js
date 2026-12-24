document.querySelector('[data-action="a0"]').onclick = () => { library.showModal() }
document.querySelector('[data-action="a1"]').onclick = () => { options.showModal() }
document.querySelector('[data-action="a2"]').onclick = () => { showBook('Battle') }
document.querySelector('[data-action="a3"]').onclick = () => { showBook('Saves') }
document.querySelector('[data-action="a4"]').onclick = () => { library.showModal() }
document.querySelector('[data-action="a5"]').onclick = () => { library.showModal() }
document.querySelector('[data-action="a6"]').onclick = () => { options.close() }
document.querySelector('[data-action="a7"]').onclick = () => { next.click() }
document.querySelector('[data-action="a8"]').onclick = () => { library.close() }
document.querySelector('[data-action="a9"]').onclick = () => { options.showModal() }
document.querySelector('[data-action="a10"]').onclick = () => { options.close();showBook('City') }
document.querySelector('[data-action="a11"]').onclick = () => { zoomBy(.8) }
document.querySelector('[data-action="a12"]').onclick = () => { zoomBy(1/(cameraTarget||view).z) }
document.querySelector('[data-action="a13"]').onclick = () => { zoomBy(1.25) }
document.querySelector('[data-action="a14"]').onclick = () => { muster() }
document.querySelector('[data-action="a15"]').onclick = () => { screenOf(home) }
document.querySelector('[data-action="a16"]').onclick = () => { options.showModal() }
document.querySelector('[data-action="a17"]').onclick = () => { switchRealms(0) }
document.querySelector('[data-action="a18"]').onclick = () => { switchRealms(1) }
document.querySelector('[data-action="a19"]').onclick = () => { selectRealm() }

options.addEventListener('beforetoggle',()=>{
 back.hidden=session!=='Story'
 if(!game.hidden)missionName.textContent=game.querySelector('strong').textContent+' · '+session
})
for(const id of ['reset'])document.getElementById(id).addEventListener('click',()=>options.close(),true)
