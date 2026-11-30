import {test,expect,chromium} from '@playwright/test';
import {readFile,cp,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
test.use({actionTimeout:10000});
const checker='https://www.walmart.ca/en/account/giftcards/balance';
const extBase='chrome-extension://gmmgofgdleacbpalihfehpllgbbgjooo/';
const fixture=`<!doctype html><h1>Inert checker</h1><button id="merchant">Merchant control</button><form id="check-gift-card-balance-form"><input name="gc-number"><input name="securitycode"><button type="submit">Check Balance</button></form><script>window.submissions=0;document.querySelector('form').onsubmit=e=>{e.preventDefault();submissions++};</script>`;
const packet='0000000000001111/0001\n0000000000002222/0002';
async function setup(info,distribution){
 let context;
 if(distribution==='extension'){
  const ext=info.outputPath('extension');await mkdir(ext,{recursive:true});await cp(path.resolve('companion/gc-wallet-companion'),ext,{recursive:true});
  const launcher=path.join(ext,'checker-launcher.js');await writeFile(launcher,(await readFile(launcher,'utf8')).replace("attachShadow({mode:'closed'})","attachShadow({mode:'open'})"));
  context=await chromium.launchPersistentContext(info.outputPath('profile'),{channel:'chromium',headless:true,args:[`--disable-extensions-except=${ext}`,`--load-extension=${ext}`,'--proxy-server=http://127.0.0.1:9'],viewport:{width:1100,height:800}});
 }else context=await chromium.launchPersistentContext(info.outputPath('profile'),{headless:true,viewport:{width:1100,height:800}});
 const unexpected=[];await context.route('**/*',r=>{if(r.request().url()===checker)return r.fulfill({contentType:'text/html',body:fixture});if(r.request().url().startsWith(extBase))return r.continue();unexpected.push(r.request().url());return r.abort();});
 const page=await context.newPage();await page.goto(checker);
 if(distribution==='bookmarklet'){await page.evaluate(()=>{const original=Element.prototype.attachShadow;Element.prototype.attachShadow=function(o){return original.call(this,{...o,mode:'open'})};});await page.addScriptTag({content:await readFile('companion/release-assets/companion/bookmarklet.js','utf8')});}
 const ui=distribution==='extension'?page.frameLocator('iframe[title="Private GC Wallet manual review"]'):page.locator('#wmgc-helper-v01');
 return {context,page,ui,unexpected};
}
for(const distribution of ['extension','bookmarklet'])test(`${distribution}: cancellation, pause, end batch, reset and security disposal`,async({},info)=>{
 const {context,page,ui,unexpected}=await setup(info,distribution);
 try{
  await expect(ui.locator('main')).toBeVisible();expect(await page.evaluate(()=>submissions)).toBe(0);await expect(page.locator('[name=gc-number]')).toHaveValue('');
  await ui.locator('#queueTab').click();await ui.locator('#input').fill(packet);await ui.locator('#import').click();await ui.locator('#start').click();await expect(ui.locator('#status')).toContainText('Card filled');
  await ui.locator('#pause').click();await expect(ui.locator('#selectedSummary')).toContainText('1111');await expect(ui.locator('#checkCard')).toBeDisabled();await ui.locator('#queueTab').click();await ui.locator('#fillCard').click();await expect(ui.locator('#status')).toContainText('Card filled');await ui.locator('#queueTab').click();
  await ui.locator('#abort').click();await expect(ui.locator('#progress')).toContainText('0/2 completed');await expect(ui.locator('#start')).toBeEnabled();await ui.locator('#start').click();await expect(ui.locator('#status')).toContainText('Card filled');
  await ui.locator('#checkCard').click();expect(await page.evaluate(()=>submissions)).toBe(1);await ui.locator('#abort').click();
  await page.evaluate(()=>document.body.insertAdjacentHTML('beforeend','<div role="dialog"><h2>Gift card balance</h2><p class="cardnumber">Ending in 1111</p><p class="balance">Balance: $99.00</p></div>'));
  await ui.locator('#start').click();await expect(ui.locator('#status')).toContainText('previous submission');await expect(ui.locator('#history')).toBeEmpty();await ui.locator('#abort').click();
  await ui.locator('#autoProceed').focus();await ui.locator('#autoProceed').press('ArrowDown');await ui.locator('#autoProceed').press('Enter');await ui.locator('#start').click();await expect(ui.locator('#status')).toContainText('previous submission');await ui.locator('#pause').click();await expect(ui.locator('#selectedSummary')).toContainText('1111');await ui.locator('#start').click();await expect(ui.locator('#status')).toContainText('previous submission');await ui.locator('#endBatch').click();await expect(ui.locator('#autoProceed')).toHaveValue('0');await expect(ui.locator('#progress')).toContainText('0/2 completed');
  await ui.locator('#queueTab').click();await ui.locator('#clear').click();await ui.locator('#confirmDialog [value=cancel]').click();await expect(ui.locator('#rows .queue-row')).toHaveCount(2);
  await ui.locator('#resetSession').click();await ui.locator('#confirmDialog [value=cancel]').click();await expect(ui.locator('#rows .queue-row')).toHaveCount(2);
  await ui.locator('#resetSession').click();await ui.locator('#confirmDialog [value=confirm]').click();await expect(ui.locator('#progress')).toContainText('No cards');await expect(ui.locator('#input')).toHaveValue('');
  await ui.locator('#input').fill(packet);await ui.locator('#import').click();await ui.locator('#start').click();await expect(ui.locator('#status')).toContainText('previous submission');
  await ui.locator('#queueTab').click();await ui.locator('#denied').click();await ui.locator('#confirmDialog [value=cancel]').click();await expect(ui.locator('#rows .queue-row')).toHaveCount(2);await expect(ui.locator('#checkCard')).toBeDisabled();await ui.locator('#denied').click();await ui.locator('#confirmDialog [value=confirm]').click();await expect(ui.locator('#status')).toContainText('Security stop');await expect(ui.locator('#rows .queue-row')).toHaveCount(0);
  await ui.locator('#resetSession').click();await ui.locator('#confirmDialog [value=confirm]').click();await expect(ui.locator('#import')).toBeEnabled();expect(await page.evaluate(()=>submissions)).toBe(1);expect(unexpected).toEqual([]);
 }finally{await context.close();}
});

test('extension passive presentation remembers mode and position, closes and toolbar reopens same frame',async({},info)=>{
 const {context,page,ui,unexpected}=await setup(info,'extension');
 try{
  const shell=page.locator('#gc-wallet-companion-launcher');await expect(ui.locator('main')).toBeVisible();
  expect(await page.evaluate(()=>document.activeElement.tagName)).toBe('BODY');
  await ui.locator('#queueTab').click();await ui.locator('#input').fill(packet);await ui.locator('#import').click();
  const frame=page.frames().find(f=>f.url()===extBase+'overlay.html');
  await shell.getByRole('button',{name:'Position options',exact:true}).click();await shell.getByRole('button',{name:'Move to next corner',exact:true}).click();
  await shell.getByRole('button',{name:'Minimize review',exact:true}).click();await expect(shell.locator('.micro')).toBeVisible();
  await page.reload();await expect(shell.locator('.micro')).toBeVisible();expect(page.frames().some(f=>f.url()===extBase+'overlay.html')).toBe(false);
  await shell.locator('.micro').click();await expect(ui.locator('main')).toBeVisible();
  await ui.locator('#queueTab').click();await ui.locator('#input').fill(packet);await ui.locator('#import').click();
  const same=page.frames().find(f=>f.url()===extBase+'overlay.html');expect(same).not.toBe(frame);
  await shell.getByRole('button',{name:'Hide review until reopened from toolbar',exact:true}).click();await expect(shell).toBeHidden();
  const worker=context.serviceWorkers()[0];await worker.evaluate(async()=>{const [t]=await chrome.tabs.query({url:'https://www.walmart.ca/en/account/giftcards/balance'});await chrome.tabs.sendMessage(t.id,{type:'show-overlay'},{frameId:0});});
  await expect(shell).toBeVisible();expect(page.frames().find(f=>f.url()===extBase+'overlay.html')).toBe(same);await expect(ui.locator('#progress')).toContainText('0/2 completed');
  await shell.getByRole('button',{name:'Hide review until reopened from toolbar',exact:true}).click();await page.reload();await expect(shell).toBeHidden();
  // Explicit toolbar reopen is the only way out of persisted closed mode.
  await worker.evaluate(async()=>{const [t]=await chrome.tabs.query({url:'https://www.walmart.ca/en/account/giftcards/balance'});await chrome.tabs.sendMessage(t.id,{type:'show-overlay'},{frameId:0});});await expect(ui.locator('main')).toBeVisible();
  for(const colorScheme of ['light','dark']){await page.emulateMedia({colorScheme});for(const width of [320,412,1100]){await page.setViewportSize({width,height:650});const box=await shell.boundingBox();expect(box.x).toBeGreaterThanOrEqual(0);expect(box.x+box.width).toBeLessThanOrEqual(width);}}
  await page.screenshot({path:info.outputPath('overlay-dark-mobile.png')});expect(await page.evaluate(()=>submissions)).toBe(0);expect(unexpected).toEqual([]);
 }finally{await context.close();}
});

test('bookmarklet closes and owned launcher reopens expanded without losing queue; foreign helper is never evicted',async({},info)=>{
 const {context,page,ui}=await setup(info,'bookmarklet');
 try{
  const launcher=(await readFile('companion/launcher.txt','utf8')).slice('javascript:'.length);
  await ui.locator('#queueTab').click();await ui.locator('#input').fill(packet);await ui.locator('#import').click();await ui.locator('#minimize').click();await ui.locator('#close').click();await expect(ui).toBeHidden();
  await page.addScriptTag({content:launcher});await expect(ui).toBeVisible();await expect(ui.locator('#dockBody')).toBeVisible();await expect(ui.locator('#progress')).toContainText('0/2 completed');expect(await page.evaluate(()=>submissions)).toBe(0);
  await page.reload();await page.evaluate(()=>{const h=document.createElement('div');h.id='wmgc-helper-v01';h.textContent='Legacy queue retained';document.body.append(h);});const dialogs=[];page.on('dialog',async d=>{dialogs.push(d.message());await d.dismiss();});await page.addScriptTag({content:launcher});await expect(page.locator('#wmgc-helper-v01')).toHaveText('Legacy queue retained');expect(dialogs).toHaveLength(1);
 }finally{await context.close();}
});
for(const outcome of ['success','timeout','cancel','error'])test(`Dev launcher: ${outcome}, readiness and late initialization`,async({page})=>{
 const bundle=await readFile('companion/release-assets/companion/bookmarklet.js','utf8');let release,requested=0;
 await page.route('**/*',async r=>{if(r.request().url()===checker)return r.fulfill({contentType:'text/html',body:fixture});if(r.request().url().startsWith('https://walmart-gc.dotsthewarlock.com/companion/dev/bookmarklet.js?')){requested++;if(requested===1&&['timeout','cancel'].includes(outcome))await new Promise(resolve=>release=resolve);if(outcome==='error'&&requested===1)return r.abort();return r.fulfill({contentType:'application/javascript',body:bundle});}return r.abort();});
 await page.goto(checker);await page.evaluate(()=>{const a=Element.prototype.attachShadow;Element.prototype.attachShadow=function(o){return a.call(this,{...o,mode:'open'})};});
 const launcher=(await readFile('companion/launcher.txt','utf8')).slice('javascript:'.length);await page.addScriptTag({content:launcher});const shell=page.locator('#gc-wallet-channel-launcher');await expect(shell.getByRole('button',{name:'Stable unavailable'})).toBeDisabled();
 if(outcome==='timeout')await page.clock.install();
 await shell.getByRole('button',{name:'Launch Dev',exact:true}).click();await expect.poll(()=>requested).toBe(1);
 const oldToken=['timeout','cancel'].includes(outcome)?await shell.getAttribute('data-gc-launch-token'):null;
 if(outcome==='timeout')await page.clock.fastForward(10001);
 if(outcome==='cancel')await shell.getByRole('button',{name:'Cancel',exact:true}).click();
 if(['timeout','cancel'].includes(outcome)){
  // A removed external script may still evaluate. Exercise its bootstrap fence
  // directly as well as allowing the original delayed response to arrive.
  await page.evaluate(({bundle,oldToken})=>{const s=document.createElement('script');s.dataset.gcLaunchToken=oldToken;s.textContent=bundle;document.head.append(s);s.remove();},{bundle,oldToken});expect(await page.locator('#wmgc-helper-v01').count()).toBe(0);release();
 }
 if(outcome==='error')await expect(shell).toContainText('Could not load Dev');
 if(outcome==='timeout')await expect(shell).toContainText('timed out');
 if(outcome!=='success'){
  if(outcome==='cancel')await page.addScriptTag({content:launcher});
  await shell.getByRole('button',{name:'Launch Dev',exact:true}).click();
 }
 await expect(page.locator('#wmgc-helper-v01')).toBeVisible();await expect(shell).toHaveCount(0);expect(await page.evaluate(()=>submissions)).toBe(0);await expect(page.locator('[name=gc-number]')).toHaveValue('');
});
