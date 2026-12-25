import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHmac,verify,createPublicKey} from 'node:crypto'
import {processPayment,signer,fulfill} from './service.mjs'
const env={STRIPE_SECRET:'whsec_fake',LINK_ID:'plink_example',AMOUNT:'500',CURRENCY:'eur',RESEND_KEY:'fake',FROM:'test@example.invalid'}
const session={id:'cs_live_123456789012345678901234567890123456',payment_status:'paid',payment_link:env.LINK_ID,amount_total:500,currency:'eur',mode:'payment',customer_details:{email:'test@example.invalid'}}
function request(data={},type='checkout.session.completed',secret=env.STRIPE_SECRET){
 const body=JSON.stringify({livemode:true,type,data:{object:{...session,...data}}})
 const t=Math.floor(Date.now()/1000)
 const sig=createHmac('sha256',secret).update(t+'.'+body).digest('hex')
 return new Request('https://example.invalid/stripe',{method:'POST',headers:{'stripe-signature':'t='+t+',v1='+sig},body})
}
test('reject invalid signatures, unpaid, unrelated and mismatched sessions',async()=>{
 const fail=()=>assert.fail('unexpected delivery')
 assert.equal((await processPayment(request({},undefined,'wrong'),env,fail)).status,400)
 for(const change of [{payment_status:'unpaid'},{payment_link:'plink_other'},{mode:'subscription'},{amount_total:1},{currency:'usd'},{id:'bad'}])
  await processPayment(request(change),env,fail)
})
test('paid events grant one reusable signed code',async()=>{
 const order=new Map(),keys=new Map()
 for(const store of [keys,order])store.put=store.set
 const send=()=>fulfill(order,()=>signer(keys,true))
 const key=await signer(keys,false)
 await processPayment(request(),env,send)
 const code=order.get('order').code
 await processPayment(request({},'checkout.session.async_payment_succeeded'),env,send)
 assert.equal(order.get('order').code,code)
 const [p,id,sig]=code.split('.')
 assert(verify('sha256',Buffer.from(p+'.'+id),{key:createPublicKey({key,format:'jwk'}),dsaEncoding:'ieee-p1363'},Buffer.from(sig,'base64')))
})
