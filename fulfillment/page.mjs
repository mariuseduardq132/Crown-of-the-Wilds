export const page=`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Far Shores · Crown of the Wilds</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:radial-gradient(ellipse at top,#23483d,#0c161b 75%);color:#fff3cd;font:17px/1.5 system-ui}
main{width:min(92vw,520px);padding:clamp(18px,5vw,36px);border:3px double #c39551;border-radius:16px;background:#171d1e;text-align:center;box-shadow:0 20px 60px #0007}
header,h1{font-family:Georgia;color:#ffd782}header{letter-spacing:3px;font-size:13px}h1{margin:.4em 0;font-size:clamp(30px,8vw,48px)}
textarea{font:16px monospace;resize:none;width:100%;border:1px solid #ac8d52;background:#0b1417;color:#fff;padding:12px;border-radius:8px;overflow-wrap:anywhere}
button,a{font:bold 17px Georgia;color:#35200d;background:linear-gradient(#ffdf94,#d79a45);padding:14px;border:0;border-radius:7px;cursor:pointer;margin:6px;display:inline-block;text-decoration:none}
[hidden]{display:none}small{display:block;color:#d4c7a6;margin:1em 0}
</style><main><header>♛ CROWN OF THE WILDS</header><h1>The Far Shores</h1>
<p role="status">Waiting for payment confirmation…</p>
<button hidden id="retry">Check again</button>
<section hidden><textarea readonly aria-label="License" rows="6"></textarea><button id="copy">Copy license</button>
<small>Keep this code and page link private. Save the code before closing this page.</small>
<p>Choose Campaigns → The Far Shores, paste your license and select Activate DLC.</p>
<a href="https://mariuseduardq132.github.io/Crown-of-the-Wilds/">Open game</a></section></main>
<script>
const id=new URLSearchParams(location.search).get('session_id'),msg=document.querySelector('p'),box=document.querySelector('textarea')
async function check(n=0){
 retry.hidden=true
 if(!/^cs_live_[A-Za-z0-9]{32,160}$/.test(id)){msg.textContent='Open the original link from Stripe checkout.';return}
 msg.textContent='Waiting for payment confirmation…'
 try{
 const r=await fetch('/claim',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id}),signal:AbortSignal.timeout(10000)})
 if(r.status===200){
 box.value=(await r.json()).code
 document.querySelector('section').hidden=false
 msg.textContent='Payment confirmed. Your license is ready.'
 return
 }
 if(r.status===202&&n<15){setTimeout(()=>check(n+1),4000);return}
 }catch{}
 msg.textContent='License not ready yet. Keep this page and check again later. Do not pay again.'
 retry.hidden=false
}
retry.onclick=()=>check()
copy.onclick=async()=>{try{await navigator.clipboard.writeText(box.value);copy.textContent='Copied!'}catch{box.select();copy.textContent='Copy selected text'}}
check()
</script></html>`
