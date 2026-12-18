const {chromium}=require('playwright');
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const output=path.join(root,'test-output');
fs.mkdirSync(output,{recursive:true});
const origin='https://cybersilk.online';
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.webp':'image/webp','.gif':'image/gif','.mp4':'video/mp4','.svg':'image/svg+xml'};
const wait=async(fn,ms=8000)=>{const end=Date.now()+ms;while(Date.now()<end){if(await fn())return;await new Promise(r=>setTimeout(r,100));}throw Error('Timed out waiting for rendered state')};
async function checkImage(image){
 await image.scrollIntoViewIfNeeded();
 await wait(()=>image.evaluate(i=>Boolean(i.currentSrc)&&i.complete));
 await image.evaluate(i=>i.decode());
 assert(await image.evaluate(i=>i.naturalWidth>0),'Image did not load');
}
async function run(){
 const browser=await chromium.launch({headless:true});
 try{
 for(const [name,width,height] of [['mobile-small',320,568],['mobile',390,844],['mobile-large',430,932],['tablet',768,1024],['desktop',1440,900]]){
  const context=await browser.newContext({viewport:{width,height},isMobile:name.startsWith('mobile'),hasTouch:name.startsWith('mobile'),deviceScaleFactor:1});
  let submissions=[],rejectInquiry=true;
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin===origin&&u.pathname==='/assets/inquiry-config.js')return route.fulfill({contentType:'text/javascript',body:"window.CYBERSILK_INQUIRY_ENDPOINT='https://script.google.com/macros/s/QA_TEST/exec';"});
   if(u.hostname==='script.google.com'&&u.pathname==='/macros/s/QA_TEST/exec'){const headers={'access-control-allow-origin':origin};const data=JSON.parse(route.request().postData());submissions.push(data);return route.fulfill({status:rejectInquiry?503:200,contentType:'application/json',headers,body:JSON.stringify(rejectInquiry?{ok:false}:{ok:true,recorded:true,reference:data.request_id})});}
   if(u.origin!==origin)return route.abort();
   let local=path.resolve(root,'.'+decodeURIComponent(u.pathname));
   if(!local.startsWith(root+path.sep)&&local!==root)return route.fulfill({status:403,body:'Forbidden'});
   if(fs.existsSync(local)&&fs.statSync(local).isDirectory())local=path.join(local,'index.html');
   if(!fs.existsSync(local)||!fs.statSync(local).isFile())return route.fulfill({status:404,body:'Not found'});
   const ext=path.extname(local);return route.fulfill({path:local,contentType:types[ext]||'application/octet-stream'});
  });
  const page=await context.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const overflow=async()=>assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Horizontal page overflow');
  const snap=async id=>page.screenshot({path:path.join(output,name+'-'+id+'.png'),fullPage:true,animations:'disabled'});
  await page.goto(origin+'/builders/',{waitUntil:'domcontentloaded'});
  await page.locator('h1').waitFor();await overflow();
  assert.match(await page.locator('h1').innerText(),/Pre-Construction Visualization & Interactive Finish Sign-Off for Luxury Builders/);
  assert(await page.locator('.hero-image').evaluate(i=>i.complete&&i.naturalWidth>0).catch(()=>false)||await page.locator('.hero-image').evaluate(i=>i.decode().then(()=>true)));
  assert.equal(await page.locator('.hero-image').getAttribute('src'),'/assets/hero/plan.webp');
  assert.equal(await page.locator('main > section').first().getAttribute('id'),'explainer');
  assert.equal(await page.locator('#services .service-card').count(),8);
  assert.equal(await page.locator('#services .service-copy h3').count(),8);
  for(const card of await page.locator('#services .service-card').all()){
   await card.scrollIntoViewIfNeeded();
   for(const img of await card.locator('img').all())await checkImage(img);
   const boxes=await card.evaluate(c=>({image:c.querySelector('.service-visual').getBoundingClientRect().toJSON(),copy:c.querySelector('.service-copy').getBoundingClientRect().toJSON()}));
   assert(boxes.copy.left>=boxes.image.right-2,'Service brief must appear beside image');
  }
  assert.equal(await page.locator('#services .service-grid').evaluate(g=>getComputedStyle(g).gridTemplateColumns.split(' ').length),width>=1050?2:1);
  await overflow();
  await page.locator('#services').scrollIntoViewIfNeeded();
  await snap('services');
  await page.locator('#services [data-inquiry="360° Virtual Tour scope"]').click();
  assert(await page.locator('#inquiry').evaluate(d=>d.open));
  assert.equal(await page.locator('#inquiry-source').inputValue(),'360° Virtual Tour scope');
  await page.locator('#close-inquiry').click();
  assert.equal(await page.locator('#concepts .concept-card img').count(),3);
  for(const img of await page.locator('#concepts .concept-card img').all())await checkImage(img);
  assert.equal(await page.locator('.material-pair img').count(),2);
  await page.locator('.material-pair').scrollIntoViewIfNeeded();
  for(const img of await page.locator('.material-pair img').all())await checkImage(img);
  await overflow();
  await page.evaluate(()=>scrollTo(0,0));
  await snap('home');
  assert(await page.locator('.hero-content [data-inquiry]').evaluate(b=>b.getBoundingClientRect().height>=44),'Primary CTA touch target');
  if(name.startsWith('mobile'))assert(await page.locator('.navlinks').isVisible(),'Mobile navigation must remain accessible');
  await page.locator('.milestone.pilot [data-inquiry="Priority Pilot Allocation"]').click();
  assert(await page.locator('#inquiry').evaluate(d=>d.open));
  assert(await page.locator('#inquiry').evaluate(d=>d.scrollWidth<=d.clientWidth+2),'Inquiry drawer overflows');
  assert(await page.locator('#close-inquiry').evaluate(b=>b.getBoundingClientRect().height>=44),'Close button touch target');
  if(name.startsWith('mobile'))assert(await page.locator('#cf').evaluate(f=>getComputedStyle(f).gridTemplateColumns.split(' ').length===1),'Mobile form must be single column');
  const f=page.locator('#cf');
  assert.equal(await f.locator('#interest').inputValue(),'Priority Pilot Allocation');
  for(const [field,value] of Object.entries({name:'QA Test',company:'CyberSilk Internal QA',website:'https://example.com',email:'qa@example.com',plans_link:'https://example.com/plans',message:'Automated intercepted smoke test — no email sent'}))await f.locator('[name="'+field+'"]').fill(value);
  for(const field of ['role','project_value','timeline','project_stage','project_type'])await f.locator('[name="'+field+'"]').selectOption({index:1});
  await snap('inquiry');
  await f.locator('#cfb').click();
  await page.locator('#inquiry-recovery').waitFor({state:'visible'});
  assert.equal(await f.locator('[name=company]').inputValue(),'CyberSilk Internal QA');
  assert.equal(await page.locator('#confirmation').isVisible(),false);
  assert.match(await page.locator('#inquiry-email').getAttribute('href'),/^mailto:hello@cybersilk\.online\?/);
  assert((await page.locator('#inquiry-email').getAttribute('href')).includes('CyberSilk%20Internal%20QA'));
  rejectInquiry=false;
  await f.locator('#cfb').click();
  await page.locator('#confirmation').waitFor({state:'visible'});
  assert.equal(submissions.length,2);assert.equal(submissions[1].interest,'Priority Pilot Allocation');assert.equal(submissions[1].plans_link,'https://example.com/plans');assert.equal(submissions[1].inquiry_source,'Priority Pilot Allocation');assert.equal(submissions[1].action,'project_inquiry');assert.equal(submissions[0].request_id,submissions[1].request_id);
  await page.locator('#finish').click();
  assert.equal(await page.locator('#inquiry').evaluate(d=>d.open),false);
  await page.locator('[data-inquiry="Signature Single-Build Scope"]').click();
  assert.equal(await f.locator('#interest').inputValue(),'Full-Residence Scope');
  assert.equal(await f.locator('#inquiry-source').inputValue(),'Signature Single-Build Scope');
  await page.locator('#close-inquiry').click();
  // The developer-led homepage: reached from the builder page, using only locally served pages and intercepted intake.
  assert.equal(await page.locator('#developers a').getAttribute('href'),'/');
  await checkImage(page.locator('#developers img'));
  assert.equal(await page.locator('.method-steps li').count(),5);
  await page.locator('.developer-nav').click();
  await page.waitForURL(origin+'/');
  await overflow();
  await snap('home-developers');
  assert.equal(await page.locator('.masthead picture source').getAttribute('srcset'),'/aurel/media/4k/sky.webp');
  await checkImage(page.locator('#hero-image'));
  assert.equal(await page.locator('.hero-content a[href="/aurel/"]').count(),1);
  assert(await page.locator('.hero-content [data-inquiry="Priority Pilot Allocation"]').evaluate(b=>b.getBoundingClientRect().height>=44),'Homepage pilot CTA touch target');
  if(name.startsWith('mobile'))assert(await page.locator('.links').isVisible(),'Homepage navigation must remain accessible');
  assert.equal(await page.locator('#method .method-steps li').count(),5);
  assert.equal(await page.locator('#engagement .scope-card').count(),3);
  assert.equal(await page.locator('.directory a[href^="/tour/"], .directory a[href^="/explainer/"]').count(),0,'Old sample tour links must not return');
  for(const [source,interest] of [['Development Launch Scope','Full-Residence Scope'],['Build Partner','Full-Residence Scope'],['Priority Pilot Allocation','Priority Pilot Allocation']]){
   await page.locator('#engagement [data-inquiry="'+source+'"]').click();
   assert(await page.locator('#inquiry').evaluate(d=>d.open));
   assert.equal(await f.locator('#interest').inputValue(),interest);
   assert.equal(await f.locator('#inquiry-source').inputValue(),source);
   assert(await page.locator('#inquiry').evaluate(d=>d.scrollWidth<=d.clientWidth+2),'Homepage inquiry drawer overflows');
   if(name.startsWith('mobile'))assert(await page.locator('#cf').evaluate(f=>getComputedStyle(f).gridTemplateColumns.split(' ').length===1),'Homepage mobile form must be single column');
   await page.locator('#close-inquiry').click();
  }
  assert.equal(await page.locator('.directory details').count(),6);
  await page.locator('.links a[href="#services"]').click();
  for(const service of await page.locator('.directory details').all()){
   if(!await service.evaluate(d=>d.open))await service.locator('summary').click();
   assert(await service.locator('.description').isVisible());
   assert.match(await service.locator('a[href*="?service="]').getAttribute('href'),/^\/\?service=[a-z]+#inquire$/);
   await overflow();
   await service.locator('summary').click();
  }
  for(const finish of ['warm','coastal','dark']){
   await page.locator('#palette label:has([value="'+finish+'"])').click();
   for(const light of ['pm','am']){
    await page.locator('#lighting label:has([value="'+light+'"])').click();
    const expected='/finishes/residence-a/img/'+finish+'-'+light+'.jpg';
    await wait(()=>page.locator('#kitchen').evaluate((img,url)=>img.currentSrc===url,origin+expected));
    await checkImage(page.locator('#kitchen'));
   }
  }
  await page.locator('summary').first().click();
  await snap('developers');
  await page.locator('a[href="/?service=visualisation#inquire"]').click();
  await page.locator('#inquiry').waitFor({state:'visible'});
  assert.equal(await f.locator('#interest').inputValue(),'Full-Residence Scope');
  assert.equal(await f.locator('#inquiry-source').inputValue(),'Developers / Architectural visualisation');
  assert(await page.locator('#developer-context').isVisible());
  await page.locator('#close-inquiry').click();
  await page.locator('.nav [data-inquiry]').click();
  assert.equal(await page.locator('#developer-context').isVisible(),false);
  assert.equal(await f.locator('#inquiry-source').inputValue(),'Private consultation');
  assert.equal(submissions.length,2);
  await page.goto(origin+'/?service=marketing#inquire',{waitUntil:'domcontentloaded'});
  await page.locator('#inquiry').waitFor({state:'visible'});
  assert.equal(await f.locator('#inquiry-source').inputValue(),'Developers / Luxury property marketing');
  await page.goto(origin+'/developers/#services',{waitUntil:'domcontentloaded'});
  await page.waitForURL(origin+'/#services');
  await page.goto(origin+'/tour/12-banksia-ave/',{waitUntil:'domcontentloaded'});
  await wait(()=>page.locator('#shot').evaluate(i=>i.complete&&i.naturalWidth>0));
  await overflow();await snap('walkthrough');
  const before=await page.locator('#lab').textContent();await page.locator('#next').click();assert.notEqual(await page.locator('#lab').textContent(),before);
  await wait(()=>page.locator('#shot').evaluate(i=>i.complete&&i.naturalWidth>0&&!i.classList.contains('fade')));
  await page.locator('#plan .zone[data-id="kitchen"]').click();assert.match(await page.locator('#lab').textContent(),/kitchen/i);
  await page.goto(origin+'/finishes/residence-a/',{waitUntil:'domcontentloaded'});
  await wait(()=>page.locator('#ca,#cb').evaluateAll(cs=>cs.some(c=>c.getContext('2d').getImageData(750,498,1,1).data[3]>0)));
  await overflow();await snap('finishes');
  await page.locator('#ld').click();assert.equal(await page.locator('#ld').getAttribute('aria-pressed'),'true');
  await wait(()=>page.locator('#cap').textContent().then(x=>x.includes('Dusk')));
  await wait(()=>page.locator('#ca,#cb').evaluateAll(cs=>cs.some(c=>getComputedStyle(c).opacity==='1'&&c.getContext('2d').getImageData(750,498,1,1).data[3]>0)));
  // Probe the surface itself, the two unrelated surfaces and a fixed point in
  // the scene. A working label or whole-image tint must not pass this check.
  const samplePoints=[
    [[1390,330],[605,612],[454,431],[488,510]], // tiles, vanity, tap, basin
    [[1260,865],[680,229],[233,363],[725,515]], // floor, wall, wardrobe, bed
    [[221,838],[1320,355],[913,522],[432,566]], // floor, wall, joinery, sofa
    [[1128,523],[380,822],[568,240],[616,694]], // deck, paving, trim, water
    [[731,468],[998,468],[375,459],[801,205]]   // facade, timber, frame, sky
  ];
  const zoom=page.locator('#roomZoom');
  const pixels=points=>page.locator('#roomCanvas').evaluate((canvas,points)=>{
    const ctx=canvas.getContext('2d');
    return points.map(([x,y])=>Array.from(ctx.getImageData(x-1,y-1,3,3).data));
  },points);
  const openRoom=async i=>{
    await page.locator('#roomNav button').nth(i+1).click();
    await wait(()=>zoom.isEnabled());
    assert(await page.locator('#otherRoom').isVisible());
    assert(await page.locator('#roomCanvas').isVisible());
    assert.equal(await zoom.getAttribute('aria-pressed'),'false');
    await overflow();
  };
  const defaults=[],chosen=[];
  for(const [i,points] of samplePoints.entries()){
    await openRoom(i);
    let before=await pixels(points);
    defaults.push(before);
    for(let j=0;j<3;j++){
      const group=page.locator('#roomCats .room-choice').nth(j);
      const seen=new Set();
      for(let k=0;k<3;k++){
        const button=group.locator('button').nth(k);
        await button.click({timeout:6000});
        const finish=await button.textContent();
        assert.equal(await button.getAttribute('aria-pressed'),'true');
        assert.equal(await page.locator('#surfaceFinish').textContent(),finish);
        assert.equal(await page.locator('#roomSummary tr').nth(3*i+j).locator('td').nth(1).textContent(),finish);
        const after=await pixels(points);
        seen.add(JSON.stringify(after[j]));
        for(let p=0;p<points.length;p++)if(p!==j)assert.deepEqual(after[p],before[p],finish+' affected another surface');
        before=after;
      }
      assert.equal(seen.size,3,'Each choice must change the preview for '+await group.getAttribute('aria-label'));
    }
    chosen.push(before);
    await zoom.click();
    assert.equal(await zoom.getAttribute('aria-pressed'),'true');
    assert(await page.locator('#roomDetail').evaluate(c=>c.clientWidth>document.querySelector('#roomCanvas').clientWidth));
    await overflow();
  }
  await page.reload({waitUntil:'domcontentloaded'});
  for(const [i,points] of samplePoints.entries()){
    await openRoom(i);
    assert.deepEqual(await pixels(points),chosen[i],'Refresh should restore each space');
  }
  await page.locator('#reset').click();
  await wait(()=>zoom.isEnabled());
  assert.deepEqual(await pixels(samplePoints[4]),defaults[4],'Reset should also repaint the active room');
  await openRoom(0);
  assert.deepEqual(await pixels(samplePoints[0]),defaults[0]);
  await page.locator('#roomNav button').first().click();
  assert(await page.locator('#kitchenSection').isVisible());
  await page.goto(origin+'/explainer/',{waitUntil:'domcontentloaded'});assert.equal(await page.locator('video').count(),3);await overflow();await snap('explainer');
  await page.goto(origin+'/buyer-confidence-audit/',{waitUntil:'domcontentloaded'});
  await overflow();await snap('assessment');
  for(let i=0;i<5;i++){await page.locator('#question input[type=radio]').first().check();await page.locator('#next').click();}
  assert(await page.locator('#capture').isVisible());
  assert.equal(await page.locator('#offerDialog').count(),0);
  assert.deepEqual(errors,[],'Unexpected browser exceptions');
  await context.close();console.log(name+': all browser checks passed; submission intercepted, no external email sent');
 }
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
