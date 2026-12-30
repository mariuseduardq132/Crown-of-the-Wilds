// A signed receipt, independent of campaign saves and faction choice.
const expansion=(()=>{
 const key='wilds.chapter2.receipt'
 const dialog=document.querySelector('#expansionDialog')
 const status=dialog.querySelector('output')
 const field=dialog.querySelector('textarea')
 const issuer={"kty": "EC", "crv": "P-256", "x": "zo-vsrJySkvRBIFIHVZy0Q4ye2GmhVQFQpp6OSiSllo", "y": "X-6aSckwGBqmluMx8CFEHgbZ26gDLRWXcFK0IMXGca4"}
 const {publicKey,checkout}=expansionConfig
 let active=false,testing=false
 const profile=document.createElement('button')
 profile.id='profileAccess'
 profile.textContent='Activate license'
 options.querySelector('#languageSetting').after(profile)
 profile.onclick=()=>{options.close();open(true)}
 options.addEventListener('beforetoggle',()=>{profile.hidden=!game.hidden})
 async function valid(receipt){
  if(!publicKey||!/^(?:C2|QA)\.[a-f0-9]{32}\.[A-Za-z0-9+/]{86}==$/.test(receipt))return false
  const [product,id,encoded]=receipt.split('.')
  const algorithm={name:'ECDSA',namedCurve:'P-256'}
  for(const candidate of product==='QA'?[publicKey]:[issuer,publicKey]){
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
  try{
   const tester=localStorage.getItem('wilds.test.license')
   if(tester?.startsWith('QA.')&&await valid(tester)){
    testing=localStorage.getItem('wilds.test.enabled')==='yes'
    profile.textContent=testing?'Test mode · Return to normal':'Enable test mode'
    profile.onclick=()=>{
     localStorage.setItem('wilds.test.enabled',testing?'no':'yes')
     location.reload()
    }
    if(testing)home.querySelector('#start').textContent='Start Game · Test'
   }
   const paid=localStorage.getItem(key)
   if(testing||paid?.startsWith('C2.')&&await valid(paid))unlock()
  }catch{}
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
  const receipt=field.value.replace(/[\s\u200B-\u200D]/g,'')
  try{
   if(!await valid(receipt)){status.textContent='Invalid Far Shores license.';return}
   if(receipt.startsWith('QA.')){
    localStorage.setItem('wilds.test.license',receipt)
    localStorage.setItem('wilds.test.enabled','yes')
    location.reload()
    return
   }
   localStorage.setItem(key,receipt)
  }catch{status.textContent='Activation failed. Check browser storage and use HTTPS.';return}
  unlock()
  field.value=''
  dialog.close()
 }
 const file=dialog.querySelector('input[type=file]')
 file.onchange=async()=>{
  const selected=file.files[0]
  if(!selected)return
  field.value=''
  try{
   if(selected.size>1024)throw Error()
   field.value=(await selected.text()).trim()
   status.textContent='File loaded. Press Activate license.'
  }catch{status.textContent='Choose the original license .txt file.'}
  file.value=''
 }
 function open(settings=false){
  dialog.classList.toggle('activation',settings===true)
  dialog.querySelector('h2').textContent=settings===true?'Activate license':'The Far Shores · DLC'
  dialog.querySelector('form button').textContent=settings===true?'Activate license':'Activate DLC'
  field.value=''
  status.textContent=''
  dialog.showModal()
  dialog.scrollTop=0
 }
 load()
 return Object.freeze({owned:()=>active,testing:()=>testing,open})
})()
