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

 test('nested full-width label remains usable',async({page})=>{
 const helper=await mount(page,412);await expect(helper).toBeVisible();
 await page.locator('label[for="cc-number"]').evaluate(el=>{el.innerHTML='<span style="display:block;width:100%">Card number *</span>'});
 await expect(helper).toBeVisible();
 const rect=await helper.boundingBox(),field=await page.locator('#cc-number').boundingBox();
 expect(field.y-rect.y-rect.height).toBeGreaterThanOrEqual(4);
});

async function popupFixture(page,config,{delay=0,competing=false}={}){
 const url=fixture;
 await page.route('**/*',route=>route.request().url()===url?route.fulfill({contentType:'text/html',body:html.replace('<main id="panel">','<div data-testid="dialog-panel" style="position:fixed;inset:0"><div id="outside" style="position:fixed;left:0;top:0;width:24px;height:100px"></div><main id="panel" role="dialog">').replace('</main>','</main></div>')}):route.abort());
 await page.setViewportSize({width:800,height:923});await page.goto(url);
 await page.evaluate(({config,delay,competing})=>{
  window.choices=[];
  window.GM_getValue=(k,f)=>k==='autoTipZero'?false:k==='uxEnhancementV1'?config:f;
  window.GM_setValue=()=>{};window.GM_registerMenuCommand=()=>{};
  const open=()=>setTimeout(()=>{
   const d=document.createElement('div');d.dataset.testid='dialog-modal';d.setAttribute('role','dialog');d.tabIndex=-1;
   d.style.cssText='position:fixed;left:100px;top:100px;background:white;z-index:20000;padding:20px';
   d.innerHTML='<h2>Unsaved changes</h2><p>Are you sure you want to leave?</p><button data-dca-aid="B:FDB619F3D9">Go back</button><button data-dca-aid="B:A57259D2A0">Leave</button>';
   for(const b of d.querySelectorAll('button'))b.onclick=()=>{window.choices.push(b.textContent);d.remove();if(b.textContent==='Go back'){const p=document.querySelector('[data-testid=dialog-panel]');p.style.display='';p.removeAttribute('aria-hidden');}};
   if(competing){const other=document.createElement('div');other.setAttribute('role','dialog');other.textContent='Other dialog';document.body.append(other);}
   const panel=document.querySelector('[data-testid=dialog-panel]');panel.style.display='none';panel.setAttribute('aria-hidden','true');document.body.append(d);d.focus();
  },delay);
  document.querySelector('#outside').onclick=open;
  document.querySelector('[aria-label="Back to wallet"]').onclick=open;
  document.querySelector('[aria-label="close wallet panel"]').onclick=open;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('[data-testid=dialog-modal]'))open();});
 },{config,delay,competing});
 await page.addScriptTag({content:source});
}
const defaults={enabled:true,key:true,silent:false,policies:['Stay','Leave','Leave','Leave']};
for(let i=0;i<4;i++)for(const policy of ['Native','Leave','Stay']){
 test('popup policy '+i+' '+policy,async({page})=>{
  await popupFixture(page,{...defaults,silent:true,policies:defaults.policies.map((p,j)=>j===i?policy:p)});
  if(i===3){await page.locator('#cc-number').focus();await page.keyboard.press('Escape');}
  else await page.locator(['#outside','[aria-label="Back to wallet"]','[aria-label="close wallet panel"]'][i]).click();
  if(policy==='Native'){await expect(page.getByRole('heading',{name:'Unsaved changes'})).toBeVisible();await expect(page.locator('#checkout-assist-debug')).toContainText('UX_NATIVE');expect(await page.evaluate(()=>window.choices)).toEqual([]);}
  else if(policy==='Stay'){await expect(page.locator('#panel')).toBeVisible();await expect(page.locator('#checkout-assist-debug')).toContainText('UX_STAY_PREVENTED');expect(await page.evaluate(()=>window.choices)).toEqual([]);}
  else await expect.poll(()=>page.evaluate(()=>window.choices)).toEqual(['Leave']);
 });
}
test('keystroke and global off preserve native choices',async({page})=>{
 await popupFixture(page,defaults);
 await page.locator('#outside').click();await expect(page.getByRole('heading',{name:'Unsaved changes'})).toBeVisible();
 await page.keyboard.press('Enter');await expect.poll(()=>page.evaluate(()=>window.choices)).toEqual(['Go back']);
 await page.locator('#outside').click();await page.getByRole('button',{name:'Leave',exact:true}).focus();await page.keyboard.press('Space');await expect.poll(()=>page.evaluate(()=>window.choices)).toEqual(['Go back','Leave']);
});
test('expired or competing popup attribution stays native',async({page})=>{
 await popupFixture(page,{...defaults,silent:true,policies:['Leave','Leave','Leave','Leave']},{delay:550});
 await page.locator('#outside').click();await expect(page.getByRole('heading',{name:'Unsaved changes'})).toBeVisible();expect(await page.evaluate(()=>window.choices)).toEqual([]);
});
test('global off prevents silent and keystroke resolution',async({page})=>{
 await popupFixture(page,{...defaults,enabled:false,silent:true});
 await page.locator('#outside').click();await expect(page.getByRole('heading',{name:'Unsaved changes'})).toBeVisible();await page.keyboard.press('Enter');expect(await page.evaluate(()=>window.choices)).toEqual([]);
});
test('competing dialog prevents automatic choice',async({page})=>{
 await popupFixture(page,{...defaults,silent:true,policies:['Leave','Leave','Leave','Leave']},{competing:true});
 await page.locator('#outside').click();await expect(page.getByRole('heading',{name:'Unsaved changes'})).toBeVisible();await page.keyboard.press('Enter');expect(await page.evaluate(()=>window.choices)).toEqual([]);
});

