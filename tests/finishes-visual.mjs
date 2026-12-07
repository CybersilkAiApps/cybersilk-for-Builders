import { chromium, webkit, devices } from 'playwright';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const mode=process.env.QA_MODE||'desktop';
const mobile=mode==='mobile';
const browser=await (mobile?webkit:chromium).launch({headless:true});
const context=await browser.newContext(mobile?{...devices['iPhone 13']}:{viewport:{width:1440,height:900},deviceScaleFactor:1});
const page=await context.newPage();
const errors=[], networkErrors=[], report={mode, checks:[],errors,networkErrors};
const folder='qa-artifacts/'+mode;
await mkdir(folder,{recursive:true});
page.on('pageerror',err=>errors.push(err.message));
page.on('requestfailed',r=>{if(new URL(r.url()).hostname==='127.0.0.1')networkErrors.push(r.url()+': '+r.failure()?.errorText)});
page.on('response',r=>{if(new URL(r.url()).hostname==='127.0.0.1'&&r.status()>=400)networkErrors.push(r.status()+' '+r.url())});
const $=s=>page.locator(s);
const snap=async canvas=>createHash('sha256').update(await canvas.evaluate(c=>c.toDataURL())).digest('hex');
const check=(label,fn)=>Promise.resolve().then(fn).then(()=>{report.checks.push({label,pass:true});console.log('PASS '+label)},e=>{report.checks.push({label,pass:false,error:e.message});console.error('FAIL '+label+' '+e.message)});
const ready=async()=>{await page.waitForFunction(()=>document.querySelector('#roomCap')?.textContent.includes('Textured preview'),{},{timeout:25000});};
const choose=async(room)=>{await $('#roomNav button').nth(room).click();if(room>0)await ready()};
const checkLayout=async()=>{const result=await page.evaluate(()=>({viewport:document.documentElement.clientWidth,doc:document.documentElement.scrollWidth,body:document.body.scrollWidth,stage:document.querySelector('[id="otherRoom"]:not([hidden]) .stage, [id="kitchenSection"]:not([hidden]) .stage')?.getBoundingClientRect().width}));assert.ok(result.doc<=result.viewport+2,JSON.stringify(result));assert.ok(result.stage>200,JSON.stringify(result))};
try{
await page.goto('http://127.0.0.1:8765/finishes/residence-a/',{waitUntil:'domcontentloaded'});
await check('Kitchen loads and renders a nonblank canvas',async()=>{
 await page.waitForFunction(()=>[...document.querySelectorAll('#stage canvas')].some(c=>{const d=c.getContext('2d').getImageData(750,498,1,1).data;return d[3]>0}),{},{timeout:25000});
 await checkLayout();await page.screenshot({path:folder+'/kitchen.png',fullPage:true});
});
await check('Kitchen palette changes pixels',async()=>{
 const visible=async()=>{const id=await page.evaluate(()=>[...document.querySelectorAll('#stage canvas')].find(c=>c.style.opacity==='1')?.id||'ca');return snap($('#'+id))};
 let a=await visible();await $('#presets button').nth(2).click();await page.waitForFunction(()=>document.querySelector('#cap').textContent.includes('Nero marble'));await page.waitForTimeout(1300);assert.notEqual(await visible(),a);
});
for(let i=1;i<=5;i++){
 await check('Room '+i+' navigation and layout',async()=>{await choose(i);await checkLayout();assert.ok(await $('#roomCanvas').isVisible());});
 for(let j=0;j<3;j++)await check('Room '+i+' category '+j+' all three finish options change pixels',async()=>{
  const section=()=>$('#roomCats .cat').nth(j);
  const button=k=>section().locator('button').nth(k);
  await button(0).click();await ready();const a=await snap($('#roomCanvas'));
  await button(1).click();await ready();const b=await snap($('#roomCanvas'));assert.notEqual(a,b);
  await button(2).click();await ready();const c=await snap($('#roomCanvas'));assert.notEqual(b,c);assert.notEqual(a,c);
  assert.equal(await button(2).getAttribute('aria-pressed'),'true');
 });
 await check('Room '+i+' main/detail and day/dusk',async()=>{
  await $('#roomPrimary').click();await ready();let a=await snap($('#roomCanvas'));
  await $('#roomSecondary').click();await ready();let b=await snap($('#roomCanvas'));assert.notEqual(a,b);
  await $('#roomDusk').click();await ready();let c=await snap($('#roomCanvas'));assert.notEqual(b,c);
  await $('#roomMorning').click();await ready();assert.equal(await snap($('#roomCanvas')),b);
  await $('#roomPrimary').click();await ready();
  await page.screenshot({path:folder+'/room-'+i+'.png',fullPage:true});
  await $('#roomCanvas').screenshot({path:folder+'/room-'+i+'-canvas.png'});
 });
}
await check('Selections persist after reload',async()=>{
 await choose(3);await $('#roomCats .cat').nth(1).locator('button').nth(2).click();await ready();
 await page.reload({waitUntil:'domcontentloaded'});await choose(3);
 assert.equal(await $('#roomCats .cat').nth(1).locator('button').nth(2).getAttribute('aria-pressed'),'true');
});
await check('Reset restores defaults',async()=>{
 await $('#reset').click();await ready();for(let j=0;j<3;j++)assert.equal(await $('#roomCats .cat').nth(j).locator('button').first().getAttribute('aria-pressed'),'true');
});
await check('No local asset errors or uncaught exceptions',()=>{assert.deepEqual(networkErrors,[]);assert.deepEqual(errors,[])});
}finally{
 await writeFile(folder+'/report.json',JSON.stringify(report,null,2));await browser.close();
}
if(report.checks.some(c=>!c.pass))process.exitCode=1;
