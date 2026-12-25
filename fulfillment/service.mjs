import {createHmac,timingSafeEqual,randomBytes,sign,createPublicKey} from 'node:crypto'
import {Buffer} from 'node:buffer'
const reply=status=>new Response(null,{status})
export async function processPayment(req,env,send){
 if(req.method!=='POST'||new URL(req.url).pathname!=='/stripe')return reply(404)
 if(!env.STRIPE_SECRET?.startsWith('whsec_')||!/^plink_[a-zA-Z0-9]+$/.test(env.LINK_ID)||
    !/^[1-9]\d*$/.test(env.AMOUNT)||! /^[a-z]{3}$/.test(env.CURRENCY))return reply(503)
 const parts=(req.headers.get('stripe-signature')||'').split(',')
 const t=parts.find(x=>x.startsWith('t='))?.slice(2)
 if(!/^\d+$/.test(t)||Math.abs(Date.now()/1000-Number(t))>300)return reply(400)
 const body=await req.text()
 const mac=createHmac('sha256',env.STRIPE_SECRET).update(t+'.'+body).digest()
 if(!parts.some(p=>/^v1=[a-f0-9]{64}$/.test(p)&&timingSafeEqual(mac,Buffer.from(p.slice(3),'hex'))))return reply(400)
 const event=JSON.parse(body)
 if(event.livemode!==true||!['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type))return reply(204)
 const s=event.data.object
 if(s.payment_link!==env.LINK_ID||s.payment_status!=='paid')return reply(204)
 if(s.mode!=='payment'||s.currency!==env.CURRENCY||s.amount_total!==Number(env.AMOUNT)||
    !/^cs_live_[a-zA-Z0-9]+$/.test(s.id)||!/^\S+@\S+$/.test(s.customer_details?.email||''))return reply(422)
 await send(s.id,s.customer_details.email)
 return reply(204)
}
export async function deliver(storage,env,id,email,post=fetch){
 let order=await storage.get('order')
 if(order?.sent)return
 if(!env.RESEND_KEY||!env.FROM)throw Error('Missing mail configuration')
 if(!order){
  const pem=env.SIGNING_KEY.replaceAll('\\n','\n')
  const pub=createPublicKey(pem).export({format:'jwk'})
  if(pub.x!=='s59mHPYePdCGBeXcn2rG6fnGldCDd71kyeCzU6LrMrQ'||pub.y!=='JHCOXZ-f3Nu9WFBO4SMaychmzR0lAxGqNv1NQBoaA6g')throw Error('Wrong game key')
  const body='C2.'+randomBytes(16).toString('hex')
  const code=body+'.'+sign('sha256',Buffer.from(body),{key:pem,dsaEncoding:'ieee-p1363'}).toString('base64')
  order={code,created:Date.now()}
  await storage.put('order',order)
 }
 // Stop ambiguous retries before the provider's 24-hour deduplication window expires.
 if(Date.now()-order.created>=23*3600000)throw Error('Manual delivery review required')
 const response=await post('https://api.resend.com/emails',{
  method:'POST',signal:AbortSignal.timeout(10000),
  headers:{Authorization:'Bearer '+env.RESEND_KEY,'Content-Type':'application/json','Idempotency-Key':'shores/'+id},
  body:JSON.stringify({from:env.FROM,to:[email],subject:'Crown of the Wilds — The Far Shores license',
   text:'Thank you for your purchase!\n\nOpen Campaigns → The Far Shores, paste this license and choose Activate DLC.\n\n'+order.code+'\n\nKeep this email to reactivate your game on another device.'})
 })
 if(!response.ok||!(await response.json()).id)throw Error('Mail provider did not confirm')
 await storage.put('order',{...order,sent:true})
}
