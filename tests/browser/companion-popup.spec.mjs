import {test,expect,chromium} from '@playwright/test';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import path from 'node:path';

const checker='https://www.walmart.ca/en/account/giftcards/balance';
const wallet='https://walmart-gc.dotsthewarlock.com/';
const base='chrome-extension://gmmgofgdleacbpalihfehpllgbbgjooo/';

// Action popups are separate CDP targets, absent from Playwright's pages list.
// Opening popup.html as an ordinary tab does not exercise intrinsic popup sizing
// or the worker's popup-only navigation sender gate.
async function popupDriver(context,worker,active){
 await active.bringToFront();
 const browser=await context.browser().newBrowserCDPSession();
 await worker.evaluate(async()=>{
  const [tab]=await chrome.tabs.query({active:true,windowType:'normal'});
  await chrome.windows.update(tab.windowId,{focused:true});
  await chrome.action.openPopup({windowId:tab.windowId});
 });
 let target;
 await expect.poll(async()=>{
  target=(await browser.send('Target.getTargets')).targetInfos.find(t=>t.url===base+'popup.html');
  return Boolean(target);
 }).toBe(true);
 const {sessionId}=await browser.send('Target.attachToTarget',{targetId:target.targetId});
 let id=0;
 async function send(method,params={}){
  const callId=++id;
  let handler,timer;
  const result=new Promise((resolve,reject)=>{
   handler=event=>{
    const response=JSON.parse(event.message);
    if(event.sessionId===sessionId&&response.id===callId){
     if(response.error)reject(Error(response.error.message));else resolve(response.result);
    }
   };
   browser.on('Target.receivedMessageFromTarget',handler);
   timer=setTimeout(()=>reject(Error(`Popup CDP timeout: ${method}`)),10000);
  });
  try{
   await browser.send('Target.sendMessageToTarget',{sessionId,message:JSON.stringify({id:callId,method,params})});
   return await result;
  }finally{clearTimeout(timer);browser.off('Target.receivedMessageFromTarget',handler);}
 }
 return {
  send,
  async evaluate(fn,arg){
   const r=await send('Runtime.evaluate',{expression:`(${fn})(${JSON.stringify(arg)??''})`,returnByValue:true,awaitPromise:true});
   if(r.exceptionDetails)throw Error(r.exceptionDetails.text);
   return r.result.value;
  },
  async click(selector){
   // Return before a successful launch closes the popup and its execution context.
   await this.evaluate(s=>{setTimeout(()=>document.querySelector(s).click(),0);},selector);
  },
  async close(){await browser.send('Target.closeTarget',{targetId:target.targetId});await browser.detach();},
  detach:()=>browser.detach(),
 };
}

