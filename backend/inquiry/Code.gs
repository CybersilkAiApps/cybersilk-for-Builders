// Standalone Apps Script web app. Do not replace the existing audit deployment.
// Set script properties DATABASE_ID (private spreadsheet) and NOTIFICATION_EMAIL.
const FIELDS={name:120,role:100,company:160,website:500,email:254,phone:40,interest:100,inquiry_source:120,project_value:100,timeline:100,project_stage:100,project_type:100,plans_link:2000,message:2000};
const COLS=['Reference','Received UTC','Notification status',...Object.keys(FIELDS)];
function doGet(){return reply({ok:true,service:'CyberSilk inquiry intake',version:1});}
function reply(d){return ContentService.createTextOutput(JSON.stringify(d)).setMimeType(ContentService.MimeType.JSON);}
function literal(s){return /^[=+@\-\s]/.test(s)?"'"+s:s;}
function getSheet(){const id=PropertiesService.getScriptProperties().getProperty('DATABASE_ID');if(!id)throw Error('Missing configuration');const ss=SpreadsheetApp.openById(id);let sh=ss.getSheetByName('Project Inquiries');if(!sh){sh=ss.insertSheet('Project Inquiries');sh.appendRow(COLS);sh.setFrozenRows(1);}return sh;}
function doPost(e){
 let lock;
 try{
  if(!e||!e.postData||e.postData.length>12000)return reply({ok:false,error:'Invalid request'});
  const d=JSON.parse(e.postData.contents);
  if(d.action!=='project_inquiry'||d._honey||!(/^[a-f0-9-]{36}$/i.test(d.request_id||'')))return reply({ok:false,error:'Invalid request'});
  const v={};for(const k of Object.keys(FIELDS)){if(d[k]!=null&&typeof d[k]!=='string')return reply({ok:false,error:'Invalid fields'});v[k]=String(d[k]||'').trim();if(v[k].length>FIELDS[k])return reply({ok:false,error:'Invalid fields'});}
  if(!['name','role','company','website','email','interest','project_value','timeline','project_stage','project_type'].every(k=>v[k])||!/^\S+@[^\s@]+\.[^\s@]+$/.test(v.email)||/[\r\n]/.test(v.email)||!/^https?:\/\/[^\s]+$/i.test(v.website)||v.plans_link&&!/^https:\/\/[^\s@]+$/i.test(v.plans_link)||!['Priority Pilot Allocation','Full-Residence Scope'].includes(v.interest))return reply({ok:false,error:'Invalid fields'});
  lock=LockService.getScriptLock();if(!lock.tryLock(8000))return reply({ok:false,error:'Busy; retry'});
  const sh=getSheet(),ref=d.request_id,last=sh.getLastRow();
  const existing=last>1?sh.getRange(2,1,last-1,1).createTextFinder(ref).matchEntireCell(true).findNext():null;
  if(existing)return reply({ok:true,reference:ref,recorded:true});
  // Conservative global hourly cap to protect public intake and notification quotas.
  const recent=last>1?sh.getRange(Math.max(2,last-59),2,Math.min(last-1,60),1).getValues().filter(r=>Date.now()-new Date(r[0]).getTime()<3600000).length:0;
  if(recent>=30)return reply({ok:false,error:'Intake busy; please contact CyberSilk directly'});
  sh.appendRow([ref,new Date().toISOString(),'pending',...Object.keys(FIELDS).map(k=>literal(v[k]))]);SpreadsheetApp.flush();
  const row=sh.getLastRow(),to=PropertiesService.getScriptProperties().getProperty('NOTIFICATION_EMAIL');
  try{if(!to||MailApp.getRemainingDailyQuota()<1)throw Error('Notification unavailable');MailApp.sendEmail({to,subject:'CyberSilk project inquiry '+ref,body:Object.keys(FIELDS).filter(k=>v[k]).map(k=>k+': '+v[k]).join('\n'),replyTo:v.email});sh.getRange(row,3).setValue('sent');}catch(err){sh.getRange(row,3).setValue('pending');}
  return reply({ok:true,reference:ref,recorded:true});
 }catch(err){return reply({ok:false,error:'Unable to confirm receipt; retry with same reference'});}
 finally{if(lock&&lock.hasLock())lock.releaseLock();}
}
// Run manually from Apps Script editor to retry pending notifications. Never expose this via doPost.
function retryPendingNotifications(){const lock=LockService.getScriptLock();if(!lock.tryLock(8000))return;try{const sh=getSheet(),to=PropertiesService.getScriptProperties().getProperty('NOTIFICATION_EMAIL');if(!to||sh.getLastRow()<2)return;const rows=sh.getRange(2,1,sh.getLastRow()-1,COLS.length).getDisplayValues();for(let i=0;i<rows.length&&MailApp.getRemainingDailyQuota()>0;i++){const r=rows[i];if(r[2]!=='pending')continue;try{MailApp.sendEmail({to,subject:'CyberSilk project inquiry '+r[0],body:Object.keys(FIELDS).map((k,j)=>k+': '+r[j+3]).join('\n')});sh.getRange(i+2,3).setValue('sent');}catch(err){break;}}}finally{lock.releaseLock();}}
