import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {processPayment,signer,fulfill} from "../fulfillment/service.mjs"
const env={STRIPE_SECRET:'whsec_fake',LINK_ID:'plink_example',AMOUNT:'200',CURRENCY:'eur',RESEND_KEY:'fake',FROM:'test@example.invalid'}
const session={id:'cs_live_123456789012345678901234567890123456',payment_status:'paid',payment_link:env.LINK_ID,amount_subtotal:200,amount_total:200,currency:'eur',mode:'payment',customer_details:{email:'test@example.invalid'}}
function request(data={},type='checkout.session.completed',secret=env.STRIPE_SECRET){
 const body=JSON.stringify({livemode:true,type,data:{object:{...session,...data}}})
 const t=Math.floor(Date.now()/1000)
 const sig=createHmac('sha256',secret).update(t+'.'+body).digest('hex')
 return new Request('https://example.invalid/stripe',{method:'POST',headers:{'stripe-signature':'t='+t+',v1='+sig},body})
}
import {page} from '../fulfillment/page.mjs'
const keys=new Map(),storage=new Map()
keys.put=keys.set
storage.put=storage.set
const deliver=()=>fulfill(storage,()=>signer(keys,true))
for(const event of ['checkout.session.expired','payment_intent.payment_failed','checkout.session.async_payment_failed','checkout.session.completed']){
 await processPayment(request({payment_status:'unpaid'},event),env,deliver)
 assert(!storage.has('order'))
}
await processPayment(request(),env,deliver)
const code=storage.get('order').code
await processPayment(request(),env,deliver)
assert.equal(storage.get('order').code,code)
console.log(JSON.stringify({page,code,id:session.id,publicKey:await signer(keys,false)}))
