import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root=new URL('../../userscripts/checkout-assist/',import.meta.url);
const source=readFileSync(new URL('walmart-checkout-assist.user.js',root),'utf8');
const fixture='http://127.0.0.1:5178/checkout/review-order?cartId=synthetic&wv=single_add_payment_form';
const html=`<!doctype html><meta charset="utf-8"><style>
*{box-sizing:border-box}body{margin:0;font:14px system-ui}
#panel{position:fixed;right:8px;top:8px;bottom:8px;width:min(368px,calc(100vw - 16px));background:white;padding:20px}
header{display:flex;align-items:center;justify-content:space-between;gap:8px;height:44px}
h2{font-size:16px} .entry{margin-top:140px;position:relative}
label{display:block;font-size:12px;line-height:16px}#cc-number{display:block;width:100%;height:48px;margin-top:4px}
#obstacle{position:absolute;right:0;top:-12px;width:82px;height:30px}
</style><main id="panel"><header><button aria-label="Back to wallet">Back</button><h2>Add a payment method</h2><button aria-label="close wallet panel">Close</button></header>
<div class="entry"><label for="cc-number">Card number <span>*</span></label><input id="cc-number" autocomplete="cc-number"><button id="obstacle" hidden>Other</button></div>
<button type="submit" style="position:absolute;bottom:20px">Save card</button></main>`;

async function mount(page,width){
  await page.setViewportSize({width,height:923});
  await page.route('**/*',route=>route.request().url()===fixture?route.fulfill({contentType:'text/html',body:html}):route.abort());
  await page.goto(fixture);
  await page.evaluate(()=>{
    window.GM_getValue=(key,fallback)=>key==='autoTipZero'?false:fallback;
    window.GM_setValue=()=>{};
    window.GM_registerMenuCommand=()=>{};
  });
  await page.addScriptTag({content:source});
  return page.locator('div[style*="z-index: 10000;"]');
}
for(const width of [412,1280]){
  test('Checkout Assist card-number placement at '+width,async({page})=>{
    const helper=await mount(page,width);
    await expect(helper).toBeVisible();
    const geometry=await helper.evaluate(node=>{
      const field=document.querySelector('#cc-number'),label=field.labels[0],range=document.createRange();
      range.selectNodeContents(label);
      const r=node.getBoundingClientRect(),t=range.getBoundingClientRect(),f=field.getBoundingClientRect();
      return {rightGap:r.left-t.right,inputGap:f.top-r.bottom,rightAlignment:Math.abs(r.right-f.right),labelOverlap:r.bottom>t.top&&r.top<t.bottom,hit:document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2)===node};
    });
    expect(geometry.rightGap).toBeGreaterThanOrEqual(8);
    expect(geometry.inputGap).toBeGreaterThanOrEqual(4);
    expect(geometry.rightAlignment).toBeLessThanOrEqual(1);
    expect(geometry.labelOverlap).toBe(true);
    expect(geometry.hit).toBe(true);
    await page.locator('#obstacle').evaluate(el=>{el.hidden=false});
    await expect(helper).not.toBeVisible();
    await page.locator('#obstacle').evaluate(el=>{el.hidden=true});
    await expect(helper).toBeVisible();
    await page.locator('.entry').evaluate(el=>{const duplicate=document.createElement('label');duplicate.htmlFor='cc-number';duplicate.textContent='Card number *';el.append(duplicate)});
    await expect(helper).not.toBeVisible();
  });
}
test('Checkout Assist hides card shortcut when row is too narrow or label is absent',async({page})=>{
  const helper=await mount(page,412);
  await expect(helper).toBeVisible();
  await page.locator('#panel').evaluate(el=>{el.style.width='155px'});
  await expect(helper).not.toBeVisible();
  await page.locator('#panel').evaluate(el=>{el.style.width='368px'});
  await expect(helper).toBeVisible();
  await page.locator('label[for="cc-number"]').evaluate(el=>el.remove());
  await expect(helper).not.toBeVisible();
});
test('Checkout Assist standalone placement and affected safeguard fixtures',()=>{
  for(const name of ['unified-placement','add-gc','capacity','eligibility','launcher-context','navigation']){
    const output=execFileSync(process.execPath,[fileURLToPath(new URL('tests/'+name+'.cjs',root))],{encoding:'utf8'});
    expect(output).toMatch(/passed/);
  }
});
