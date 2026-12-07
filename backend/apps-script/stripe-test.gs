// TEST ONLY. Never deploy this module with a live API key.
// Owner-only Apps Script editor setup; no public scope approval or test fixture endpoint.
const TEST_PRICE_ID_='price_1UjvBaBy1mp3uuLASpdGZpyj';
const TEST_BRAND_='cybersilk';
const TEST_PAYMENT_HEADERS_=['Project ID','Offer hash','Attempt','Checkout session','Payment intent','Currency','Subtotal minor','Tax minor','Total minor','Status','Verified UTC','Created UTC'];
function testPaymentConfigured_(){
 const p=PropertiesService.getScriptProperties();
 return p.getProperty('STRIPE_TEST_ENABLED')==='true' && /^rk_test_/.test(p.getProperty('STRIPE_TEST_RESTRICTED_KEY')||'') && Boolean(p.getProperty('STRIPE_TEST_DATABASE_ID')) && p.getProperty('STRIPE_TEST_DATABASE_ID')!==p.getProperty('DATABASE_ID');
}
function stripeTest_(path,form,idempotency){
 if(!testPaymentConfigured_())throw Error('Test checkout disabled or isolated database not configured');
 if(!/^\/(checkout\/sessions(?:\/cs_test_[A-Za-z0-9]+)?|prices\/[A-Za-z0-9_]+|account|payment_intents\/pi_[A-Za-z0-9]+)$/.test(path))throw Error('Unsupported Stripe path');
 const key=PropertiesService.getScriptProperties().getProperty('STRIPE_TEST_RESTRICTED_KEY');
 const headers={Authorization:'Bearer '+key,'Stripe-Version':'2026-11-18.endive'};
 if(idempotency)headers['Idempotency-Key']=idempotency;
 const options={method:form?'post':'get',headers,muteHttpExceptions:true,followRedirects:false};
 if(form){options.contentType='application/x-www-form-urlencoded';options.payload=Object.keys(form).map(k=>encodeURIComponent(k)+'='+encodeURIComponent(String(form[k]))).join('&');}
 const res=UrlFetchApp.fetch('https://api.stripe.com/v1'+path,options);
 if(res.getResponseCode()!==200)throw Error('Stripe test request failed: HTTP '+res.getResponseCode());
 const j=JSON.parse(res.getContentText());
 if(j.livemode===true)throw Error('Live object rejected');
 return j;
}
function testPaymentSheet_(){
 if(!testPaymentConfigured_())throw Error('Test payment configuration missing');
 const p=PropertiesService.getScriptProperties();
 const ss=SpreadsheetApp.openById(p.getProperty('STRIPE_TEST_DATABASE_ID'));
 let sh=ss.getSheetByName('Stripe Test Payments');
 if(!sh){sh=ss.insertSheet('Stripe Test Payments');sh.appendRow(TEST_PAYMENT_HEADERS_);sh.setFrozenRows(1);}
 return sh;
}
function setupStripeTest(){
 if(!testPaymentConfigured_())throw Error('Configure isolated sandbox properties first');
 const a=stripeTest_('/account');if(a.id!=='acct_1R3uJoBy1mp3uuLA')throw Error('Unexpected Stripe account');
 const p=stripeTest_('/prices/'+TEST_PRICE_ID_);
 if(p.livemode!==false||!p.active||p.currency!=='aud'||p.unit_amount!==80000||p.tax_behavior!=='exclusive'||p.type!=='one_time')throw Error('Unexpected Stripe price');
 testPaymentSheet_();
 // Reconcile payments even if the browser never returns from Stripe.
 if(!ScriptApp.getProjectTriggers().some(t=>t.getHandlerFunction()==='reconcileStripeTestPayments'))ScriptApp.newTrigger('reconcileStripeTestPayments').timeBased().everyMinutes(5).create();
 console.log('Stripe sandbox account, price and isolated ledger verified.');
}
function testProject_(token,ss){
 if(!/^[a-f0-9]{64}$/i.test(String(token||'')))throw Error('Invalid reservation');
 const hash=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,token).map(x=>('0'+(x&255).toString(16)).slice(-2)).join('');
 const offers=ss.getSheetByName('Offer Tracking'),oc=findRow(offers,hash);
 if(!oc)throw Error('Unknown reservation');
 const o=offers.getRange(oc.getRow(),1,1,10).getValues()[0];
 if(o[4]!=='reserved'||!o[9]||Date.now()>=new Date(o[6]).getTime())throw Error('Reservation unavailable');
 const projects=ss.getSheetByName('Projects'),pc=findRow(projects,String(o[9]));
 if(!pc)throw Error('Unknown project');
 const v=projects.getRange(pc.getRow(),1,1,12).getValues()[0];
 if(v[0]!==o[9]||v[1]!==o[1]||v[2]!==hash||v[9]!=='yes'||v[10]!=='approved_test'||v[11]!=='test_checkout_ready')throw Error('Test project not approved');
 return {ref:String(v[0]),hash};
}
function testPaymentRows_(sh,ref){
 if(sh.getLastRow()<2)return [];
 return sh.getRange(2,1,sh.getLastRow()-1,12).getValues().map((v,i)=>({v,row:i+2})).filter(x=>x.v[0]===ref);
}
function testPaymentVerify_(sh,entry){
 const v=entry.v;
 if(!v[3])return {status:'not_created'};
 const j=stripeTest_('/checkout/sessions/'+v[3]);
 if(j.livemode!==false||j.mode!=='payment'||j.currency!=='aud'||j.client_reference_id!==v[0]||j.metadata?.brand!==TEST_BRAND_||j.metadata?.environment!=='sandbox'||j.metadata?.project_reference!==v[0]||j.metadata?.attempt!==String(v[2])||j.amount_subtotal!==80000||j.automatic_tax?.enabled!==true)throw Error('Session validation failed');
 let status=j.status==='expired'?'expired':j.status==='open'?'open':'pending';
 if(j.payment_status==='paid'&&j.status==='complete'){
 if(j.automatic_tax?.status!=='complete'||!Number.isInteger(j.amount_total)||!Number.isInteger(j.total_details?.amount_tax)||j.amount_total!==80000+j.total_details.amount_tax||typeof j.payment_intent!=='string')throw Error('Payment amount validation failed');
 const pi=stripeTest_('/payment_intents/'+j.payment_intent);
 if(pi.livemode!==false||pi.status!=='succeeded'||pi.currency!=='aud'||pi.amount_received!==j.amount_total||pi.metadata?.brand!==TEST_BRAND_||pi.metadata?.environment!=='sandbox'||pi.metadata?.project_reference!==v[0]||pi.metadata?.attempt!==String(v[2]))throw Error('Payment intent validation failed');
 if(pi.latest_charge){
 // Refund and dispute monitoring requires the signed event service. Test status is never fulfilment authority.
 }
 status='paid_test';
 }
 // Never record these payments in the live Payments tab or release production.
 sh.getRange(entry.row,5,1,7).setValues([[typeof j.payment_intent==='string'?j.payment_intent:'','aud',j.amount_subtotal,j.total_details?.amount_tax??'',j.amount_total??'',status,status==='paid_test'?(v[10]||new Date().toISOString()):'']]);SpreadsheetApp.flush();
 return {status,checkout_url:status==='open'&&/^https:\/\/checkout\.stripe\.com\//.test(j.url||'')?j.url:undefined,total_minor:j.amount_total,tax_minor:j.total_details?.amount_tax,reference:v[0],production_blocked:true};
}
function testCheckoutAction_(d,response){
 // Internal sandbox only; do not connect to anonymous public doPost.
 if(PropertiesService.getScriptProperties().getProperty('STRIPE_TEST_OPERATOR_ONLY')!=='true')return response(false,{error:'Sandbox operator mode disabled'});
 if(!testPaymentConfigured_())return response(false,{error:'Test checkout is not configured'});
 const ss=SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty('STRIPE_TEST_DATABASE_ID'));
 const project=testProject_(d.token,ss),sh=testPaymentSheet_(),rows=testPaymentRows_(sh,project.ref);
 const paid=rows.find(x=>x.v[9]==='paid_test');if(paid)return response(true,{status:'paid_test',reference:project.ref,production_blocked:true});
 let latest=rows[rows.length-1];
 if(latest&&latest.v[3]){
 const check=testPaymentVerify_(sh,latest);
 if(check.status!=='expired'||d.action==='test_payment_status')return response(true,check);
 latest=null;
 }
 if(d.action==='test_payment_status')return response(true,{status:'not_created'});
 // Persist an attempt before making the Stripe call, so retry uses the same idempotency key.
 if(!latest){const attempt=String(Utilities.getUuid());sh.appendRow([project.ref,project.hash,attempt,'','','aud',80000,'','','creating','',new Date().toISOString()]);SpreadsheetApp.flush();latest=testPaymentRows_(sh,project.ref).slice(-1)[0];}
 if(Date.now()-new Date(latest.v[11]).getTime()>23*3600000)throw Error('Unresolved checkout attempt needs operator review');
 const attempt=String(latest.v[2]),base=PropertiesService.getScriptProperties().getProperty('STRIPE_TEST_RETURN_URL');
 if(!base||!/^https:\/\/[a-z0-9.-]+(?::\d+)?\/[a-zA-Z0-9_/-]*$/.test(base))throw Error('Test return URL not configured');
 const f={mode:'payment','line_items[0][price]':TEST_PRICE_ID_,'line_items[0][quantity]':1,'automatic_tax[enabled]':'true','adaptive_pricing[enabled]':'false',client_reference_id:project.ref,success_url:base+'?payment=returned',cancel_url:base+'?payment=cancelled',integration_identifier:'cybersilk-sandbox-kqvptmra'};
 for(const key of ['brand','environment','project_reference','attempt']){const value={brand:TEST_BRAND_,environment:'sandbox',project_reference:project.ref,attempt}[key];f['metadata['+key+']']=value;f['payment_intent_data[metadata]['+key+']']=value;}
 const j=stripeTest_('/checkout/sessions',f,'cybersilk-test-'+attempt);
 if(j.livemode!==false||!/^cs_test_/.test(j.id)||!/^https:\/\/checkout\.stripe\.com\//.test(j.url||''))throw Error('Unexpected checkout session');
 sh.getRange(latest.row,4).setValue(j.id);sh.getRange(latest.row,10).setValue('open');SpreadsheetApp.flush();
 return response(true,{status:'open',checkout_url:j.url,reference:project.ref});
}
function reconcileStripeTestPayments(){
 if(!testPaymentConfigured_())return;
 const lock=LockService.getScriptLock();if(!lock.tryLock(10000))return;
 try{const sh=testPaymentSheet_();if(sh.getLastRow()<2)return;
 const rows=sh.getRange(2,1,sh.getLastRow()-1,12).getValues();
 rows.map((v,i)=>({v,row:i+2})).filter(x=>x.v[3]&&['open','pending','creating'].includes(x.v[9])).slice(0,30).forEach(x=>{try{testPaymentVerify_(sh,x);}catch(e){console.error('Sandbox reconciliation failed for '+x.v[0]);}});
 }finally{lock.releaseLock();}
}
