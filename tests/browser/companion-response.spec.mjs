import {test,expect,chromium} from '@playwright/test';
import {readFile,cp,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
test.use({actionTimeout:10000});
const checker='https://www.walmart.ca/en/account/giftcards/balance';
const rejection='The gift card number and PIN entered do not match. Please try again.';
// Invented identities only. All merchant requests are intercepted before loading.
const fixture=`<!doctype html><form id="check-gift-card-balance-form"><input name="gc-number"><input name="securitycode"><button type="submit">Check Balance</button></form><script>
window.submissions=0;window.kind='positive';window.respond=()=>{if(kind==='timeout')return;if(kind==='rejected'){const a=document.createElement('p');a.role='alert';a.textContent=${JSON.stringify(rejection)};document.querySelector('form').append(a);return;}const d=document.createElement('div');d.role='dialog';d.innerHTML=kind==='blocked'?'<h2>Verify you are human</h2>':'<h2>Gift card balance</h2><p class="cardnumber">Ending in '+document.querySelector('[name="gc-number"]').value.replace(/\\D/g,'').slice(-4)+'</p><p class="balance">Balance: $'+(kind==='zero'?'0.00':'12.34')+'</p><button>Check another card balance</button>';if(d.querySelector('button'))d.querySelector('button').onclick=()=>d.remove();document.body.append(d);};document.querySelector('form').onsubmit=e=>{e.preventDefault();submissions++;respond();};document.querySelector('form').oninput=()=>document.querySelectorAll('form [role=alert]:not([hidden])').forEach(e=>e.remove());</script>`;
const packet=['WMGC-REQUEST\t1','ref\tcardNumber\tpin',...['1111','2222','3333'].map((tail,i)=>`${String(i+1).repeat(8)}-${String(i+1).repeat(4)}-4${String(i+1).repeat(3)}-8${String(i+1).repeat(3)}-${String(i+1).repeat(12)}\t000000000000${tail}\t000${i+1}`)].join('\n');

test('accepted baseline reproduces inline rejection as waiting',async({page})=>{
 test.skip(!process.env.C2_BASELINE_PROBE,'Optional historical reproduction requires the locally retained baseline commit.');
 await page.route('**/*',r=>r.abort());await page.setContent(fixture);
 const source=execFileSync('git',['show','78bb9e4:companion/src/core/merchant-fields.js'],{encoding:'utf8'}).replace('export ','');
 await page.addScriptTag({content:source+';window.baseline=createMerchantFields(document,window);'});
 expect(await page.evaluate(()=>baseline.fill('0000000000001111','0001'))).toBe(true);
 await page.evaluate(()=>{kind='rejected';respond();});
 expect(await page.evaluate(()=>baseline.read('0000000000001111','0001'))).toEqual({state:'waiting'});
 expect(await page.evaluate(()=>submissions)).toBe(0);
});

for(const distribution of ['extension','bookmarklet'])for(const scenario of ['rejection recovery','persistence failure','manual fallback','unavailable fill'])test(`${distribution}: ${scenario}`,async({},info)=>{
 let context;let ui,page;
 if(distribution==='extension'){
  const ext=info.outputPath('extension');await mkdir(ext,{recursive:true});await cp(path.resolve('companion/gc-wallet-companion'),ext,{recursive:true});
  const launcher=path.join(ext,'checker-launcher.js');await writeFile(launcher,(await readFile(launcher,'utf8')).replace("attachShadow({mode:'closed'})","attachShadow({mode:'open'})"));
  context=await chromium.launchPersistentContext(info.outputPath('profile'),{channel:'chromium',headless:true,args:[`--disable-extensions-except=${ext}`,`--load-extension=${ext}`,'--proxy-server=http://127.0.0.1:9','--proxy-bypass-list=<-loopback>'],viewport:{width:1400,height:900}});
 }else context=await chromium.launchPersistentContext(info.outputPath('profile'),{headless:true,viewport:{width:1400,height:900}});
 try{
  const unexpected=[];await context.route('**/*',r=>{if(r.request().url()===checker)return r.fulfill({contentType:'text/html',body:fixture});if(r.request().url().startsWith('chrome-extension://'))return r.continue();unexpected.push(r.request().url());return r.abort();});
  page=await context.newPage();await page.goto(checker);
  if(distribution==='extension'){ui=page.frameLocator('iframe[title="Private GC Wallet manual review"]');}
  else{await page.evaluate(()=>{const original=Element.prototype.attachShadow;Element.prototype.attachShadow=function(o){return original.call(this,{...o,mode:'open'})};});await page.addScriptTag({content:await readFile('companion/release-assets/companion/bookmarklet.js','utf8')});ui=page.locator('#wmgc-helper-v01');}
  await ui.locator('#queueTab').click();await ui.locator('#input').fill(packet);await ui.locator('#import').click();await expect(ui.locator('#status')).toContainText('3 added');
  const supportReport=async()=>{if(!await ui.locator('#queuePanel').isVisible())await ui.locator('#queueTab').click();await ui.locator('#supportTools').evaluate(e=>e.open=true);const pending=page.waitForEvent('download');await ui.locator('#downloadSupport').click();return JSON.parse(await readFile(await (await pending).path(),'utf8'));};
  if(scenario==='manual fallback'||scenario==='unavailable fill'){
   if(scenario==='manual fallback'){
    await page.evaluate(()=>kind='timeout');await ui.locator('#autoProceed').focus();await ui.locator('#autoProceed').press('ArrowDown');await ui.locator('#autoProceed').press('Enter');await ui.locator('#start').click();await expect.poll(()=>page.evaluate(()=>submissions)).toBe(1);
   }else{
    await page.locator('[name=securitycode]').evaluate(e=>e.readOnly=true);await ui.locator('#queueTab').click();await ui.getByRole('button',{name:'Select card ending 2222',exact:true}).click();await expect(ui.locator('#status')).toContainText('Form unavailable');expect(await page.evaluate(()=>submissions)).toBe(0);await expect(ui.locator('#selectedSummary')).toContainText('2222');
   }
   if(!await ui.locator('#queuePanel').isVisible())await ui.locator('#queueTab').click();await ui.locator('#manualFallback summary').click();await ui.locator('#amount').fill('8.90');await ui.locator('#confirmed').check();await expect(ui.locator('#save')).toBeEnabled();await ui.locator('#save').click();await expect(ui.locator('#progress')).toContainText('1/3 completed');await expect(ui.locator('#history')).toContainText('8.90');
   if(scenario==='manual fallback'){
    await page.evaluate(()=>{kind='positive';respond();});await ui.locator('#start').click();await expect(ui.locator('#status')).toContainText('previous submission');await expect(ui.locator('#progress')).toContainText('1/3 completed');expect(await page.evaluate(()=>submissions)).toBe(1);
   }else{await expect(ui.locator('#rows .queue-row').nth(1)).toContainText('verified');}
   expect(unexpected).toEqual([]);return;
  }
  if(scenario==='persistence failure'){
   await ui.locator('#status').evaluate(e=>{e.ownerDocument.defaultView.Storage.prototype.setItem=function(){throw Error('Synthetic persistence failure');};});
   await ui.locator('#autoProceed').focus();await ui.locator('#autoProceed').press('ArrowDown');await ui.locator('#autoProceed').press('Enter');await ui.locator('#start').click();await expect(ui.locator('#status')).toContainText('Result was not saved');await expect(ui.locator('#progress')).toContainText('0/3 completed');await expect(ui.locator('#wallet')).toBeDisabled();await expect(ui.locator('#history')).toBeEmpty();expect(await page.evaluate(()=>submissions)).toBe(1);expect(unexpected).toEqual([]);const report=await supportReport();expect(report.events).toEqual(expect.arrayContaining([expect.objectContaining({code:'persistence',outcome:'failed',reason:'storage-write'}),expect.objectContaining({code:'batch',outcome:'started'}),expect.objectContaining({code:'response',outcome:'observed'})]));expect(JSON.stringify(report)).not.toContain('Synthetic persistence failure');return;
  }
  // Select row two deliberately: skip must never silently target pending row one.
  await ui.locator('#queueTab').click();await ui.getByRole('button',{name:'Select card ending 2222',exact:true}).click();await expect(ui.locator('#status')).toContainText('Card filled');await ui.locator('#checkCard').click();await expect(ui.locator('#progress')).toContainText('1/3 completed');
  // A single-card observation never fills the next card automatically.
  await expect(ui.locator('#status')).toContainText('Explicitly select');await expect(page.locator('[name=securitycode]')).toHaveValue('0002');await ui.locator('#queueTab').click();await ui.getByRole('button',{name:'Select card ending 3333',exact:true}).click();await expect(ui.locator('#status')).toContainText('Card filled');await page.evaluate(()=>kind='rejected');await ui.locator('#checkCard').click();await expect(ui.locator('#status')).toContainText('do not match');
  expect(await page.evaluate(()=>submissions)).toBe(2);await expect(ui.locator('#selectedSummary')).toContainText('3333');await expect(ui.locator('#history')).toContainText('12.34');await ui.locator('#queueTab').click();await ui.locator('#skip').click();await expect(ui.locator('#rows')).toContainText('skipped');
  // Ordinary form input clears its inline rejection. The next explicit attempt
  // may reject with identical text; that is a new submitted response.
  await ui.locator('#autoProceed').focus();await ui.locator('#autoProceed').press('ArrowDown');await ui.locator('#autoProceed').press('Enter');await ui.locator('#start').click();await expect(ui.locator('#status')).toContainText('do not match');expect(await page.evaluate(()=>submissions)).toBe(3);await expect(ui.locator('#selectedSummary')).toContainText('1111');
  await page.evaluate(()=>kind='zero');await ui.locator('#start').click();await expect(ui.locator('#progress')).toContainText('2/3 completed');expect(await page.evaluate(()=>submissions)).toBe(4);
  if(!await ui.locator('#resultsPanel').isVisible())await ui.locator('#resultsTab').click();await ui.locator('#wallet').click();expect((await ui.locator('#output').inputValue()).split('\n')).toHaveLength(4);await expect(ui.locator('#progress')).toContainText('1 skipped');expect(unexpected).toEqual([]);const report=await supportReport();expect(report.failures).toEqual(expect.arrayContaining([expect.objectContaining({code:'response',outcome:'rejected',reason:'merchant-rejection'})]));expect(report.events.some(e=>e.code==='persistence'&&e.outcome==='ok')).toBe(true);
 }finally{await context.close();}
});

test('shared generated assist: conservative responses and cancellation fence',async({page})=>{
 await page.route('**/*',r=>r.abort());await page.setContent(fixture);
 await page.addScriptTag({content:"window.chrome={runtime:{id:'fixture',onMessage:{addListener:f=>window.assist=f}}};window.send=m=>new Promise(resolve=>assist(m,{id:'fixture'},resolve));"});
 await page.addScriptTag({content:'(function(location){'+await readFile('companion/gc-wallet-companion/merchant-assist.js','utf8')+'})({href:'+JSON.stringify(checker)+'})'});
 let id=0;const token=()=>`${String(++id).padStart(8,'0')}-1111-4111-8111-111111111111`;let current;
 const send=m=>page.evaluate(m=>send(m),m);const fill=async()=>{current=token();return send({type:'assist-fill',number:'0000000000001111',pin:'0001',token:current});};const read=()=>send({type:'assist-read',token:current});const submit=()=>send({type:'assist-submit',token:current});
 for(const kind of ['positive','zero','rejected']){await page.evaluate(k=>kind=k,kind);expect((await fill()).ok).toBe(true);expect((await submit()).ok).toBe(true);const r=await read();expect(r.state).toBe(kind==='rejected'?'rejected':'observed');if(kind!=='rejected'){expect(r.balance).toBe(kind==='zero'?'0.00':'12.34');expect((await send({type:'assist-finish',token:current})).ok).toBe(true);}else await send({type:'assist-reset',token:current});}
 // Hidden and unrelated external alerts cannot classify a rejection.
 await page.evaluate(text=>{document.body.insertAdjacentHTML('beforeend','<p role="alert">'+text+'</p>');document.querySelector('form').insertAdjacentHTML('beforeend','<p role="alert" hidden>'+text+'</p>');kind='timeout';},rejection);
 expect((await fill()).ok).toBe(true);expect((await submit()).ok).toBe(true);expect((await read()).state).toBe('waiting');
 // Changed credentials never accept a terminal response; cancelled work cannot refill.
 await page.evaluate(()=>{document.querySelector('[name=securitycode]').value='9999';kind='rejected';respond();});expect((await read()).state).toBe('mismatch');expect((await fill()).ok).toBe(false);
});

for(const scenario of ['preexisting','hidden-preexisting','hidden-result','opacity-error','unowned','duplicate-submit','ambiguous','conflict','challenge','denial','cancelled','timeout','changed-then-restored'])test(`submitted attempt correlation: ${scenario}`,async({page})=>{
 await page.route('**/*',r=>r.abort());await page.setContent(fixture);await page.evaluate(()=>kind='timeout');
 await page.addScriptTag({content:"window.chrome={runtime:{id:'fixture',onMessage:{addListener:f=>window.assist=f}}};window.send=m=>new Promise(resolve=>assist(m,{id:'fixture'},resolve));"});
 await page.addScriptTag({content:'(function(location){'+await readFile('companion/gc-wallet-companion/merchant-assist.js','utf8')+'})({href:'+JSON.stringify(checker)+'})'});
 const token=crypto.randomUUID(),send=type=>page.evaluate(m=>send(m),{type,token});
 if(scenario==='unowned'){await page.getByRole('button',{name:'Check Balance',exact:true}).click();expect((await page.evaluate(m=>send(m),{type:'assist-fill',number:'0000000000001111',pin:'0001',token})).ok).toBe(false);return;}
 if(scenario==='hidden-preexisting')await page.evaluate(text=>{const e=document.createElement('p');e.role='alert';e.hidden=true;e.textContent=text;document.querySelector('form').append(e);},rejection);
 if(scenario==='hidden-result')await page.evaluate(()=>{document.body.insertAdjacentHTML('beforeend','<div role="dialog" hidden><h2>Gift card balance</h2><p class="cardnumber">Ending in 1111</p><p class="balance">Balance: $99.00</p></div>');});
 expect((await page.evaluate(m=>send(m),{type:'assist-fill',number:'0000000000001111',pin:'0001',token})).ok).toBe(true);
 if(scenario==='preexisting'){
  await page.evaluate(()=>{kind='rejected';respond();});expect((await send('assist-submit')).ok).toBe(false);expect((await send('assist-read')).state).toBe('ambiguous');expect(await page.evaluate(()=>submissions)).toBe(0);return;
 }
 if(scenario==='timeout')await page.clock.install();
 expect((await send('assist-submit')).ok).toBe(true);
 if(scenario==='duplicate-submit'){
  await page.evaluate(()=>document.querySelector('form').requestSubmit());expect((await send('assist-read')).state).toBe('unavailable');expect((await page.evaluate(m=>send(m),{type:'assist-fill',number:'0000000000002222',pin:'0002',token:crypto.randomUUID()})).ok).toBe(false);return;
 }
 if(scenario==='hidden-preexisting'||scenario==='hidden-result'){
  await page.locator(scenario==='hidden-result'?'[role=dialog]':'form [role=alert]').evaluate(e=>e.hidden=false);expect((await send('assist-read')).state).toBe('ambiguous');return;
 }
 if(scenario==='opacity-error'){
  await page.evaluate(text=>{document.querySelector('form').insertAdjacentHTML('beforeend','<div style="opacity:0"><p role="alert">'+text+'</p></div>');},rejection);expect((await send('assist-read')).state).toBe('waiting');await send('assist-reset');expect((await send('assist-read')).state).toBe('unavailable');return;
 }
 if(scenario==='cancelled')await send('assist-reset');
 else if(scenario==='timeout')await page.clock.fastForward(31000);
 else if(scenario==='changed-then-restored'){await page.locator('[name=securitycode]').fill('9999');await page.locator('[name=securitycode]').fill('0001');}
 await page.evaluate(({scenario,rejection})=>{
  if(scenario==='challenge'){kind='blocked';respond();return;}
  const e=document.createElement('div');e.role='alert';e.textContent=scenario==='denial'?'Access denied':scenario==='ambiguous'?'Something went wrong':rejection;document.querySelector('form').append(e);
  if(scenario==='conflict'){kind='positive';respond();}
 },{scenario,rejection});
 const expected={ambiguous:'ambiguous',conflict:'ambiguous',challenge:'blocked',denial:'blocked',cancelled:'unavailable',timeout:'timeout','changed-then-restored':'unavailable'}[scenario];
 expect((await send('assist-read')).state).toBe(expected);
 // Even a new token must not capture a delayed response from this attempt.
 expect((await page.evaluate(m=>send(m),{type:'assist-fill',number:'0000000000002222',pin:'0002',token:crypto.randomUUID()})).ok).toBe(false);
 expect(await page.evaluate(()=>submissions)).toBe(1);
});
