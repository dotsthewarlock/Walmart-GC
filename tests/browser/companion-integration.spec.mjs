import {test,expect,chromium} from '@playwright/test';
import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {syntheticRemote,cardA} from '../syncFixtures.mjs';
import {setup,start,snapshot,active} from './walletFixture.mjs';
test.use({actionTimeout:10000});

test('C4 disabled Send reproduction: unavailable extension retains explicit recovery and saved refs',async({browser})=>{
 const context=await browser.newContext(),remote=await syntheticRemote([cardA]);
 const qa=await setup(context,remote,[]);
 const page=await context.newPage();
 try{
  await start(page);qa.mock.offline=true;await page.locator('#nav-review').click();
  await page.getByRole('button',{name:/^Select cards \(/}).click();
  await page.getByRole('button',{name:'Companion / Batch',exact:true}).click();
  await page.getByRole('button',{name:'Prepare selected cards'}).click();
  const send=page.getByRole('button',{name:'Send to Companion',exact:true});
  await expect(send).toBeEnabled();const refs=active(await snapshot(page)).batchSelection;await send.click();
  await expect(page.getByText(/Companion extension unavailable/)).toBeVisible();
  await expect(send).toBeDisabled();
  // Failed initiation currently leaves an apparently active transfer; explain
  // the uncertainty and preserve deliberate End/TSV recovery, never auto-retry.
  await expect(page.getByText(/Send was not confirmed/)).toBeVisible();
  await page.getByRole('button',{name:'End transfer',exact:true}).click();
  await expect(send).toBeEnabled();
  expect(active(await snapshot(page)).batchSelection).toEqual(refs);
  await page.getByRole('button',{name:'Copy selected cards',exact:true}).click();
  await expect(page.getByText(/Copied 1 requests/)).toBeVisible();
  expect(qa.errors).toEqual([]);
 }finally{await context.close();}
});

const walletURL='https://walmart-gc.dotsthewarlock.com/';
const checker='https://www.walmart.ca/en/account/giftcards/balance';
const fixture=`<!doctype html><h1>Inert checker</h1><form id="check-gift-card-balance-form"><input name="gc-number"><input name="securitycode"><button type="submit">Check Balance</button></form><script>window.submissions=0;document.querySelector('form').onsubmit=e=>{e.preventDefault();submissions++;const d=document.createElement('div');d.setAttribute('role','dialog');d.innerHTML='<h2>Gift card balance</h2><p class="cardnumber">Ending in '+document.querySelector('[name="gc-number"]').value.slice(-4)+'</p><p class="balance">Balance: $0.00</p><button>Check another card balance</button>';d.querySelector('button').onclick=()=>d.remove();document.body.append(d);};</script>`;

async function extensionFixture(info){
 const ext=info.outputPath('extension');await mkdir(ext,{recursive:true});await cp(path.resolve('companion/gc-wallet-companion'),ext,{recursive:true});
 const launcher=path.join(ext,'checker-launcher.js');await writeFile(launcher,(await readFile(launcher,'utf8')).replace("attachShadow({mode:'closed'})","attachShadow({mode:'open'})"));
 const context=await chromium.launchPersistentContext(info.outputPath('profile'),{channel:'chromium',headless:true,args:[`--disable-extensions-except=${ext}`,`--load-extension=${ext}`,'--proxy-server=http://127.0.0.1:9'],viewport:{width:1200,height:1000}});
 const blocked=[],errors=[];
 context.on('page',page=>{page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());});
 await context.addInitScript(({cardA})=>{
  if(location.origin==='https://walmart-gc.dotsthewarlock.com'&&!localStorage.getItem('qa-seeded')){
   localStorage.setItem('walmartGc.cards',JSON.stringify([cardA]));localStorage.setItem('qa-seeded','yes');
  }
 },{cardA});
 await context.route('**/*',async route=>{
  const url=new URL(route.request().url());
  if(url.href===checker)return route.fulfill({contentType:'text/html',body:fixture});
  if(url.origin===new URL(walletURL).origin){
   if(url.pathname.startsWith('/api/')||url.pathname.startsWith('/auth/'))return route.fulfill({status:401,json:{authenticated:false}});
   return route.fulfill({response:await route.fetch({url:'http://127.0.0.1:5178'+url.pathname+url.search})});
  }
  if(url.protocol==='chrome-extension:')return route.continue();
  // The existing Wallet shell declares a remote font. Keep this fixture wholly
  // inert without making typography or unrelated shell changes part of C4.
  if(url.origin==='https://fonts.googleapis.com'&&url.pathname==='/css2')return route.fulfill({contentType:'text/css',body:''});
  blocked.push(url.href);return route.abort();
 });
 const wallet=await context.newPage();await wallet.goto(walletURL);
 await expect(wallet.getByRole('button',{name:'Open settings'})).toBeVisible();
 const merchant=await context.newPage();await merchant.goto(checker);
 const ui=merchant.frameLocator('iframe[title="Private GC Wallet manual review"]');await expect(ui.locator('main')).toBeVisible();
 return {context,wallet,merchant,ui,blocked,errors};
}

