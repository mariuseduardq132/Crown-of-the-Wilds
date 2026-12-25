// A signed receipt, independent of campaign saves and faction choice.
const expansion=(()=>{
 const key='wilds.chapter2.receipt'
 const dialog=document.querySelector('#expansionDialog')
 const status=dialog.querySelector('output')
 const field=dialog.querySelector('textarea')
 const issuer={"kty": "EC", "crv": "P-256", "x": "zo-vsrJySkvRBIFIHVZy0Q4ye2GmhVQFQpp6OSiSllo", "y": "X-6aSckwGBqmluMx8CFEHgbZ26gDLRWXcFK0IMXGca4"}
 const {publicKey,checkout}=expansionConfig
 let active=false
 async function valid(receipt){
  if(!publicKey||!/^C2\.[a-f0-9]{32}\.[A-Za-z0-9+/]{86}==$/.test(receipt))return false
  const [product,id,encoded]=receipt.split('.')
  const algorithm={name:'ECDSA',namedCurve:'P-256'}
  for(const candidate of [issuer,publicKey]){
   const verifier=await crypto.subtle.importKey('jwk',candidate,algorithm,false,['verify'])
   if(await crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},verifier,
   Uint8Array.from(atob(encoded),c=>c.charCodeAt(0)),new TextEncoder().encode(product+'.'+id)))return true
  }
  return false
 }
 function unlock(){
  active=true
  if(!campaigns.hidden)selectRealm()
  if(!world.hidden&&session==='Story')showWorld()
 }
 async function load(){
  try{if(await valid(localStorage.getItem(key)))unlock()}catch{}
 }
 const address=dialog.querySelector('input')
 if(publicKey&&new URL(checkout,location.href).origin==='https://buy.stripe.com'){
  const buy=document.createElement('button')
  buy.type='button'
  buy.textContent='Buy The Far Shores · Stripe'
  buy.onclick=()=>window.open(checkout,'_blank','noopener,noreferrer')
  address.parentElement.before(buy)
  address.value=checkout
  address.parentElement.hidden=false
  address.onclick=()=>address.select()
  dialog.querySelector('small').textContent='After payment, save your license from the confirmation page. Keep the link private.'
 }
 dialog.querySelector('form').onsubmit=async e=>{
  e.preventDefault()
  const receipt=field.value.trim()
  try{
   if(!await valid(receipt)){status.textContent='Invalid Far Shores license.';return}
   localStorage.setItem(key,receipt)
  }catch{status.textContent='Activation failed. Check browser storage and use HTTPS.';return}
  unlock()
  field.value=''
  dialog.close()
 }
 function open(){
  status.textContent=''
  dialog.showModal()
 }
 load()
 return Object.freeze({owned:()=>active,open})
})()
