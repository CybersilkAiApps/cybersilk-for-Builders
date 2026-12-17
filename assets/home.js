/* CyberSilk Spaces homepage: finishes preview, hero film and private inquiry drawer. */
(() => {
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function reveal(image) {
    if (!reduceMotion.matches && image.animate) {
      image.animate([{opacity: .7}, {opacity: 1}], {duration: 320, easing: 'ease-out'});
    }
  }

  const options = document.getElementById('options');
  const kitchen = document.getElementById('kitchen');
  const status = document.getElementById('preview-status');
  const names = {warm: 'travertine and oak', coastal: 'Calacatta and white', dark: 'Nero and charcoal'};
  let lastView = {finish: 'warm', light: 'am'};
  let requestedImage;
  function showKitchen() {
    const finish = options.querySelector('[name="finish"]:checked').value;
    const light = options.querySelector('[name="light"]:checked').value;
    const next = new Image();
    requestedImage = next;
    status.textContent = '';
    kitchen.setAttribute('aria-busy', 'true');
    next.onload = () => {
      if (requestedImage !== next) return;
      kitchen.src = next.src;
      kitchen.alt = 'Sample kitchen with ' + names[finish] + (light === 'am' ? ' in daylight' : ' at dusk');
      kitchen.removeAttribute('aria-busy');
      reveal(kitchen);
      lastView = {finish, light};
    };
    next.onerror = () => {
      if (requestedImage !== next) return;
      for (const radio of options.querySelectorAll('input')) {
        radio.checked = radio.value === lastView[radio.name];
      }
      kitchen.removeAttribute('aria-busy');
      status.textContent = 'That view could not load. Please try again.';
    };
    next.src = '/finishes/residence-a/img/' + finish + '-' + light + '.jpg';
  }

  options.hidden = false;
  options.addEventListener('change', showKitchen);
  // Browsers may restore a visitor’s choices when returning from the full selector.
  window.addEventListener('pageshow', () => {
    if (options.querySelector(':checked:not([checked])')) showKitchen();
  });
})();

// Hero film: a quiet loop of the Aurel demo. Paused for reduced motion and when off screen.
(() => {
  const film = document.getElementById('hero-film');
  if (!film) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const sync = () => { if (still.matches) { film.pause(); film.removeAttribute('autoplay'); } else film.play().catch(() => {}); };
  still.addEventListener('change', sync); sync();
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { if (still.matches) return; e.isIntersecting ? film.play().catch(() => {}) : film.pause(); }).observe(film);
})();

