// CyberSilk interim audit intake. Deploy as a standalone Apps Script web app.
// Set Script Property DATABASE_ID to the private spreadsheet ID. Never publish the Sheet.
const VERSION='2026-12-07';
const PILLARS=['Spatial clarity','Material realism','Views & orientation','Lifestyle immersion','Digital experience'];
const SERVICES=['3D floorplans and interactive walkthroughs','Architectural renders and finishes selectors','Site-specific architectural visualisation','Lifestyle renders and walkthroughs','Interactive project websites and walkthroughs'];
function doGet(){return ContentService.createTextOutput(JSON.stringify({service:'CyberSilk audit intake',version:VERSION})).setMimeType(ContentService.MimeType.JSON);}
function doPost(e){
 const response=(ok,extra)=>ContentService.createTextOutput(JSON.stringify(Object.assign({ok:ok},extra||{}))).setMimeType(ContentService.MimeType.JSON);
 let lock;
 try{
  if(!e||!e.postData||e.postData.length>12000)return response(false,{error:'Invalid request'});
  const d=JSON.parse(e.postData.contents);
  if(d.action!=='audit')return response(false,{error:'Unsupported action'});
  const name=String(d.name||'').trim(),email=String(d.email||'').trim().toLowerCase(),company=String(d.company||'').trim(),url=String(d.project_url||'').trim();
  if(!name||name.length>100||!company||company.length>200||email.length>254||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)||url.length>1000||(url&&!/^https?:\/\//i.test(url))||d.privacy_acknowledged!==true||d.notice_version!==VERSION||!Array.isArray(d.answers)||d.answers.length!==5||!d.answers.every(x=>Number.isInteger(x)&&x>=1&&x<=5)||!/^[a-f0-9-]{36}$/i.test(String(d.request_id||'')))return response(false,{error:'Invalid audit fields'});
  const id=PropertiesService.getScriptProperties().getProperty('DATABASE_ID');
  if(!id)throw Error('Configuration missing');
  lock=LockService.getScriptLock();if(!lock.tryLock(10000))return response(false,{error:'Please retry'});
  const ss=SpreadsheetApp.openById(id),leads=ss.getSheetByName('Audit Leads'),audits=ss.getSheetByName('Audit Results');
  const auditId=String(d.request_id),existing=audits.getLastRow()>1?audits.getRange(2,1,audits.getLastRow()-1,1).createTextFinder(auditId).matchEntireCell(true).findNext():null;
  if(existing)return response(true,{audit_id:auditId});
  const safe=v=>/^[=+@\-\t\r]/.test(v)?"'"+v:v;
  const now=new Date().toISOString(),leadId='lead-'+auditId;
  const total=d.answers.reduce((a,b)=>a+b,0),min=Math.min(...d.answers),weak=PILLARS.filter((_,i)=>d.answers[i]===min&&min<5),rec=SERVICES.filter((_,i)=>d.answers[i]===min&&min<5);
  const leadExisting=leads.getLastRow()>1?leads.getRange(2,1,leads.getLastRow()-1,1).createTextFinder(leadId).matchEntireCell(true).findNext():null;
  if(!leadExisting)leads.appendRow([leadId,now,safe(name),safe(email),safe(company),safe(url),'yes',VERSION,d.followup_requested===true?'yes':'no','website', ['A','B','C'].includes(d.variant)?d.variant:'']);
  audits.appendRow([auditId,leadId,now,...d.answers,total,total<=11?'Significant buyer confidence gaps':total<=18?'Room for improvement':'Strong buyer presentation',weak.join('; '),rec.join('; ')]);
  SpreadsheetApp.flush();
  return response(true,{audit_id:auditId});
 }catch(err){return response(false,{error:'Unable to record audit; please retry'});}
 finally{if(lock&&lock.hasLock())lock.releaseLock();}
}
