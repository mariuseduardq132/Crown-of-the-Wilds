// The saved graphics preset is already loaded by music/settings. CSS uses
// the same setting; do not force High assets on Medium/Low devices.
;(()=>{
 const sync=()=>{document.documentElement.dataset.visualQuality=quality.value.toLowerCase();if(typeof setupProceduralPanels==='function')setupProceduralPanels()}
 quality.addEventListener('input',sync);quality.addEventListener('change',sync);sync()
})()