(function(){
var dialog=document.getElementById('inquiry'),form=document.getElementById('cf'),button=document.getElementById('cfb'),note=document.getElementById('cfn'),confirmation=document.getElementById('confirmation'),lastTrigger=null,sending=false;
var live=/(^|\.)cybersilk\.online$/.test(location.hostname)&&location.protocol==='https:';
var recovery=document.getElementById('inquiry-recovery'),emailFallback=document.getElementById('inquiry-email');
var endpoint=String(window.CYBERSILK_INQUIRY_ENDPOINT||'');var intakeReady=/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(endpoint);var requestId=null,lastPayload=null;
function defaultButton(){return intakeReady?'Submit Project Inquiry':'Prepare Email Inquiry'}
button.textContent=defaultButton();
function recoveryEmail(d){var fields=[['Name',d.name],['Role',d.role],['Company',d.company],['Website',d.website],['Work email',d.email],['Phone',d.phone],['Engagement',d.interest],['Inquiry source',d.inquiry_source],['Project value',d.project_value],['Timeline',d.timeline],['Stage',d.project_stage],['Project type',d.project_type],['Project brief',d.message]];return 'mailto:hello@cybersilk.online?subject='+encodeURIComponent('CyberSilk Spaces private project inquiry')+'&body='+encodeURIComponent(fields.filter(function(x){return x[1]}).map(function(x){return x[0]+': '+x[1]}).join('\n'));}
function message(t,error){note.textContent=t;note.classList.toggle('error',!!error)}
var developerContext=document.getElementById('developer-context');
function openInquiry(trigger){developerContext.hidden=true;lastTrigger=trigger;document.getElementById('inquiry-source').value=trigger.dataset.inquiry;document.getElementById('interest').value=trigger.dataset.inquiry==='Priority Pilot Allocation'?'Priority Pilot Allocation':'Full-Residence Scope';form.hidden=false;confirmation.hidden=true;recovery.hidden=true;message('');if(typeof dialog.showModal==='function'){if(!dialog.open)dialog.showModal();dialog.scrollTop=0;if(matchMedia('(pointer: coarse)').matches){document.getElementById('close-inquiry').focus({preventScroll:true})}else{form.elements.namedItem('name').focus({preventScroll:true})}}else{location.href='mailto:hello@cybersilk.online?subject=Private%20project%20inquiry'}}
document.querySelectorAll('[data-inquiry]').forEach(function(trigger){trigger.addEventListener('click',function(){openInquiry(trigger)})});
function close(){if(!sending&&dialog.open)dialog.close()}
document.getElementById('close-inquiry').addEventListener('click',close);document.getElementById('finish').addEventListener('click',close);
dialog.addEventListener('cancel',function(e){if(sending)e.preventDefault()});dialog.addEventListener('close',function(){if(lastTrigger)lastTrigger.focus()});
function normalizeCompanyWebsite(value){var raw=String(value||'').trim();if(!raw||/\s/.test(raw))throw Error('Invalid website');if(!/^[a-z][a-z0-9+.-]*:/i.test(raw))raw='https://'+raw;var u=new URL(raw);if(!['http:','https:'].includes(u.protocol)||u.username||u.password||!u.hostname.includes('.')||u.hostname.split('.').some(function(part){return !part||!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i.test(part)})||u.href.length>500)throw Error('Invalid website');return u.href;}
form.addEventListener('submit',async function(e){
e.preventDefault();if(sending||!form.reportValidity())return;var d=Object.fromEntries(new FormData(form));Object.keys(d).forEach(function(k){d[k]=String(d[k]).trim()});
if(d._honey)return;if(!d.name||!d.company){message('Please enter your name and company.',true);return}
try{d.website=normalizeCompanyWebsite(d.website)}catch(err){message('Please enter a valid company website, such as company.com.au.',true);form.elements.namedItem('website').focus();return}
if(d.plans_link){try{var planUrl=new URL(d.plans_link);if(planUrl.protocol!=='https:'||planUrl.username||planUrl.password)throw Error('scheme')}catch(err){message('Please provide an HTTPS architectural plans link without embedded credentials, or leave this field blank.',true);form.elements.namedItem('plans_link').focus();return}}
if(!live){message('Preview only. No inquiry was transmitted. Please use the live website to submit.',true);return}
emailFallback.href=recoveryEmail(d);
if(!intakeReady){message('Online intake is temporarily unavailable. Your brief is ready to send directly by email.',false);recovery.hidden=false;return;}
delete d._honey;var fingerprint=JSON.stringify(d);if(!requestId||fingerprint!==lastPayload){requestId=crypto.randomUUID();lastPayload=fingerprint;}d.action='project_inquiry';d.request_id=requestId;
sending=true;button.disabled=true;button.textContent='Submitting…';recovery.hidden=true;message('');
var controller=new AbortController(),timer=setTimeout(function(){controller.abort()},25000);
try{var r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(d),signal:controller.signal,redirect:'follow'});var j=await r.json().catch(function(){throw Error('Unexpected intake response (HTTP '+r.status+')')});if(!r.ok||j.ok!==true||j.recorded!==true||j.reference!==requestId){var known=['Invalid request','Invalid field','Invalid fields','Invalid email','Invalid website','Invalid plans link','Invalid engagement preference','Required fields missing','Field exceeds maximum length','Please retry','Busy; retry','Intake busy. Please retry later.','Unable to confirm inquiry receipt'];throw Error(known.includes(j.error)?j.error:'Unconfirmed intake response (HTTP '+r.status+')')}requestId=null;lastPayload=null;form.reset();form.hidden=true;confirmation.hidden=false;confirmation.focus()}catch(err){console.warn('CyberSilk inquiry: '+(err.name==='AbortError'?'Request timed out':err.message));message('We could not confirm receipt. Your details are retained. Retry or send your brief directly by email.',true);recovery.hidden=false}finally{clearTimeout(timer);sending=false;button.disabled=false;button.textContent=defaultButton()}
});
// Service links (/?service=x#inquire) open the brief with that topic. The intake keeps its existing engagement values.
var developerTopics=new Map([
  ['developers','Luxury property development'],
  ['visualisation','Architectural visualisation'],
  ['sales','Interactive property sales'],
  ['private','Private buyer experiences'],
  ['galleries','Immersive sales galleries'],
  ['intelligence','AI and sales intelligence'],
  ['marketing','Luxury property marketing']
]);
function openTopic(key,trigger){
  var cta=document.querySelector('[data-inquiry="Project brief"]');
  if(!cta)return false;
  openInquiry(cta);
  var topic=developerTopics.get(key);
  if(topic){
    if(trigger)lastTrigger=trigger;
    document.getElementById('inquiry-source').value='Developers / '+topic;
    developerContext.querySelector('span').textContent=topic;
    developerContext.hidden=false;
  }
  return true;
}
document.querySelectorAll('a[href^="/?service="]').forEach(function(link){
  link.addEventListener('click',function(e){
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    var key=new URL(link.href).searchParams.get('service');
    if(openTopic(key,link)){e.preventDefault();history.replaceState(null,'',link.getAttribute('href'));}
  });
});
function route(){if(location.hash==='#inquire')openTopic(new URLSearchParams(location.search).get('service'),null)}
window.addEventListener('hashchange',route);route();
})();