test('settings controls, persistence and diagnostic timestamps',async({page})=>{
 await page.setViewportSize({width:412,height:923});
 await page.route('**/*',route=>route.request().url()===fixture?route.fulfill({contentType:'text/html',body:html}):route.abort());
 await page.goto(fixture);
 await page.evaluate(()=>{
  const attach=Element.prototype.attachShadow;
  Element.prototype.attachShadow=function(options){return attach.call(this,{...options,mode:'open'});};
  window.store={};
  window.GM_getValue=(k,f)=>k==='autoTipZero'?false:window.store[k]??f;
  window.GM_setValue=(k,v)=>{window.store[k]=structuredClone(v);};window.GM_registerMenuCommand=()=>{};
  window.confirm=()=>{window.confirmCalls=(window.confirmCalls||0)+1;return false;};
 });
 await page.addScriptTag({content:source});
 await page.getByRole('button',{name:'GC Wallet controls'}).click();
 await page.getByText('Settings',{exact:true}).click();
 const master=page.locator('#uxEnabled'),key=page.locator('#uxKey'),silent=page.locator('#uxSilent');
 await expect(master).toBeChecked();await expect(key).toBeChecked();await expect(silent).not.toBeChecked();await expect(page.locator('#uxPolicies')).toBeHidden();
 await silent.check();await expect(page.locator('#uxPolicies')).toBeVisible();await expect(page.locator('#uxDiscard')).toBeVisible();expect(await page.evaluate(()=>window.confirmCalls||0)).toBe(0);
 expect(await page.locator('.policy input:checked').evaluateAll(xs=>xs.map(x=>x.value))).toEqual(['Stay','Leave','Leave','Leave']);
 for(const id of ['uxEnabled','uxKey','uxSilent']){
  const r=await page.locator('#'+id).evaluate(el=>{const a=el.getBoundingClientRect(),b=el.parentElement.getBoundingClientRect();return {width:a.width,height:a.height,right:b.right-a.right,row:b.height};});
  expect(r.width).toBe(52);expect(r.height).toBe(32);expect(r.right).toBeLessThanOrEqual(1);expect(r.row).toBeGreaterThanOrEqual(48);
 }
 await key.uncheck();await master.uncheck();await expect(page.locator('#uxOptions')).toBeHidden();await master.check();await expect(key).not.toBeChecked();await expect(silent).toBeChecked();
 expect(await page.evaluate(()=>window.store.uxEnhancementV1)).toEqual({...defaults,key:false,silent:true});
 const metrics=await page.locator('#checkout-assist-debug').textContent();
 expect(metrics).toContain('v0.1.24');expect(metrics).not.toContain('synthetic-secret');
 await expect.poll(()=>page.evaluate(()=>window.store.diagnosticTimeline?.length||0)).toBeGreaterThan(0);
 const evidence=await page.evaluate(()=>({rows:window.store.diagnosticTimeline,now:Date.now()}));
 expect(evidence.rows.every(x=>x.time<=evidence.now&&x.time>evidence.now-604800000)).toBe(true);
 expect(evidence.rows.length).toBeLessThanOrEqual(500);
 const summary=await page.locator('#checkout-assist-debug').textContent();
 const measured=/metrics snapshots=(\d+) totalMs=(\d+) maxMs=(\d+)/.exec(summary);
 expect(measured).not.toBeNull();console.log('Checkout Assist synthetic snapshot overhead:',measured?.[0]);
 expect(Number(measured[3])).toBeLessThan(1000);
});