const requestPacket=rows=>'WMGC-REQUEST\t1\nref\tcardNumber\tpin\n'+rows.map(row=>row.join('\t')).join('\n');
const sendTransport=(wallet,message)=>wallet.evaluate(message=>new Promise(resolve=>chrome.runtime.sendMessage('gmmgofgdleacbpalihfehpllgbbgjooo',message,reply=>resolve(chrome.runtime.lastError?{ok:false}:reply))),message);

test('C4 failed receive is atomic and releases its reservation, preserving an unrelated linked queue',async({},info)=>{
 const {context,wallet,merchant,ui,blocked,errors}=await extensionFixture(info);
 try{
  const oldRef=crypto.randomUUID(),newRef=crypto.randomUUID(),conflictRef=crypto.randomUUID(),sessionId=crypto.randomUUID();
  await ui.locator('#queueTab').click();await ui.locator('#input').fill(requestPacket([[oldRef,'0000000000002222','0002']]));await ui.locator('#import').click();
  await wallet.bringToFront();
  expect((await sendTransport(wallet,{type:'wallet-transfer-request',version:1,sessionId,packet:requestPacket([[newRef,'0000000000001111','0001'],[conflictRef,'0000000000002222','9999']])})).ok).toBe(true);
  await merchant.bringToFront();await ui.locator('#queueTab').click();await ui.locator('#receiveWallet').click();
  await expect(ui.locator('#status')).toContainText('Clear queue before importing a new request');
  await expect(ui.locator('#rows .queue-row')).toHaveCount(1);await expect(ui.locator('#returnWallet')).toBeDisabled();
  expect(await merchant.evaluate(()=>submissions)).toBe(0);
  await wallet.bringToFront();const next=crypto.randomUUID();
  expect((await sendTransport(wallet,{type:'wallet-transfer-request',version:1,sessionId:next,packet:requestPacket([[newRef,'0000000000001111','0001']])})).ok).toBe(true);
  await merchant.bringToFront();await ui.locator('#receiveWallet').click();await expect(ui.locator('#status')).toContainText('Wallet cards received');
  await ui.locator('#queueTab').click();await expect(ui.locator('#rows .queue-row')).toHaveCount(2);
  await ui.locator('#endWallet').click();await expect(ui.locator('#status')).toContainText('Queue and saved observations retained');
  await expect(ui.locator('#rows .queue-row')).toHaveCount(2);
  await wallet.bringToFront();expect((await sendTransport(wallet,{type:'wallet-transfer-results',version:1,sessionId:next})).ok).toBe(false);
  const replacement=crypto.randomUUID();
  expect((await sendTransport(wallet,{type:'wallet-transfer-request',version:1,sessionId:replacement,packet:requestPacket([[newRef,'0000000000001111','0001']])})).ok).toBe(true);
  await merchant.bringToFront();await ui.locator('#receiveWallet').click();await expect(ui.locator('#status')).toContainText('Wallet cards received');await ui.locator('#queueTab').click();
  await expect(ui.locator('#rows .queue-row')).toHaveCount(2);
  await ui.locator('#clear').click();await ui.locator('#confirmDialog [value=confirm]').click();await expect(ui.locator('#rows .queue-row')).toHaveCount(0);
  await wallet.bringToFront();expect((await sendTransport(wallet,{type:'wallet-transfer-results',version:1,sessionId:replacement})).ok).toBe(false);
  expect(blocked).toEqual([]);expect(errors).toEqual([]);
 }finally{await context.close();}
});

