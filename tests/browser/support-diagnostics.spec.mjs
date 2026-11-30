import {test,expect,chromium} from '@playwright/test';
import {readFile,cp,mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {syntheticRemote,cardA} from '../syncFixtures.mjs';
import {setup,start,snapshot,settings} from './walletFixture.mjs';
import {validSupportReport} from '../../companion/src/core/support-diagnostics.js';
const canary='PRIVATE_SUPPORT_CANARY_account_sheet_token_cookie_ref';
async function reportFrom(download){return JSON.parse(await readFile(await download.path(),'utf8'));}
const {version:releaseVersion}=JSON.parse(await readFile(new URL('../../companion/version.json',import.meta.url),'utf8'));
function safe(report,privateValues=[]){expect(report.release).toBe(releaseVersion);expect(validSupportReport({...report,release:'source'})).toBe(true);for(const value of [canary,...privateValues])expect(JSON.stringify(report)).not.toContain(value);expect(report.events.length).toBeLessThanOrEqual(256);expect(Buffer.byteLength(JSON.stringify(report,null,2),'utf8')).toBeLessThanOrEqual(65536);}

test('H1 Wallet exports offline without Companion, no mutation or requests; clipboard denial downloads',async({browser})=>{
 const context=await browser.newContext();const qa=await setup(context,await syntheticRemote([cardA]),[cardA]);
 await context.addInitScript(()=>{Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(Error('PRIVATE_SUPPORT_CANARY'))}});document.execCommand=()=>false;});
 const page=await context.newPage();try{
  await start(page);qa.mock.offline=true;
  await page.locator('#nav-review').click();await page.getByRole('button',{name:/^Select cards \(/}).click();
  await page.getByLabel('Verified balance (CAD)').fill('invalid-private-canary');await page.getByRole('button',{name:'Save & next'}).click();
  await settings(page);await page.locator('summary').filter({hasText:'Troubleshooting'}).click();
  await page.evaluate(value=>{localStorage.setItem('private-support-canary',value);Object.defineProperty(navigator,'onLine',{value:false});},canary);
  const before=await snapshot(page),requests=qa.requests.length;
  let promise=page.waitForEvent('download');await page.getByRole('button',{name:'Copy sanitized JSON'}).click();let report=await reportFrom(await promise);
  safe(report,[cardA.cardNumber,cardA.pin,'qa-principal','synthetic-sheet']);expect(report.state.online).toBe(false);expect(report.components.otherRuntimes).toBe('unavailable');expect(report.events.some(e=>e.code==='save')).toBe(true);
  await expect(page.getByText('Clipboard unavailable. Sanitized report downloaded.',{exact:true})).toBeVisible();
  promise=page.waitForEvent('download');await page.getByRole('button',{name:'Download JSON',exact:true}).click();safe(await reportFrom(await promise));
  expect(await snapshot(page)).toEqual(before);expect(qa.requests.length).toBe(requests);expect(qa.errors).toEqual([]);
 }finally{await context.close();}
});

for(const distribution of ['extension','bookmarklet'])test(`H1 ${distribution} independent export records failed native simulation privately`,async({},info)=>{
 const checker='https://www.walmart.ca/en/account/giftcards/balance',extBase='chrome-extension://gmmgofgdleacbpalihfehpllgbbgjooo/';let context;
 if(distribution==='extension'){
  const ext=info.outputPath('extension');await mkdir(ext,{recursive:true});await cp(path.resolve('companion/gc-wallet-companion'),ext,{recursive:true});
  const launcher=path.join(ext,'checker-launcher.js');await writeFile(launcher,(await readFile(launcher,'utf8')).replace("attachShadow({mode:'closed'})","attachShadow({mode:'open'})"));
  context=await chromium.launchPersistentContext(info.outputPath('profile'),{channel:'chromium',headless:true,args:[`--disable-extensions-except=${ext}`,`--load-extension=${ext}`,'--proxy-server=http://127.0.0.1:9']});
 }else context=await chromium.launchPersistentContext(info.outputPath('profile'),{headless:true});
 const unexpected=[];await context.route('**/*',r=>{if(r.request().url()===checker)return r.fulfill({contentType:'text/html',body:'<!doctype html><h1>Inert missing merchant form</h1>'});if(r.request().url().startsWith(extBase))return r.continue();unexpected.push(r.request().url());return r.abort();});
 const page=await context.newPage();try{
  await page.goto(checker);
  if(distribution==='bookmarklet'){await page.evaluate(()=>{const original=Element.prototype.attachShadow;Element.prototype.attachShadow=function(o){return original.call(this,{...o,mode:'open'})};});await page.addScriptTag({content:await readFile('companion/release-assets/companion/bookmarklet.js','utf8')});}
  const ui=distribution==='extension'?page.frameLocator('iframe[title="Private GC Wallet manual review"]'):page.locator('#wmgc-helper-v01');
  await expect(ui.locator('main')).toBeVisible();await ui.locator('#queueTab').click();await ui.locator('#input').fill('0000000000007890/9087');await ui.locator('#import').click();await ui.locator('#start').click();await expect(ui.locator('#status')).toContainText('Form unavailable');
  await ui.locator('#queueTab').click();await ui.locator('summary').filter({hasText:'Support diagnostics'}).click();
  const frame=distribution==='extension'?page.frames().find(f=>f.url().startsWith(extBase+'overlay.html')):page.mainFrame();
  await frame.evaluate(value=>{localStorage.setItem('private-support-canary',value);Object.defineProperty(navigator,'onLine',{value:false});Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(Error(value))}});},canary);
  const storage=await frame.evaluate(()=>JSON.stringify(localStorage));const pending=page.waitForEvent('download');await ui.locator('#copySupport').click();const report=await reportFrom(await pending);
  safe(report,['0000000000007890','9087','7890']);expect(report.runtime).toBe(distribution);expect(report.synthetic).toBe('not-run');expect(report.state.online).toBe(false);expect(report.events).toEqual(expect.arrayContaining([expect.objectContaining({code:'fill',outcome:'unavailable',reason:'missing-form'})]));
  expect(await frame.evaluate(()=>JSON.stringify(localStorage))).toBe(storage);expect(unexpected).toEqual([]);await expect(ui.locator('#rows .queue-row')).toHaveCount(1);
 }finally{await context.close();}
});