test('native-style required note and nested card input preserve placement',async({page})=>{
 const helper=await mount(page,412);
 await page.locator('.entry').evaluate(el=>{
   el.innerHTML='<form id="single-form-add-payment" style="display:flex;flex-direction:column"><span style="display:block;width:100%;font-size:12px;line-height:12px;height:13px">* Required field</span><div><label for="cc-number">Card number *</label><div style="position:relative"><span aria-hidden="true" style="position:absolute;left:8px;top:18px">Card</span><input id="cc-number" autocomplete="cc-number"></div></div><span aria-live="polite" style="position:absolute;width:1px;height:1px;overflow:hidden"></span></form>';
 });
 await expect.poll(async()=>{
  const r=await helper.boundingBox(),f=await page.locator('#cc-number').boundingBox();
  return !!r&&!!f&&f.y-r.y-r.height>=4&&f.y-r.y-r.height<8;
 }).toBe(true);
 await page.locator('form').evaluate(el=>{const b=document.createElement('button');b.type='button';b.textContent='Other';b.style.cssText='position:absolute;right:0;top:4px;width:82px;height:30px';el.append(b);});
 await expect(helper).not.toBeVisible();await expect(page.locator('#checkout-assist-debug')).toContainText('PLACE_COLLISION_CONTROL');
});
async function nativeBackdropFixture(page,policy,{openOn='pointerdown',focusOnly=false}={}){
 const native=html.replace('<main id="panel">','<div data-testid="dialog-panel" style="position:fixed;inset:0"><div data-focus-guard="true" tabindex="0"></div><div data-focus-lock-disabled="false" style="position:fixed;inset:0"><div id="backdrop" style="position:absolute;inset:0"></div><main id="panel" role="dialog">').replace('</main>','</main></div><div data-focus-guard="true" tabindex="0"></div></div>');
 await page.setViewportSize({width:800,height:923});
 await page.route('**/*',route=>route.request().url()===fixture?route.fulfill({contentType:'text/html',body:native}):route.abort());
 await page.goto(fixture);
 await page.evaluate(({policy,openOn,focusOnly})=>{
  const panel=document.querySelector('[data-testid=dialog-panel]'),backdrop=document.querySelector('#backdrop');
  window.choices=[];
  window.GM_getValue=(k,f)=>k==='autoTipZero'?false:k==='uxEnhancementV1'?{enabled:true,key:true,silent:true,policies:[policy,'Leave','Leave','Leave']}:f;
  window.GM_setValue=()=>{};window.GM_registerMenuCommand=()=>{};
  const open=()=>{
    if(document.querySelector('[data-testid=dialog-modal]'))return;
    panel.setAttribute('aria-hidden','true');panel.style.display='none';
    const portal=document.createElement('div');portal.dataset.testid='dialog-modal';portal.innerHTML='<div role="dialog" tabindex="-1" style="position:fixed;left:300px;top:100px;background:white;z-index:20000;padding:20px"><h2>Unsaved changes</h2><p>Are you sure you want to leave?</p><button data-dca-aid="B:FDB619F3D9">Go back</button><button data-dca-aid="B:A57259D2A0">Leave</button></div>';
    document.body.append(portal);portal.querySelector('[role=dialog]').focus();
    for(const b of portal.querySelectorAll('button'))b.onclick=()=>{window.choices.push(b.textContent);portal.remove();if(b.textContent==='Go back'){panel.removeAttribute('aria-hidden');panel.style.display='';}};
  };
  if(focusOnly)document.querySelector('#cc-number').addEventListener('blur',open,{once:true});
  else backdrop.addEventListener(openOn,open);
 },{policy,openOn,focusOnly});
 await page.addScriptTag({content:source});
}
for(const policy of ['Native','Stay','Leave']){
 test('native backdrop pointerdown popup '+policy,async({page})=>{
  await nativeBackdropFixture(page,policy);
  await page.locator('#cc-number').focus();
  await page.mouse.move(20,80);await page.mouse.down();
  if(policy!=='Stay')await expect(page.getByRole('heading',{name:'Unsaved changes'})).toBeVisible();
  expect(await page.evaluate(()=>window.choices)).toEqual([]);
  await page.mouse.up();
  if(policy==='Native'){await expect(page.locator('#checkout-assist-debug')).toContainText('UX_NATIVE');expect(await page.evaluate(()=>window.choices)).toEqual([]);}
  else if(policy==='Stay'){await expect(page.locator('#panel')).toBeVisible();await expect(page.locator('#checkout-assist-debug')).toContainText('UX_STAY_PREVENTED');expect(await page.evaluate(()=>window.choices)).toEqual([]);}
  else await expect.poll(()=>page.evaluate(()=>window.choices)).toEqual(['Leave']);
 });
}
test('drag from native backdrop does not silently discard',async({page})=>{
 await nativeBackdropFixture(page,'Leave');
 await page.mouse.move(20,80);await page.mouse.down();await page.mouse.move(80,80);await page.mouse.up();
 await expect(page.getByRole('heading',{name:'Unsaved changes'})).toBeVisible();expect(await page.evaluate(()=>window.choices)).toEqual([]);
});
test('ordinary focus dismissal without pointer proof stays native',async({page})=>{
 await nativeBackdropFixture(page,'Leave',{focusOnly:true});
 await page.locator('#cc-number').focus();await page.keyboard.press('Tab');
 await expect(page.getByRole('heading',{name:'Unsaved changes'})).toBeVisible();
 await expect(page.locator('#checkout-assist-debug')).toContainText('UX_UNATTRIBUTED');expect(await page.evaluate(()=>window.choices)).toEqual([]);
});