test('C4 reset fences delayed receive and its cancellation cannot clear a newer reservation',async({},info)=>{
 const {context,wallet,merchant,ui,blocked,errors}=await extensionFixture(info);
 try{
  const sessionId=crypto.randomUUID(),next=crypto.randomUUID(),packet=requestPacket([[crypto.randomUUID(),'0000000000001111','0001']]);
  expect((await sendTransport(wallet,{type:'wallet-transfer-request',version:1,sessionId,packet})).ok).toBe(true);
  const frame=merchant.frames().find(frame=>frame.url().endsWith('/overlay.html'));
  await frame.evaluate(()=>{
   const send=chrome.runtime.sendMessage.bind(chrome.runtime);
   chrome.runtime.sendMessage=async message=>{
    const response=await send(message);
    if(message.type==='wallet-transfer-take'&&!window.qaDelayed){window.qaDelayed=true;return new Promise(resolve=>window.qaReleaseTake=()=>resolve(response));}
    return response;
   };
  });
  await merchant.bringToFront();await ui.locator('#queueTab').click();await ui.locator('#receiveWallet').click();
  await expect.poll(()=>frame.evaluate(()=>typeof window.qaReleaseTake)).toBe('function');
  await ui.locator('#resetSession').click();await ui.locator('#confirmDialog [value=confirm]').click();
  await wallet.bringToFront();expect((await sendTransport(wallet,{type:'wallet-transfer-cancel',version:1,sessionId})).ok).toBe(true);
  expect((await sendTransport(wallet,{type:'wallet-transfer-request',version:1,sessionId:next,packet})).ok).toBe(true);
  await frame.evaluate(()=>window.qaReleaseTake());
  await merchant.bringToFront();await expect(ui.locator('#status')).toContainText('Session reset');await expect(ui.locator('#rows .queue-row')).toHaveCount(0);
  await ui.locator('#receiveWallet').click();await expect(ui.locator('#status')).toContainText('Wallet cards received');
  const shell=merchant.locator('#gc-wallet-companion-launcher');await shell.getByRole('button',{name:'Hide review until reopened from toolbar',exact:true}).click();
  await expect(shell).toBeHidden();
  const worker=context.serviceWorkers()[0];await worker.evaluate(async()=>{const [tab]=await chrome.tabs.query({url:'https://www.walmart.ca/en/account/giftcards/balance'});await chrome.tabs.sendMessage(tab.id,{type:'show-overlay'},{frameId:0});});
  await expect(ui.locator('main')).toBeVisible();expect(merchant.frames().includes(frame)).toBe(true);
  await wallet.bringToFront();expect((await sendTransport(wallet,{type:'wallet-transfer-results',version:1,sessionId:next})).ok).toBe(true);
  expect(await merchant.evaluate(()=>submissions)).toBe(0);expect(blocked).toEqual([]);expect(errors).toEqual([]);
 }finally{await context.close();}
});

