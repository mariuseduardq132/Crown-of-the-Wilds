import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHmac,verify,createPublicKey} from 'node:crypto'
import {processPayment,deliver} from './service.mjs'
const env={STRIPE_SECRET:'whsec_fake',LINK_ID:'plink_example',AMOUNT:'500',CURRENCY:'eur',RESEND_KEY:'fake',FROM:'test@example.invalid'}
const session={id:'cs_live_example',payment_status:'paid',payment_link:env.LINK_ID,amount_total:500,currency:'eur',mode:'payment',customer_details:{email:'test@example.invalid'}}
function request(data={},type='checkout.session.completed',secret=env.STRIPE_SECRET){
 const body=JSON.stringify({livemode:true,type,data:{object:{...session,...data}}})
 const t=Math.floor(Date.now()/1000)
 const sig=createHmac('sha256',secret).update(t+'.'+body).digest('hex')
 return new Request('https://example.invalid/stripe',{method:'POST',headers:{'stripe-signature':'t='+t+',v1='+sig},body})
}
test('reject invalid signatures, unpaid, unrelated and mismatched sessions',async()=>{
 const fail=()=>assert.fail('unexpected delivery')
 assert.equal((await processPayment(request({},undefined,'wrong'),env,fail)).status,400)
 for(const change of [{payment_status:'unpaid'},{payment_link:'plink_other'},{mode:'subscription'},{amount_total:1},{currency:'usd'},{customer_details:null}])
  await processPayment(request(change),env,fail)
})
test('retry same license and deduplicate late payment events',{skip:!process.env.SIGNING_KEY_FILE},async()=>{
 const store=new Map(),mail=[]
 const storage={get:k=>store.get(k),put:(k,v)=>store.set(k,v)}
 const mock=async(_,options)=>{
  mail.push(options)
  return Response.json({id:'simulated'},{status:mail.length===1?503:200})
 }
 const send=(id,email)=>deliver(storage,{...env,SIGNING_KEY:readFileSync(process.env.SIGNING_KEY_FILE,'utf8')},id,email,mock)
 await assert.rejects(processPayment(request(),env,send),/Mail provider/)
 await processPayment(request(),env,send)
 await processPayment(request({},'checkout.session.async_payment_succeeded'),env,send)
 assert.equal(mail.length,2)
 assert.equal(mail[0].body,mail[1].body)
 assert.equal(mail[0].headers['Idempotency-Key'],mail[1].headers['Idempotency-Key'])
 const key=JSON.parse(readFileSync(new URL('../js/expansion-config.js',import.meta.url),'utf8').split(' = ')[1]).publicKey
 const [product,id,sig]=store.get('order').code.split('.')
 assert(verify('sha256',Buffer.from(product+'.'+id),{key:createPublicKey({key,format:'jwk'}),dsaEncoding:'ieee-p1363'},Buffer.from(sig,'base64')))
})