test('H1 synthetic summary reflects first setup failure and failure after an earlier pass',async({page})=>{
 await page.route('**/manual-acceptance.js',route=>route.fulfill({contentType:'text/javascript',body:`export async function runManualAcceptance(){if(window.qaSyntheticFailure)throw Error('PRIVATE_SUPPORT_CANARY');return {complete:true,checks:[]};}`}));
 await page.goto('/companion/site/manual.html');
 await page.getByText('Acceptance test',{exact:true}).click();
 await page.getByText('Support diagnostics',{exact:true}).click();
 for(const failure of [true,false,true]){
  await page.evaluate(value=>window.qaSyntheticFailure=value,failure);await page.locator('#self').click();
  await expect(page.locator('#testStatus')).toContainText(failure?'FAIL':'PASS');
  const pending=page.waitForEvent('download');await page.locator('#downloadSupport').click();const report=await reportFrom(await pending);
  safe(report);expect(report.synthetic).toBe(failure?'failed':'passed');
 }
});

test('H1.1 generated merchant attempt preserves exact established reasons without submissions',async({page})=>{
 await page.route('**/*',r=>r.abort());await page.setContent('<!doctype html><h1>Inert private fixture</h1>');
 const checker='https://www.walmart.ca/en/account/giftcards/balance';
 await page.addScriptTag({content:"window.chrome={runtime:{id:'fixture',onMessage:{addListener:f=>window.assist=f}}};window.send=m=>new Promise(resolve=>assist(m,{id:'fixture'},resolve));"});
 await page.addScriptTag({content:'(function(location){'+await readFile('companion/gc-wallet-companion/merchant-assist.js','utf8')+'})({href:'+JSON.stringify(checker)+'})'});
 const token='11111111-1111-4111-8111-111111111111';
 const fill=()=>page.evaluate(m=>send(m),{type:'assist-fill',number:'0000000000007890',pin:'9087',token});
 expect((await fill()).reason).toBe('missing-form');
 await page.evaluate(()=>document.body.insertAdjacentHTML('beforeend','<form id="check-gift-card-balance-form"><input name="gc-number"></form>'));
 expect((await fill()).reason).toBe('missing-field');
 await page.evaluate(()=>document.querySelector('form').insertAdjacentHTML('beforeend','<input name="securitycode" disabled><button type="submit">Check Balance</button>'));
 expect((await fill()).reason).toBe('field-unavailable');
 await page.evaluate(()=>{document.querySelector('[name=securitycode]').disabled=false;document.body.insertAdjacentHTML('beforeend','<div role="dialog">PRIVATE_SUPPORT_CANARY</div>');});
 expect((await fill()).reason).toBe('existing-dialog');
 await page.locator('[role=dialog]').evaluate(e=>e.remove());expect((await fill()).ok).toBe(true);
 await page.evaluate(()=>document.querySelector('[name=securitycode]').value='0000');
 const submit=()=>page.evaluate(m=>send(m),{type:'assist-submit',token});
 expect((await submit()).reason).toBe('credential-mismatch');
 await page.evaluate(()=>{document.querySelector('[name=securitycode]').value='9087';document.querySelector('form').onsubmit=e=>e.preventDefault();});
 expect((await submit()).ok).toBe(true);expect((await submit()).reason).toBe('already-submitted');
 await page.evaluate(m=>send(m),{type:'assist-reset',token});expect((await fill()).reason).toBe('unresolved-submission');
});
