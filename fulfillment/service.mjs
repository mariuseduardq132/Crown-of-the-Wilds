import {createHmac,timingSafeEqual,randomBytes,sign,generateKeyPairSync} from 'node:crypto'
import {Buffer} from 'node:buffer'
const reply=status=>new Response(null,{status})
// The link uses tax-exclusive pricing. Adaptive Pricing reports the buyer's
// local amount separately in presentment_details, not in this EUR subtotal.
function matchesPrice(s,env){
 const base=Number(env.AMOUNT)
 if(s.currency!==env.CURRENCY||!Number.isSafeInteger(base)||s.amount_subtotal!==base)return false
 const details=s.total_details
 if((details?.amount_discount??0)!==0||(details?.amount_shipping??0)!==0)return false
 const tax=details?.amount_tax??0
 if(!Number.isSafeInteger(tax)||tax<0||!Number.isSafeInteger(s.amount_total))return false
 if(tax>0&&(!s.automatic_tax?.enabled||s.automatic_tax.status!=='complete'))return false
 return s.amount_total===base+tax
}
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
 if(s.mode!=='payment'||!matchesPrice(s,env)||
    !sessionId.test(s.id))return reply(422)
 await send(s.id)
 return reply(204)
}
export const sessionId=/^cs_live_[A-Za-z0-9]{32,160}$/
export async function signer(storage,issue){
 let keys=await storage.get('keys')
 if(!keys){
  const pair=generateKeyPairSync('ec',{namedCurve:'prime256v1'})
  keys={pub:pair.publicKey.export({format:'jwk'}),pem:pair.privateKey.export({type:'pkcs8',format:'pem'})}
  await storage.put('keys',keys)
 }
 if(!issue)return keys.pub
 const body='C2.'+randomBytes(16).toString('hex')
 return body+'.'+sign('sha256',Buffer.from(body),{key:keys.pem,dsaEncoding:'ieee-p1363'}).toString('base64')
}
export async function fulfill(storage,create){
 if((await storage.get('order'))?.code)return
 await storage.put('order',{code:await create(),created:Date.now()})
}
