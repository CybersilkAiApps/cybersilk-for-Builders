// CyberSilk interim audit intake. Deploy as a standalone Apps Script web app.
// Set Script Property DATABASE_ID to the private spreadsheet ID. Never publish the Sheet.
const VERSION='2026-12-07';
const PILLARS=['Spatial clarity','Material realism','Views & orientation','Lifestyle immersion','Digital experience'];
const SERVICES=['3D floorplans and interactive walkthroughs','Architectural renders and finishes selectors','Site-specific architectural visualisation','Lifestyle renders and walkthroughs','Interactive project websites and walkthroughs'];
function doGet(){return ContentService.createTextOutput(JSON.stringify({service:'CyberSilk audit intake',version:'3.0',offers_enabled:offerEnabled(),offer_duration_minutes:30,database_configured:Boolean(PropertiesService.getScriptProperties().getProperty('DATABASE_ID'))})).setMimeType(ContentService.MimeType.JSON);}
function doPost(e){
 const response=(ok,extra)=>ContentService.createTextOutput(JSON.stringify(Object.assign({ok:ok},extra||{}))).setMimeType(ContentService.MimeType.JSON);
 let lock;
 try{
  if(!e||!e.postData||e.postData.length>12000)return response(false,{error:'Invalid request'});
  const d=JSON.parse(e.postData.contents);
  if(d.action==='reserve'){const id=PropertiesService.getScriptProperties().getProperty('DATABASE_ID');if(!id)throw Error('Configuration missing');lock=LockService.getScriptLock();if(!lock.tryLock(10000))return response(false,{error:'Please retry'});return offerAction(d,SpreadsheetApp.openById(id),response);}
  if(d.action==='audit_v3'){const id=PropertiesService.getScriptProperties().getProperty('DATABASE_ID');if(!id)throw Error('Configuration missing');lock=LockService.getScriptLock();if(!lock.tryLock(10000))return response(false,{error:'Please retry'});return auditV3(d,SpreadsheetApp.openById(id),response);}
  if(d.action!=='audit')return response(false,{error:'Unsupported action'});
  const name=String(d.name||'').trim(),email=String(d.email||'').trim().toLowerCase(),company=String(d.company||'').trim(),url=String(d.project_url||'').trim();
  if(!name||name.length>100||!company||company.length>200||email.length>254||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||url.length>1000||(url&&!/^https?:\/\//i.test(url))||d.privacy_acknowledged!==true||d.notice_version!==VERSION||!Array.isArray(d.answers)||d.answers.length!==5||!d.answers.every(x=>Number.isInteger(x)&&x>=1&&x<=5)||!/^[a-f0-9-]{36}$/i.test(String(d.request_id||'')))return response(false,{error:'Invalid audit fields'});
  const id=PropertiesService.getScriptProperties().getProperty('DATABASE_ID');
  if(!id)throw Error('Configuration missing');
  lock=LockService.getScriptLock();if(!lock.tryLock(10000))return response(false,{error:'Please retry'});
  const ss=SpreadsheetApp.openById(id),leads=ss.getSheetByName('Audit Leads'),audits=ss.getSheetByName('Audit Results');
  const auditId=String(d.request_id),existing=audits.getLastRow()>1?audits.getRange(2,1,audits.getLastRow()-1,1).createTextFinder(auditId).matchEntireCell(true).findNext():null;
  if(existing)return response(true,Object.assign({audit_id:auditId},issueOffer(ss,auditId,d.offer_token)));
  const safe=v=>/^[=+@\-\t\r]/.test(v)?"'"+v:v;
  const now=new Date().toISOString(),leadId='lead-'+auditId;
  const total=d.answers.reduce((a,b)=>a+b,0),min=Math.min(...d.answers),weak=PILLARS.filter((_,i)=>d.answers[i]===min&&min<5),rec=SERVICES.filter((_,i)=>d.answers[i]===min&&min<5);
  const leadExisting=leads.getLastRow()>1?leads.getRange(2,1,leads.getLastRow()-1,1).createTextFinder(leadId).matchEntireCell(true).findNext():null;
  if(!leadExisting)leads.appendRow([leadId,now,safe(name),safe(email),safe(company),safe(url),'yes',VERSION,d.followup_requested===true?'yes':'no','website', ['A','B','C'].includes(d.variant)?d.variant:'']);
  audits.appendRow([auditId,leadId,now,...d.answers,total,total<=11?'Significant buyer confidence gaps':total<=18?'Room for improvement':'Strong buyer presentation',weak.join('; '),rec.join('; ')]);
  SpreadsheetApp.flush();
  return response(true,Object.assign({audit_id:auditId},issueOffer(ss,auditId,d.offer_token)));
 }catch(err){return response(false,{error:'Unable to record audit; please retry'});}
 finally{if(lock&&lock.hasLock())lock.releaseLock();}
}

const OFFER_TERMS='2026-12-07-draft';
function findRow(sheet,id){return sheet.getLastRow()>1?sheet.getRange(2,1,sheet.getLastRow()-1,1).createTextFinder(id).matchEntireCell(true).findNext():null;}
function offerEnabled(){return PropertiesService.getScriptProperties().getProperty('OFFERS_ENABLED')==='true';}
function offerAction(d,ss,response){
 if(!offerEnabled())return response(false,{error:'Offer not available'});
 if(!/^[a-f0-9]{64}$/i.test(String(d.token||'')))return response(false,{error:'Invalid offer token'});
 const sh=ss.getSheetByName('Offer Tracking'),key=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,d.token).map(x=>('0'+(x&255).toString(16)).slice(-2)).join('');
 const cell=findRow(sh,key);if(!cell)return response(false,{error:'Offer not found'});
 const row=cell.getRow(),v=sh.getRange(row,1,1,10).getValues()[0],now=Date.now();
 if(v[4]==='reserved')return response(true,{status:'reserved',deadline:new Date(v[6]).toISOString(),reference:v[9]});
 if(v[4]!=='issued'||now>=new Date(v[3]).getTime()){if(v[4]==='issued')sh.getRange(row,5).setValue('expired');return response(false,{error:'Offer expired or unavailable'});}
 if(d.action!=='reserve'||d.terms!==true||d.rights!==true||d.first_project!==true||d.terms_version!==OFFER_TERMS)return response(false,{error:'Required acknowledgements missing'});
 const project='project-'+Utilities.getUuid(),deadline=new Date(now+7*86400000).toISOString(),stamp=new Date(now).toISOString();
 const projects=ss.getSheetByName('Projects');
 // Write a stable project reference before creating the project so retries can recover.
 const ref=v[9]||project;sh.getRange(row,10).setValue(ref);SpreadsheetApp.flush();
 if(!findRow(projects,ref))projects.appendRow([ref,v[1],key,'','First-project architectural render','Pending scope review','',OFFER_TERMS,stamp,'yes','pending','awaiting plans']);
 sh.getRange(row,5,1,6).setValues([['reserved',stamp,deadline,800,'Pending first-project eligibility review',ref]]);SpreadsheetApp.flush();
 return response(true,{status:'reserved',deadline:deadline,reference:ref});
}
function issueOffer(ss,auditId,token){
 if(!offerEnabled()||!/^[a-f0-9]{64}$/i.test(String(token||'')))return {};
 const sh=ss.getSheetByName('Offer Tracking'),leads=ss.getSheetByName('Audit Leads'),leadId='lead-'+auditId,lead=findRow(leads,leadId);
 if(!lead)return {};
 const key=Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,token).map(x=>('0'+(x&255).toString(16)).slice(-2)).join('');
 const hit=findRow(sh,key);
 if(hit){const v=sh.getRange(hit.getRow(),1,1,10).getValues()[0];return v[1]===leadId&&v[4]==='issued'&&new Date(v[3]).getTime()>Date.now()?{offer:{expires_at:new Date(v[3]).toISOString(),server_now:new Date().toISOString()}}:{};}
 // Limit one issuance per submitted email. Manual eligibility approval remains required.
 const email=String(leads.getRange(lead.getRow(),4).getValue()).toLowerCase();
 const rows=sh.getLastRow()>1?sh.getRange(2,1,sh.getLastRow()-1,10).getValues():[];
 for(const r of rows){const l=findRow(leads,String(r[1]));if(l&&String(leads.getRange(l.getRow(),4).getValue()).toLowerCase()===email)return {};}
 const now=Date.now(),expires=new Date(now+30*60000).toISOString();sh.appendRow([key,leadId,new Date(now).toISOString(),expires,'issued','','',800,'Pending eligibility review','']);SpreadsheetApp.flush();
 return {offer:{expires_at:expires,server_now:new Date(now).toISOString()}};
}

