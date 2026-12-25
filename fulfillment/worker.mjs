import {DurableObject} from 'cloudflare:workers'
import {processPayment,signer,fulfill,sessionId} from './service.mjs'
import {page} from './page.mjs'
const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'"}
const object=(env,id)=>env.ORDERS.get(env.ORDERS.idFromName(id))
export default {
 async fetch(request,env){
  try{
   const path=new URL(request.url).pathname
   if(path==='/success'&&request.method==='GET')return new Response(page,{headers:{...headers,'Content-Type':'text/html; charset=utf-8'}})
   if(path==='/public-key'&&request.method==='GET')return Response.json(await object(env,'issuer-v1').key(),{headers})
   if(path==='/claim'&&request.method==='POST'){
    if(request.headers.get('Content-Type')!=='application/json')return new Response(null,{status:400})
    const {id}=await request.json()
    if(typeof id!=='string'||!sessionId.test(id))return new Response(null,{status:400})
    const code=await object(env,id).read()
    return Response.json({code},{status:code?200:202,headers})
   }
   return await processPayment(request,env,id=>object(env,id).complete())
  }catch{return new Response('Retry later',{status:503,headers})}
 }
}
export class Order extends DurableObject {
 key(){return this.ctx.blockConcurrencyWhile(()=>signer(this.ctx.storage,false))}
 issue(){return this.ctx.blockConcurrencyWhile(()=>signer(this.ctx.storage,true))}
 complete(){return this.ctx.blockConcurrencyWhile(()=>fulfill(this.ctx.storage,()=>object(this.env,'issuer-v1').issue()))}
 async read(){return (await this.ctx.storage.get('order'))?.code||null}
}
