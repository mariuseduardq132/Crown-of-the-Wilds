import {DurableObject} from 'cloudflare:workers'
import {processPayment,deliver} from './service.mjs'
export default {
 async fetch(request,env){
  try{
   return await processPayment(request,env,(id,email)=>{
    const order=env.ORDERS.get(env.ORDERS.idFromName(id))
    return order.send(id,email)
   })
  }catch{return new Response('Retry later',{status:503})}
 }
}
export class Order extends DurableObject {
 async send(id,email){
  return this.ctx.blockConcurrencyWhile(()=>deliver(this.ctx.storage,this.env,id,email))
 }
}