const baselineSource=readFileSync(new URL('tests/fixtures/v0.1.21-baseline.txt',root),'utf8');
async function lifecycleFixture(page,script,index,policy,dirty){
 const native=html.replace('<main id="panel">','<div data-testid="dialog-panel" style="position:fixed;inset:0"><div id="outside" style="position:absolute;inset:0"></div><main id="panel" role="dialog">').replace('</main>','</main></div>');
 await page.setViewportSize({width:800,height:923});
 await page.route('**/*',route=>route.request().url()===fixture?route.fulfill({contentType:'text/html',body:native}):route.abort());
 await page.goto(fixture);
 await page.evaluate(({index,policy,dirty})=>{
  const panel=document.querySelector('[data-testid=dialog-panel]'),field=document.querySelector('#cc-number');
  window.measure={starts:0,choices:[],frames:0,focus:0,popupFocus:0,opened:0,closed:0,started:0,action:0,remounts:0};
  const m=window.measure;let running=false;
  const tick=()=>{if(running&&document.querySelector('[data-testid=dialog-modal]'))m.frames++;requestAnimationFrame(tick);};requestAnimationFrame(tick);
  document.addEventListener('focusin',e=>{if(running){m.focus++;if(e.target.closest('[data-testid=dialog-modal]'))m.popupFocus++;}},true);
  window.GM_getValue=(k,f)=>k==='autoTipZero'?false:k==='uxEnhancementV1'?{enabled:true,key:true,silent:true,policies:['Stay','Leave','Leave','Leave'].map((p,i)=>i===index?policy:p)}:f;
  window.GM_setValue=()=>{};window.GM_registerMenuCommand=()=>{};
  const dismiss=()=>{
   m.starts++;m.started=performance.now();panel.style.display='none';panel.setAttribute('aria-hidden','true');
   if(!dirty){m.closed++;m.action=performance.now();return;}
   const p=document.createElement('div');p.dataset.testid='dialog-modal';p.innerHTML='<div role="dialog" tabindex="-1" style="position:fixed;left:300px;top:100px;background:white;z-index:20000;padding:20px"><h2>Unsaved changes</h2><p>Are you sure you want to leave?</p><button data-dca-aid="B:FDB619F3D9">Go back</button><button data-dca-aid="B:A57259D2A0">Leave</button></div>';
   document.body.append(p);m.opened++;p.querySelector('[role=dialog]').focus();
   for(const b of p.querySelectorAll('button'))b.onclick=()=>{m.action=performance.now();m.choices.push(b.textContent);p.remove();if(b.textContent==='Go back'){panel.style.display='';panel.removeAttribute('aria-hidden');field.focus();m.remounts++;}else m.closed++;};
  };
  document.querySelector('#outside').onclick=dismiss;
  document.querySelector('[aria-label="Back to wallet"]').onclick=dismiss;
  document.querySelector('[aria-label="close wallet panel"]').onclick=dismiss;
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('[data-testid=dialog-modal]'))dismiss();});
  field.focus();window.beginMeasure=()=>{running=true;};window.endMeasure=()=>{running=false;return {...m,latency:m.action&&m.started?m.action-m.started:0,retained:panel.style.display!=='none',pending:!!document.querySelector('[data-testid=dialog-modal]')};};
 },{index,policy,dirty});
 if(script)await page.addScriptTag({content:script});
 await page.evaluate(()=>window.beginMeasure());
}
async function exercise(page,index){
 if(index===3)await page.keyboard.press('Escape');
 else if(index===0)await page.mouse.click(20,80);
 else await page.locator(index===1?'[aria-label="Back to wallet"]':'[aria-label="close wallet panel"]').click();
}
for(let i=0;i<4;i++)for(const policy of ['Native','Stay','Leave'])for(const dirty of [false,true]){
 test('dismissal lifecycle '+i+' '+policy+' '+(dirty?'dirty':'clean'),async({page})=>{
  await lifecycleFixture(page,source,i,policy,dirty);await exercise(page,i);
  if(policy==='Stay')await expect(page.locator('#checkout-assist-debug')).toContainText('UX_STAY_PREVENTED');
  else if(dirty&&policy==='Native')await expect(page.getByRole('heading',{name:'Unsaved changes'})).toBeVisible();
  else await expect.poll(()=>page.evaluate(()=>window.measure.closed)).toBe(1);
  // Count rendering opportunities over the actual post-intent transition.
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const m=await page.evaluate(()=>window.endMeasure());
  if(policy==='Stay'){expect(m.starts).toBe(0);expect(m.retained).toBe(true);expect(m.frames).toBe(0);expect(m.popupFocus).toBe(0);expect(m.remounts).toBe(0);}
  else if(policy==='Native'&&dirty){expect(m.pending).toBe(true);expect(m.choices).toEqual([]);}
  else{expect(m.retained).toBe(false);expect(m.closed).toBe(1);expect(m.frames).toBe(0);expect(m.remounts).toBe(0);expect(m.choices).toEqual(dirty?['Leave']:[]);}
  if(!dirty&&policy!=='Stay')await expect(page.locator('#checkout-assist-debug')).toContainText('UX_CLEAN');
  console.log('dismissal metrics',JSON.stringify({trigger:i,policy,dirty,...m}));
 });
}
for(const policy of ['Stay','Leave']){
 test('matched v0.1.21 visual continuity '+policy,async({page})=>{
  await lifecycleFixture(page,baselineSource,0,policy,true);await exercise(page,0);
  await expect.poll(()=>page.evaluate(()=>window.measure.choices.length)).toBe(1);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const baseline=await page.evaluate(()=>window.endMeasure());
  await page.unrouteAll();
  await lifecycleFixture(page,source,0,policy,true);await exercise(page,0);
  if(policy==='Stay')await expect(page.locator('#checkout-assist-debug')).toContainText('UX_STAY_PREVENTED');
  else await expect.poll(()=>page.evaluate(()=>window.measure.closed)).toBe(1);
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const candidate=await page.evaluate(()=>window.endMeasure());
  expect(candidate.frames).toBe(0);expect(candidate.frames).toBeLessThanOrEqual(baseline.frames);
  expect(candidate.popupFocus).toBeLessThanOrEqual(baseline.popupFocus);expect(candidate.remounts).toBeLessThanOrEqual(baseline.remounts);
  expect(candidate.latency).toBeLessThanOrEqual(baseline.latency+16);
  console.log('matched dismissal evidence',JSON.stringify({policy,baseline,candidate}));
 });
}