test('C4 actual Wallet and packaged extension: mixed queue/history, exact partial return, preview and atomic Apply',async({},info)=>{
 const {context,wallet,merchant,ui,blocked,errors}=await extensionFixture(info);
 try{
  await wallet.bringToFront();await wallet.locator('#nav-review').click();
  await wallet.getByRole('button',{name:/^Select cards \(/}).click();
  await wallet.getByRole('button',{name:'Companion / Batch',exact:true}).click();
  await wallet.getByRole('button',{name:'Prepare selected cards'}).click();
  await expect(wallet.getByRole('button',{name:'Send to Companion',exact:true})).toBeEnabled();
  const request=active(await snapshot(wallet)).ledger.requests.find(r=>r.state==='pending');
  await wallet.getByRole('button',{name:'Send to Companion',exact:true}).click();await expect(wallet.getByText(/Request sent/)).toBeVisible();
  await merchant.bringToFront();await ui.locator('#queueTab').click();
  // Observe the same request through explicit TSV before receiving it, then
  // retain an unrelated queued row. Receive must admit history without owning
  // that unrelated row or executing any merchant check.
  await ui.locator('#input').fill(`WMGC-REQUEST\t1\nref\tcardNumber\tpin\n${request.ref}\t${request.cardNumber}\t${cardA.pin}`);
  await ui.locator('#import').click();await ui.locator('#start').click();await expect(ui.locator('#status')).toContainText('Card filled');
  await ui.locator('#checkCard').click();await expect(ui.locator('#progress')).toContainText('1/1 completed');
  const unrelated=crypto.randomUUID();
  await ui.locator('#queueTab').click();await ui.locator('#input').fill(`WMGC-REQUEST\t1\nref\tcardNumber\tpin\n${unrelated}\t0000000000009999\t0009`);await ui.locator('#import').click();
  await ui.locator('#queueTab').click();await ui.locator('#receiveWallet').click();
  await expect(ui.locator('#status')).toContainText('Wallet cards received');
  expect(await merchant.evaluate(()=>submissions)).toBe(1);
  await ui.locator('#queueTab').click();await expect(ui.locator('#rows .queue-row')).toHaveCount(2);
  await ui.locator('#drawerClose').click();
  await merchant.getByRole('button',{name:'Check another card balance'}).click();
  await ui.locator('#start').click();await expect(ui.locator('#status')).toContainText('Card filled');
  await ui.locator('#checkCard').click();await expect(ui.locator('#progress')).toContainText('2/2 completed');
  // The unrelated observation must remain in history but never enter this return.
  await expect(ui.locator('#history .queue-row')).toHaveCount(2);
  await ui.locator('#returnWallet').click();await expect(ui.locator('#status')).toContainText('Results returned');
  await wallet.bringToFront();const before=await snapshot(wallet);
  await wallet.getByRole('button',{name:'Receive Companion results'}).click();
  await expect(wallet.getByText('1 accepted · 1 changed · 0 unchanged',{exact:true})).toBeVisible();expect(await snapshot(wallet)).toEqual(before);
  await wallet.getByRole('button',{name:'Apply accepted results'}).click();
  await expect.poll(async()=>active(await snapshot(wallet)).cards[0].currentBalance).toBe(0);
  await wallet.getByRole('button',{name:'Receive Companion results'}).click();await expect(wallet.getByRole('button',{name:'Apply accepted results'})).toBeDisabled();
  // Confirmed reset releases the transfer without clearing saved observations.
  await merchant.bringToFront();
  await ui.locator('#queueTab').click();await ui.locator('#resetSession').click();await ui.locator('#confirmDialog [value=confirm]').click();
  await expect(ui.locator('#rows .queue-row')).toHaveCount(0);
  await wallet.bringToFront();await wallet.getByRole('button',{name:'Receive Companion results'}).click();await expect(wallet.getByText(/unavailable or expired/)).toBeVisible();
  await wallet.getByRole('button',{name:'End transfer',exact:true}).click();
  expect(blocked).toEqual([]);expect(errors).toEqual([]);
 }finally{await context.close();}
});
