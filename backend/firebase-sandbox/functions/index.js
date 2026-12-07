import {initializeApp} from 'firebase-admin/app';
import {getFirestore,FieldValue} from 'firebase-admin/firestore';
import {onCall,onRequest,HttpsError} from 'firebase-functions/v2/https';
import {defineSecret,defineString} from 'firebase-functions/params';
import Stripe from 'stripe';
import {randomUUID} from 'node:crypto';
import {PRICE_ID,SUBTOTAL,BRAND,ENV,authorized,ownsOrder,checkoutEligible,validSession,verifiedPayment,returnUrl} from './policy.js';
initializeApp();
const db=getFirestore();
const restricted=defineSecret('CYBERSILK_STRIPE_TEST_KEY');
const signing=defineSecret('CYBERSILK_STRIPE_TEST_WEBHOOK');
const target=defineString('CYBERSILK_SANDBOX_PROJECT');
const returnBase=defineString('CYBERSILK_SANDBOX_RETURN_URL');
const region='australia-southeast1';
const orders=db.collection('cybersilkSandboxOrders');
const events=db.collection('cybersilkSandboxEvents');
const limits=db.collection('cybersilkSandboxRateLimits');
const opts={region,maxInstances:3,timeoutSeconds:60};
function guard(){if(!target.value()||process.env.GCLOUD_PROJECT!==target.value()||!target.value().includes('sandbox'))throw new HttpsError('failed-precondition','Isolated sandbox project required');}
function client(){guard();const key=restricted.value();if(!/^rk_test_/.test(key))throw new HttpsError('failed-precondition','Restricted test key required');return new Stripe(key,{apiVersion:'2026-11-18.endive',maxNetworkRetries:2,timeout:12000});}
function auth(req,operator=false){guard();if(!req.auth||!authorized(req.auth.token,operator))throw new HttpsError('permission-denied','Approved sandbox tester required');return req.auth.uid;}
function idFrom(req){const id=req.data?.orderId;if(typeof id!=='string'||!/^[-a-f0-9]{36}$/.test(id))throw new HttpsError('invalid-argument','Invalid order reference');return id;}
async function rate(uid,action,limit){const ref=limits.doc(uid+'_'+action);await db.runTransaction(async t=>{const snap=await t.get(ref),d=snap.data(),now=Date.now(),same=d&&now-d.since<60000;const count=same?d.count+1:1;if(count>limit)throw new HttpsError('resource-exhausted','Retry later');t.set(ref,{since:same?d.since:now,count});});}
async function owned(req){const uid=auth(req),id=idFrom(req),ref=orders.doc(id),snap=await ref.get();if(!ownsOrder(snap.data(),uid))throw new HttpsError('not-found','Order unavailable');return {uid,id,ref,order:snap.data()};}
// Operator creates synthetic order for their own test account only. No real builder files accepted.
export const createSandboxFixture=onCall(opts,async req=>{const uid=auth(req,true);await rate(uid,'fixture',2);const id=randomUUID();await orders.doc(id).create({environment:ENV,ownerUid:uid,synthetic:true,scope:'approved_test',productionBlocked:true,riskHold:false,status:'approved',createdAt:FieldValue.serverTimestamp()});return {orderId:id,productionBlocked:true};});
export const startSandboxCheckout=onCall({...opts,secrets:[restricted]},async req=>{
 const {uid,id,ref}=await owned(req);await rate(uid,'checkout',5);const stripe=client();
 const order=await db.runTransaction(async t=>{const snap=await t.get(ref),o=snap.data();if(!ownsOrder(o,uid)||!checkoutEligible(o))throw new HttpsError('failed-precondition','Order not eligible');if(o.status==='creating'||o.status==='open'){if(!o.attempt||Date.now()-o.attemptMs>23*3600000)throw new HttpsError('failed-precondition','Operator reconciliation required');return o;}const next={attempt:randomUUID(),attemptMs:Date.now(),sessionId:null,status:'creating'};t.update(ref,next);return {...o,...next};});
 if(order.sessionId){const s=await stripe.checkout.sessions.retrieve(order.sessionId);if(!validSession(s,order,id))throw new HttpsError('failed-precondition','Invalid session');if(s.status==='open'&&s.url?.startsWith('https://checkout.stripe.com/'))return {url:s.url,productionBlocked:true};throw new HttpsError('failed-precondition','Check payment status or request operator reconciliation');}
 const metadata={brand:BRAND,environment:ENV,order_id:id,attempt:order.attempt},base=returnUrl(returnBase.value());
 const price=await stripe.prices.retrieve(PRICE_ID);if(price.livemode!==false||!price.active||price.unit_amount!==SUBTOTAL||price.currency!=='aud'||price.tax_behavior!=='exclusive'||price.type!=='one_time')throw new HttpsError('failed-precondition','Unexpected price');
 const s=await stripe.checkout.sessions.create({mode:'payment',line_items:[{price:PRICE_ID,quantity:1}],automatic_tax:{enabled:true},adaptive_pricing:{enabled:false},client_reference_id:id,metadata,payment_intent_data:{metadata},success_url:base+'?payment=returned',cancel_url:base+'?payment=cancelled',integration_identifier:'cybersilk-sandbox-kqvptmra'},{idempotencyKey:'cybersilk-sandbox-'+order.attempt});
 if(!validSession(s,order,id)||!s.id.startsWith('cs_test_')||!s.url?.startsWith('https://checkout.stripe.com/'))throw new HttpsError('failed-precondition','Unexpected checkout response');
 await db.runTransaction(async t=>{const o=(await t.get(ref)).data();if(!ownsOrder(o,uid)||o.attempt!==order.attempt||o.riskHold)throw new HttpsError('failed-precondition','Order changed');if(o.sessionId&&o.sessionId!==s.id)throw new HttpsError('failed-precondition','Session conflict');if(['creating','open'].includes(o.status))t.update(ref,{sessionId:s.id,status:'open'});});
 return {url:s.url,productionBlocked:true};
});
export const sandboxPaymentStatus=onCall(opts,async req=>{const {uid,order}=await owned(req);await rate(uid,'status',15);return {status:order.status,riskHold:order.riskHold===true,productionBlocked:true,totalMinor:order.totalMinor??null};});
// Verify the signature on the raw request body; never accept unsigned Apps Script events.
export const sandboxStripeWebhook=onRequest({...opts,secrets:[restricted,signing]},async(req,res)=>{
 if(req.method!=='POST')return res.status(405).end();
 if(!Buffer.isBuffer(req.rawBody)||req.rawBody.length>256000)return res.status(400).end();
 let stripe,event;
 try{stripe=client();const signature=req.get('stripe-signature');if(!signature)throw Error();event=stripe.webhooks.constructEvent(req.rawBody,signature,signing.value(),300);if(event.livemode!==false)throw Error();}catch{return res.status(400).end();}
 const type=event.type,obj=event.data.object;
 const checkout=['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.async_payment_failed','checkout.session.expired'].includes(type);
 const risk=['charge.refunded','charge.dispute.created','charge.dispute.funds_withdrawn','refund.created','refund.updated'].includes(type);
 if(!checkout&&!risk)return res.status(200).end();
 try{
 let id,attempt,s,pi;
 if(checkout){s=await stripe.checkout.sessions.retrieve(obj.id);id=s.metadata?.order_id;attempt=s.metadata?.attempt;if(s.metadata?.brand!==BRAND||s.metadata?.environment!==ENV)return res.status(200).end();if(s.payment_status==='paid'&&typeof s.payment_intent==='string')pi=await stripe.paymentIntents.retrieve(s.payment_intent);}
 else{if(typeof obj.payment_intent!=='string')return res.status(200).end();pi=await stripe.paymentIntents.retrieve(obj.payment_intent);if(pi.metadata?.brand!==BRAND||pi.metadata?.environment!==ENV)return res.status(200).end();id=pi.metadata.order_id;attempt=pi.metadata.attempt;}
 if(!/^[-a-f0-9]{36}$/.test(id||''))return res.status(200).end();
 const ref=orders.doc(id),eventRef=events.doc(event.id);
 await db.runTransaction(async t=>{const [seen,snap]=await Promise.all([t.get(eventRef),t.get(ref)]);if(seen.exists)return;const o=snap.data();if(!o||o.environment!==ENV||o.attempt!==attempt)throw Error('Unknown sandbox order or attempt');if(checkout&&(!validSession(s,o,id)||(o.sessionId&&o.sessionId!==s.id)))throw Error('Session mismatch');
 if(risk){t.update(ref,{riskHold:true,status:'risk_hold_test',productionBlocked:true});}
 else if(!o.riskHold){const patch={sessionId:s.id,productionBlocked:true};if(verifiedPayment(s,pi,o,id)){Object.assign(patch,{status:'paid_test',paymentIntentId:pi.id,totalMinor:s.amount_total,taxMinor:s.total_details.amount_tax,verifiedAt:FieldValue.serverTimestamp()});}else if(s.payment_status==='paid'){throw Error('Payment verification failed');}else if(o.status!=='paid_test'){patch.status=s.status==='expired'?'expired':type==='checkout.session.async_payment_failed'?'failed_test':'pending';}t.update(ref,patch);}
 t.create(eventRef,{type,orderId:id,createdAt:FieldValue.serverTimestamp()});
 });return res.status(200).end();
 }catch{console.error('Sandbox event reconciliation failed');return res.status(500).end();}
});