test('active or uncertain transaction fences retain native dismissal',async({page})=>{
 for(const state of ['busy','pasting','tipping','unresolvedSave']){
  await page.unrouteAll();
  const instrumented=source.replace("  record('START','NONE','BOOT');",(state==='unresolvedSave'?"saveOutcome.begin();saveOutcome.uncertain();":state+"=true;")+"\n  record('START','NONE','BOOT');");
  await lifecycleFixture(page,instrumented,0,'Leave',true);
  await exercise(page,0);
  await expect(page.getByRole('heading',{name:'Unsaved changes'})).toBeVisible();
  await page.keyboard.press('Enter');
  expect(await page.evaluate(()=>window.measure.choices)).toEqual([]);
 }
});
test('unverified outside target remains native',async({page})=>{
 await lifecycleFixture(page,source,0,'Stay',true);
 await page.locator('[data-testid=dialog-panel]').evaluate(el=>el.removeAttribute('data-testid'));
 await exercise(page,0);
 await expect(page.getByRole('heading',{name:'Unsaved changes'})).toBeVisible();
 expect(await page.evaluate(()=>window.measure.choices)).toEqual([]);
});

const baseline22=readFileSync(new URL('tests/fixtures/v0.1.22-baseline.txt',root),'utf8');
test('prevented dismissal preserves existing capacity permit',async({page})=>{
 // Instrument only the trusted synthetic fixture's initial permit; no provider interaction.
 const instrumented=source.replace("  record('START','NONE','BOOT');","  capacityPermit={cart:cartContext(),count:2,at:performance.now(),field:payment()};\n  record('START','NONE','BOOT');");
 await lifecycleFixture(page,instrumented,1,'Stay',true);
 await expect(page.locator('#checkout-assist-debug')).toContainText('CAPACITY_READY');
 await exercise(page,1);
 await expect(page.locator('#checkout-assist-debug')).toContainText('UX_STAY_PREVENTED');
 await expect(page.locator('#checkout-assist-debug')).toContainText('CAPACITY_READY');
 expect(await page.evaluate(()=>window.measure.starts)).toBe(0);
});
test('fresh confirmation without originating panel loss remains native',async({page})=>{
 await lifecycleFixture(page,source,1,'Leave',true);
 await page.evaluate(()=>{
  document.querySelector('[aria-label="Back to wallet"]').onclick=()=>{
   const panel=document.querySelector('[data-testid=dialog-panel]');
   panel.setAttribute('aria-hidden','false');
   const portal=document.createElement('div');portal.dataset.testid='dialog-modal';
   portal.innerHTML='<div role="dialog" tabindex="-1"><h2>Unsaved changes</h2><p>Are you sure you want to leave?</p><button data-dca-aid="B:FDB619F3D9">Go back</button><button data-dca-aid="B:A57259D2A0">Leave</button></div>';
   document.body.append(portal);for(const b of portal.querySelectorAll('button'))b.onclick=()=>window.measure.choices.push(b.textContent);
  };
 });
 await exercise(page,1);await expect(page.getByRole('heading',{name:'Unsaved changes'})).toBeVisible();
 expect(await page.evaluate(()=>window.measure.choices)).toEqual([]);
});
for(const width of [412,1280]){
 test('native summary geometry and backdrop restoration '+width,async({page},testInfo)=>{
  const results=[];
  for(const [name,script] of [['disabled',null],['baseline',baseline22],['candidate',source]]){
   await page.unrouteAll();
   await lifecycleFixture(page,script||'',2,'Leave',true);
   await page.setViewportSize({width,height:923});
   await page.evaluate(()=>{
    const summary=document.createElement('aside');summary.id='native-summary';summary.style.cssText='position:absolute;right:16px;top:34px;width:min(290px,75vw);background:white;border:1px solid #ddd;border-radius:8px;padding:14px;z-index:0';
    summary.innerHTML='<div data-testid="mobile-sticky-footer"><button data-testid="place-order-button" style="width:100%;height:42px">Place order</button></div><div data-testid="purchase-order-summary" style="height:360px"><p>Subtotal</p><p>Savings</p><p>Estimated taxes</p><h2>Estimated total</h2><button type="button">Have a promo code?</button></div>';
    document.body.append(summary);document.body.style.minHeight='1300px';document.body.style.overflow='hidden';
    const panel=document.querySelector('[data-testid=dialog-panel]');
    // Native modal owns the foreground; a checkout summary behind it must
    // never intercept the native close control (including script-disabled).
    panel.style.zIndex='100';panel.style.background='rgba(0,0,0,.35)';
    const nativeClose=document.querySelector('[aria-label="close wallet panel"]'),close=nativeClose.onclick;
    nativeClose.onclick=()=>{close();const p=document.querySelector('[data-testid=dialog-modal]');if(p){for(const b of p.querySelectorAll('button')){const fn=b.onclick;b.onclick=()=>{fn();if(b.textContent==='Leave'){document.body.style.overflow='';panel.style.background='';}};}}};
   });
   const nativeClose=page.locator('[aria-label="close wallet panel"]');
   await expect(nativeClose).toBeVisible();
   expect(await nativeClose.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));})).toBe(true);
   await exercise(page,2);
   if(name==='disabled')await page.getByRole('button',{name:'Leave',exact:true}).click();
   await expect.poll(()=>page.evaluate(()=>window.measure.closed)).toBe(1);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   const state=await page.evaluate(()=>{
    const el=document.querySelector('#native-summary'),b=el.getBoundingClientRect(),btn=el.querySelector('button'),r=btn.getBoundingClientRect();
    return {width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,overflow:getComputedStyle(document.body).overflowY,scrollY,summary:[b.x,b.y,b.width,b.height],buttonHit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===btn,backdrop:getComputedStyle(document.querySelector('[data-testid=dialog-panel]')).display,modal:!!document.querySelector('[data-testid=dialog-modal]')};
   });
   // Compare equal interaction states: manual Leave and automated Leave
   // leave the pointer at different coordinates. Preserve the unmodified
   // native geometry/hit-test measurement above; normalize hover only.
   await page.mouse.move(2,920);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   expect(await page.locator('#native-summary').evaluate(e=>e.matches(':hover')||!!e.querySelector(':hover'))).toBe(false);
   const image=await page.locator('#native-summary').screenshot();
   const edge=await page.screenshot({clip:{x:width-12,y:0,width:12,height:923}});
   const rail=await page.screenshot({clip:{x:width-330,y:0,width:330,height:923}});
   // Existing CI does not upload Playwright attachments. Emit bounded,
   // synthetic-only PNG chunks for independent inspection of exact run output.
   const encoded=rail.toString('base64'),chunks=encoded.match(/.{1,3000}/g)||[];
   expect(encoded.length).toBeLessThan(120000);
   for(let i=0;i<chunks.length;i++)console.log('ISOLATION_PNG '+width+' '+name+' '+(i+1)+'/'+chunks.length+' '+chunks[i]);
   await testInfo.attach(name+'-right-rail-'+width,{body:rail,contentType:'image/png'});
   await testInfo.attach(name+'-summary-'+width,{body:image,contentType:'image/png'});
   await testInfo.attach(name+'-right-edge-'+width,{body:edge,contentType:'image/png'});
   results.push({name,state,image,edge});
  }
  expect(results[2].state).toEqual(results[0].state);
  expect(results[2].image.equals(results[0].image)).toBe(true);
  expect(results[2].edge.equals(results[0].edge)).toBe(true);
  expect(results[2].state.buttonHit).toBe(true);
  expect(results[2].state.modal).toBe(false);
  console.log('native isolation matched',JSON.stringify(results.map(({name,state,image,edge})=>({name,...state,summaryMatchesDisabled:image.equals(results[0].image),edgeMatchesDisabled:edge.equals(results[0].edge)}))));
 });
}
for(const policy of ['Stay','Leave']){
 test('matched v0.1.22 non-degradation '+policy,async({page})=>{
  const result=[];
  for(const script of [baseline22,source]){
   await page.unrouteAll();await lifecycleFixture(page,script,0,policy,true);await exercise(page,0);
   if(policy==='Stay')await expect(page.locator('#checkout-assist-debug')).toContainText('UX_STAY_PREVENTED');
   else await expect.poll(()=>page.evaluate(()=>window.measure.closed)).toBe(1);
   await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
   result.push(await page.evaluate(()=>window.endMeasure()));
  }
  expect(result[1].frames).toBeLessThanOrEqual(result[0].frames);
  expect(result[1].popupFocus).toBeLessThanOrEqual(result[0].popupFocus);
  expect(result[1].remounts).toBeLessThanOrEqual(result[0].remounts);
  expect(result[1].latency).toBeLessThanOrEqual(result[0].latency+16);
  console.log('matched v0.1.22',JSON.stringify({policy,baseline:result[0],candidate:result[1]}));
 });
}

