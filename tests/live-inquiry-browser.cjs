const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { createHash } = require('node:crypto');

(async () => {
  const context = {window:{}};
  vm.runInNewContext(fs.readFileSync('assets/inquiry-config.js','utf8'),context);
  const expected = context.window.CYBERSILK_INQUIRY_ENDPOINT;
  const browser = await chromium.launch({headless:true});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const id=createHash('sha256').update('cybersilk-browser-'+process.env.GITHUB_RUN_ID).digest('hex').slice(0,32).replace(/^(........)(....)(....)(....)(............)$/,'$1-$2-$3-$4-$5');
    await page.addInitScript(({id})=>{Object.defineProperty(Crypto.prototype,'randomUUID',{value:()=>id,configurable:true});},{id});
    page.on('console',m=>{if(m.text().startsWith('CyberSilk inquiry:'))console.log(m.text())});
    page.on('requestfailed',r=>{if(r.url().startsWith('https://script.google'))console.log('Intake request failed: '+r.failure()?.errorText)});
    page.on('response',r=>{if(r.url().startsWith('https://script.google'))console.log('Intake HTTP '+r.status()+'; response host '+new URL(r.url()).hostname)});
    const res=await page.goto('https://cybersilk.online/?qa='+process.env.GITHUB_RUN_ID,{waitUntil:'domcontentloaded',timeout:45000});
    assert(res && res.ok(),'Live website unavailable');
    await page.waitForFunction(expected=>window.CYBERSILK_INQUIRY_ENDPOINT===expected,expected,{timeout:20000});
    await page.locator('.hero-content [data-inquiry="Priority Pilot Allocation"]').click();
    const form=page.locator('#cf');
    for(const [k,v] of Object.entries({name:'CyberSilk Browser QA TEST',company:'CyberSilk INTERNAL BROWSER TEST — not a prospect',website:'https://cybersilk.online',email:'hello@cybersilk.online',message:'Synthetic website browser integration test; no customer or commercial commitment.'}))await form.locator('[name="'+k+'"]').fill(v);
    for(const k of ['role','project_value','timeline','project_stage','project_type'])await form.locator('[name="'+k+'"]').selectOption({index:1});
    await form.locator('#cfb').click();
    await page.waitForFunction(()=>!document.getElementById('confirmation').hidden||!document.getElementById('inquiry-recovery').hidden,{},{timeout:40000});
    assert(await page.locator('#confirmation').isVisible(),'Website did not confirm receipt');
    console.log('Live mobile browser displayed confirmed inquiry receipt; QA reference '+id);
  } finally {await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1});
