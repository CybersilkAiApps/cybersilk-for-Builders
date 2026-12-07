export const PRICE_ID='price_1UjvBaBy1mp3uuLASpdGZpyj';
export const SUBTOTAL=80000;
export const BRAND='cybersilk';
export const ENV='sandbox';
export function authorized(token,operator=false){
 return token?.email_verified===true&&token.cybersilkTester===true&&(!operator||token.cybersilkOperator===true);
}
export function ownsOrder(order,uid){return order?.environment===ENV&&order.ownerUid===uid;}
export function checkoutEligible(order){return order?.environment===ENV&&order.scope==='approved_test'&&order.synthetic===true&&order.productionBlocked===true&&order.riskHold!==true&&['approved','creating','open','expired'].includes(order.status);}
export function validSession(s,order,id){
 return s?.livemode===false&&s.mode==='payment'&&s.currency==='aud'&&s.client_reference_id===id&&s.metadata?.brand===BRAND&&s.metadata?.environment===ENV&&s.metadata?.order_id===id&&s.metadata?.attempt===order.attempt&&s.amount_subtotal===SUBTOTAL&&s.automatic_tax?.enabled===true;
}
export function verifiedPayment(s,pi,order,id){
 return validSession(s,order,id)&&s.status==='complete'&&s.payment_status==='paid'&&s.automatic_tax?.status==='complete'&&Number.isSafeInteger(s.total_details?.amount_tax)&&s.total_details.amount_tax>=0&&s.amount_total===SUBTOTAL+s.total_details.amount_tax&&typeof s.payment_intent==='string'&&pi!=null&&s.payment_intent===pi.id&&pi.livemode===false&&pi.status==='succeeded'&&pi.currency==='aud'&&pi.amount_received===s.amount_total&&pi.metadata?.brand===BRAND&&pi.metadata?.environment===ENV&&pi.metadata?.order_id===id&&pi.metadata?.attempt===order.attempt;
}
export function returnUrl(value){const u=new URL(value);if(u.protocol!=='https:'||u.username||u.password||u.search||u.hash)throw Error('Invalid sandbox return URL');return u.toString();}