test('uncertain save preserves safe Stay and held Escape without unlocking submission',async({page})=>{
 const instrumented=source.replace("  record('START','NONE','BOOT');","  saveOutcome.begin();saveOutcome.uncertain();\n  record('START','NONE','BOOT');");
 await lifecycleFixture(page,instrumented,3,'Stay',true);
 await page.keyboard.down('Escape');await page.keyboard.down('Escape');await page.keyboard.up('Escape');
 await expect(page.locator('#panel')).toBeVisible();
 await expect(page.locator('#checkout-assist-debug')).toContainText('UX_STAY_PREVENTED');
 await expect(page.locator('#checkout-assist-debug')).toContainText('submissionLocked=true');
 expect(await page.evaluate(()=>window.measure.starts)).toBe(0);
});
test('native human-verification presence suspends helpers; native completion retains uncertainty',async({page})=>{
 const instrumented=source.replace("  record('START','NONE','BOOT');","  saveOutcome.begin();saveOutcome.uncertain();\n  record('START','NONE','BOOT');");
 await lifecycleFixture(page,instrumented,3,'Leave',true);
 await page.evaluate(()=>{
  const challenge=document.createElement('div');challenge.id='synthetic-verification';challenge.setAttribute('role','dialog');
  challenge.style.cssText='position:fixed;inset:0;z-index:20000;background:white';
  challenge.innerHTML='<h2>Robot or human?</h2><div id="px-captcha"><iframe title="Human verification challenge" style="display:none"></iframe></div><button id="manual-fixture">Synthetic native control</button>';
  document.body.append(challenge);
 });
 await expect(page.locator('#checkout-assist-debug')).toContainText('HUMAN_VERIFICATION_ACTIVE');
 await expect(page.locator('div[style*="z-index: 10000;"]')).toBeHidden();
 await expect(page.locator('#manual-fixture')).toBeVisible();
 // Synthetic fixture lifecycle only; never simulate human-verification gestures.
 await page.evaluate(()=>document.querySelector('#synthetic-verification').remove());
 await expect(page.locator('#checkout-assist-debug')).toContainText('HUMAN_VERIFICATION_CLEARED');
 await expect(page.locator('#checkout-assist-debug')).toContainText('submissionLocked=true');
 expect(await page.evaluate(()=>window.measure.choices)).toEqual([]);
});