test('packaged action popup sizes intrinsically and preserves explicit launch and fallback behavior',async({},info)=>{
 test.setTimeout(120000);
 const zip=path.resolve('companion/release-assets/companion/extension.zip');
 const meta=JSON.parse(await readFile('companion/release-assets/companion/release.json','utf8'));
 expect(createHash('sha256').update(await readFile(zip)).digest('hex')).toBe(meta.extensionSha256);
 const ext=info.outputPath('extension');await mkdir(ext,{recursive:true});
 execFileSync('unzip',['-q',zip,'-d',ext]);
 const manifest=JSON.parse(await readFile(path.join(ext,'manifest.json'),'utf8'));
 expect(manifest.version).toBe(meta.extensionVersion);
 const context=await chromium.launchPersistentContext(info.outputPath('profile'),{
  channel:'chromium',headless:true,viewport:null,
  // Block browser traffic even before automation attaches to extension-created
  // tabs. Explicitly fulfilled fixtures never need the network.
  args:[`--disable-extensions-except=${ext}`,`--load-extension=${ext}`,'--proxy-server=http://127.0.0.1:9'],
 });
 const unexpected=[];
 try{
  await context.route('**/*',route=>{
   const url=route.request().url();
   if([checker,wallet].includes(url))return route.fulfill({contentType:'text/html',body:'<!doctype html><h1>Inert launch fixture</h1><form><button>Submit</button></form><script>window.submissions=0;document.querySelector("form").onsubmit=e=>{e.preventDefault();window.submissions++}</script>'});
   if(url.startsWith(base))return route.continue();
   unexpected.push(url);return route.abort();
  });
  const worker=context.serviceWorkers()[0]||await context.waitForEvent('serviceworker');
  const active=context.pages()[0];
  // Pre-open inert target tabs: extension-created initial navigations can precede
  // Playwright route attachment. Creation/reuse logic also has pure unit coverage.
  const merchant=await context.newPage();await merchant.goto(checker);
  const walletPage=await context.newPage();await walletPage.goto(wallet);
  let popup=await popupDriver(context,worker,active);
  await expect.poll(()=>popup.evaluate(()=>document.querySelector('#context')?.textContent)).toBe('Ready for manual review');
  // Baseline 1.0.6 opens at 40px despite passing ordinary-page viewport tests.
  expect(await popup.evaluate(()=>innerWidth)).toBe(344);
  expect(await popup.evaluate(()=>document.querySelector('#manual').textContent)).toBe('Open Walmart checker');
  expect(await popup.evaluate(()=>document.querySelector('#checker').hidden)).toBe(true);
  for(const scheme of ['light','dark']){
   await popup.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-color-scheme',value:scheme}]});
   expect(await popup.evaluate(s=>matchMedia(`(prefers-color-scheme: ${s})`).matches,scheme)).toBe(true);
   for(const expanded of [false,true]){
    await popup.evaluate(value=>{document.querySelector('details').open=value;},expanded);
    for(const selector of expanded?['#manual','#walletLink','#fallbackReview','#open','#external','#releaseCheck','summary']:['#manual','#walletLink','summary']){
     expect(await popup.evaluate(s=>{
      const e=document.querySelector(s);e.scrollIntoView({block:'center'});
      const r=e.getBoundingClientRect(),main=document.querySelector('main');
      return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight+1&&
       main.scrollWidth<=main.clientWidth&&document.documentElement.scrollWidth<=innerWidth&&
       e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
     },selector),`${scheme} ${expanded} ${selector}`).toBe(true);
    }
   }
  }
  const image=await popup.send('Page.captureScreenshot');
  await writeFile(info.outputPath('popup-dark-expanded.png'),Buffer.from(image.data,'base64'));
  await popup.click('#manual');await popup.detach();
  await expect.poll(()=>context.pages().some(p=>p.url()===checker)).toBe(true);
  await expect(merchant.locator('#gc-wallet-companion-launcher')).toBeVisible();
  popup=await popupDriver(context,worker,merchant);
  await expect.poll(()=>popup.evaluate(()=>document.querySelector('#manual').textContent)).toBe('Open / resume overlay');
  await popup.click('#manual');await popup.detach();
  await expect.poll(()=>merchant.frames().some(f=>f.url()===base+'overlay.html')).toBe(true);
  const overlay=merchant.frames().find(f=>f.url()===base+'overlay.html');
  await expect(overlay.locator('main')).toBeVisible();
  expect(await merchant.locator('#gc-wallet-companion-launcher').evaluate(e=>e.shadowRoot)).toBeNull();
  // Resume keeps the same isolated frame and its existing in-memory UI state.
  await overlay.locator('#queueTab').click();
  const input=overlay.locator('textarea').first();await input.fill('retained synthetic draft');
  popup=await popupDriver(context,worker,merchant);await popup.click('#manual');await popup.detach();
  expect(merchant.frames().find(f=>f.url()===base+'overlay.html')).toBe(overlay);
  await expect(input).toHaveValue('retained synthetic draft');
  expect(await merchant.evaluate(()=>submissions)).toBe(0);
  popup=await popupDriver(context,worker,merchant);await popup.click('#walletLink');await popup.detach();
  await expect.poll(()=>context.pages().some(p=>p.url()===wallet)).toBe(true);
  popup=await popupDriver(context,worker,walletPage);
  await expect.poll(()=>popup.evaluate(()=>document.querySelector('#context').textContent)).toBe('GC Wallet is open');
  const pageCount=context.pages().length;
  await popup.click('#manual');await popup.detach();
  await expect.poll(()=>merchant.evaluate(()=>document.visibilityState)).toBe('visible');
  expect(context.pages()).toHaveLength(pageCount);
  // A checker lacking the launcher produces actionable feedback and a working
  // separate-review fallback, still through the real popup sender gate.
  await merchant.locator('#gc-wallet-companion-launcher').evaluate(e=>e.remove());
  popup=await popupDriver(context,worker,merchant);await popup.click('#manual');
  await expect.poll(()=>popup.evaluate(()=>document.querySelector('#navStatus').textContent)).toContain('Overlay unavailable');
  await popup.evaluate(()=>{document.querySelector('details').open=true;});
  await popup.click('#fallbackReview');await popup.detach();
  await expect.poll(()=>context.pages().some(p=>p.url()===base+'manual.html')).toBe(true);
  const review=context.pages().find(p=>p.url()===base+'manual.html');
  await expect(review.locator('main')).toBeVisible();
  popup=await popupDriver(context,worker,merchant);
  await popup.evaluate(()=>{document.querySelector('details').open=true;});
  await popup.click('#fallbackReview');await popup.detach();
  expect(context.pages().filter(p=>p.url()===base+'manual.html')).toHaveLength(1);
  // Ordinary-page constraints complement, but cannot replace, native sizing.
  const constrained=await context.newPage();await constrained.goto(base+'popup.html');
  for(const colorScheme of ['light','dark']){
   await constrained.emulateMedia({colorScheme});
   for(const width of [240,280,320,344,412]){
    await constrained.setViewportSize({width,height:280});
    await constrained.locator('details').evaluate(e=>e.open=true);
    for(const selector of ['#manual','#walletLink','#fallbackReview','#releaseCheck']){
     const control=constrained.locator(selector);await control.scrollIntoViewIfNeeded();
     await expect(control).toBeInViewport();
     expect(await control.evaluate(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;})).toBe(true);
    }
    expect(await constrained.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('main').scrollWidth<=document.querySelector('main').clientWidth)).toBe(true);
   }
  }
  expect(await merchant.evaluate(()=>submissions)).toBe(0);
  expect(unexpected).toEqual([]);
 }finally{await context.close();}
});