const V3_KEYS=['spatial','emotion','finishes','layout','remote'];
const V3_PILLARS=['Floor-Plan & Spatial Clarity','Off-the-Plan Emotional Connection','Finishes & Upgrade Visualisation','Layout & Facade Customisation','Remote & Stakeholder Alignment'];
const V3_FOCUS=['Custom Homes','Townhouses','Volume Builds','Luxury Builds','Off-the-Plan Developments'];
function auditV3(d,ss,response){
 const name=String(d.name||'').trim(),email=String(d.email||'').trim().toLowerCase(),company=String(d.company||'').trim(),id=String(d.request_id||'');
 const scores=V3_KEYS.map(k=>d.pillarScores&&d.pillarScores[k]);
 if(!name||name.length>100||!company||company.length>200||email.length>254||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||!V3_FOCUS.includes(d.focus)||!scores.every(x=>Number.isInteger(x)&&x>=1&&x<=5)||d.privacy_acknowledged!==true||d.notice_version!=='2026-12-07-v3'||!/^[a-f0-9-]{36}$/i.test(id))return response(false,{error:'Invalid audit fields'});
 const leads=ss.getSheetByName('Audit Leads'),leadId='lead-'+id;
 let sh=ss.getSheetByName('Audit Results v3');
 if(!sh){sh=ss.insertSheet('Audit Results v3');sh.appendRow(['Audit ID','Lead ID','Completed UTC','Primary focus',...V3_PILLARS,'Total score','Stage','Lowest pillar','Source']);sh.setFrozenRows(1);sh.getRange(1,1,1,13).setFontWeight('bold').setBackground('#eeeeee');}
 if(findRow(sh,id))return response(true,Object.assign({audit_id:id},issueOffer(ss,id,d.offer_token)));
 const safe=v=>/^[=+@\-\t\r]/.test(v)?"'"+v:v,now=new Date().toISOString(),total=scores.reduce((a,b)=>a+b,0),lowest=V3_PILLARS[scores.indexOf(Math.min(...scores))];
 if(!findRow(leads,leadId))leads.appendRow([leadId,now,safe(name),safe(email),safe(company),'','yes','2026-12-07-v3',d.followup_requested===true?'yes':'no','cybersilk-buyer-confidence-audit',['A','B','C'].includes(d.variant)?d.variant:'']);
 sh.appendRow([id,leadId,now,d.focus,...scores,total,total<=11?'High Friction (Early Deposit Hesitation)':total<=18?'Moderate Friction (Selection & Approval Bottleneck)':'Low Friction (High Buyer Clarity)',lowest,'cybersilk-buyer-confidence-audit']);
 SpreadsheetApp.flush();return response(true,Object.assign({audit_id:id},issueOffer(ss,id,d.offer_token)));
}
