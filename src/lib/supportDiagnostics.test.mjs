import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSupportDiagnostics,observeSupportActions,validSupportReport,copySupportReport} from '../../companion/src/core/support-diagnostics.js';
import {ManualSession} from '../../companion/src/core/manual-session.js';
import {ForegroundBatch} from '../../companion/src/core/batch-policy.js';
const secret='PRIVATE_CANARY_0000000000007890_pin_9087_account_sheet_ref_token_cookie_balance_987.65';
test('support collection drops private values, nested payloads and unknown fields; exports are bounded copies',()=>{
 let time=0;const d=createSupportDiagnostics('wallet',()=>time);
 d.record(secret,secret);d.record('import',{error:secret});
 for(let i=0;i<100;i++){time+=10;d.record('select','ok');}
 const r=d.report({online:false,busy:true});assert.equal(r.events.length,1);assert.equal(r.events[0].repeat,100);assert.equal(r.events[0].elapsedMs,10);assert.equal(r.events[0].lastElapsedMs,1000);
 assert.equal(validSupportReport(r),true);r.events[0].code=secret;assert.equal(validSupportReport(r),false);
 assert.equal(d.report().events[0].code,'select');
 for(const state of [{online:{token:secret}},{url:secret},{busy:secret},[secret]])assert.deepEqual(d.report(state).state,{});
 assert.equal(JSON.stringify(d.report({online:{token:secret}},secret)).includes(secret),false);
 d.clear();assert.deepEqual(d.report().events,[]);time+=20;d.record('pause');assert.equal(d.report().events[0].elapsedMs,20);
});
test('strict nested export validation rejects private fields at every level',async()=>{
 const good=createSupportDiagnostics('extension').report();
 const bad=[{...good,token:secret},{...good,state:{online:{token:secret}}},{...good,components:{...good.components,url:secret}},
  {...good,events:[{code:'save',outcome:'ok',elapsedMs:0,error:secret}]},{...good,events:[{code:'save',outcome:secret,elapsedMs:0}]},
  {...good,events:Array(257).fill({code:'save',outcome:'ok',reason:'none',elapsedMs:0,lastElapsedMs:0,repeat:1})},{...good,synthetic:{checks:secret}},
  {...good,failures:[{code:'fill',outcome:'failed',reason:secret,elapsedMs:0,lastElapsedMs:0,repeat:1}]},{...good,overflow:secret}];
 for(const r of bad){assert.equal(validSupportReport(r),false);await assert.rejects(copySupportReport(r,()=>assert.fail('copy must not run'),()=>assert.fail('download must not run')));}
 for(const key of ['events','failures']){const r=createSupportDiagnostics('wallet').report();r[key].toJSON=()=>{assert.fail('custom serialization must never run');return secret;};assert.equal(validSupportReport(r),false);}
 const hidden=createSupportDiagnostics('wallet').report();Object.defineProperty(hidden.state,'token',{value:secret});assert.equal(validSupportReport(hidden),false);
});
test('observed failures preserve sync/async behavior without collecting arguments, results or errors',async()=>{
 const d=createSupportDiagnostics('bookmarklet');const error=new Error(secret);
 const target=observeSupportActions({value:7,begin(input){assert.equal(input,secret);return this.value;},async import(){throw error;}},d,{begin:'select',import:'import'});
 assert.equal(target.begin(secret),7);await assert.rejects(target.import(secret),e=>e===error);
 const r=d.report();assert.equal(JSON.stringify(r).includes(secret),false);assert.equal(r.events.at(-1).outcome,'failed');
});
test('identity clear fences late completions from the previous context',async()=>{
 let finish;const d=createSupportDiagnostics('wallet');const action=observeSupportActions({save:()=>new Promise(resolve=>finish=resolve)},d,{save:'save'});
 const pending=action.save();d.clear();finish(secret);assert.equal(await pending,secret);assert.deepEqual(d.report().events,[]);
});
test('offline copy denial downloads same sanitized report; no network, store or tests are invoked',async()=>{
 const d=createSupportDiagnostics('wallet');d.record('transfer','unavailable');const report=d.report({online:false});let copied,downloaded;
 assert.equal(await copySupportReport(report,text=>{copied=text;return false;},text=>downloaded=text),'downloaded');
 assert.equal(copied,downloaded);assert.deepEqual(JSON.parse(downloaded),report);
 assert.equal(await copySupportReport(report,()=>{throw Error(secret);},()=>{throw Error(secret);}),'unavailable');
 assert.equal(await copySupportReport(report,()=>true,()=>assert.fail()),'copied');
});
test('saturation retains first failure and recent chronology, bounds summary/repetition and pretty UTF-8 bytes',()=>{
 let time=0;const d=createSupportDiagnostics('wallet',()=>time++);
 d.record('select','started');d.record('fill','unavailable','missing-form');
 for(let i=0;i<900;i++)d.record(i%2?'submit':'response',i%2?'started':'waiting');
 let r=d.report();assert.equal(r.overflow,true);assert(r.events.length<=256);assert.equal(r.events[0].reason,'missing-form');assert.equal(r.events.at(-1).elapsedMs,902);
 for(let i=0;i<70000;i++)d.record('fill','unavailable','missing-form');
 r=d.report();assert.equal(r.events.at(-1).repeat,65535);assert.equal(r.failures[0].repeat,65535);assert.equal(r.counterSaturated,true);
 assert.equal(validSupportReport(r),true);assert(Buffer.byteLength(JSON.stringify(r,null,2),'utf8')<=65536);
 // Distinct fixed-code failures cannot grow a parallel, unbounded history.
 for(const code of ['import','select','fill','submit','response','save','skip','pause','cancel','resume','transfer','launcher','copy','prepare','preview','apply','guard','persistence'])d.record(code,'failed','unknown');
 r=d.report();assert.equal(r.failures.length,16);assert.equal(r.summaryOverflow,true);assert.equal(r.failures[0].reason,'missing-form');
 r.failures[0].reason=secret;assert.equal(d.report().failures[0].reason,'missing-form');
 d.clear();r=d.report();assert.equal(r.overflow,false);assert.equal(r.counterSaturated,false);assert.equal(r.summaryOverflow,false);assert.deepEqual(r.failures,[]);
});
test('largest legal event shapes remain within the export ceiling; byte limit is validated before copying',async()=>{
 const d=createSupportDiagnostics('standalone',()=>3600000);d.record('persistence','unavailable','unresolved-submission');
 const report=d.report();const event={...report.events[0],elapsedMs:3600000,lastElapsedMs:3600000,repeat:65535};
 const large={...report,state:{online:true,available:true,busy:true,stopped:true,selected:true,transfer:true},events:Array.from({length:256},()=>({...event})),failures:Array.from({length:16},()=>({...event}))};
 // Even the largest supported names/counts have a bounded compact shape.
 assert(Buffer.byteLength(JSON.stringify(large),'utf8')<65536);
 const bytes=Buffer.byteLength(JSON.stringify(large,null,2),'utf8');assert.equal(validSupportReport(large),bytes<=65536);
 if(bytes>65536)await assert.rejects(copySupportReport(large,()=>assert.fail(),()=>assert.fail()));
});
test('diagnostic outages preserve action returns, errors and queue/batch behavior',async()=>{
 const broken={capture(){throw Error(secret);},record(){throw Error(secret);}};
 const error=new Error(secret),target=observeSupportActions({go:()=>17,async fail(){throw error;}},broken,{go:'fill',fail:'save'});
 assert.equal(target.go(),17);await assert.rejects(target.fail(),e=>e===error);
 const store={getItem:()=>null,setItem(){},lock:async fn=>fn()};const q=new ManualSession(store,crypto,broken);
 await q.import('0000000000007890/9087');await q.confirm(q.begin().id,'1',true);assert.equal(q.history.length,1);
 const batch=new ForegroundBatch(broken);assert(batch.setTarget(10));assert(batch.start(true));assert(batch.submitted());assert(batch.verified());batch.stop();assert.equal(batch.running,false);
});
test('persistence and batch decisions keep exact source reasons and successful acknowledgement',async()=>{
 const d=createSupportDiagnostics('extension');let raw=null;
 const store={getItem:()=>raw,setItem:(_,v)=>{raw=v;},lock:async fn=>fn()};const q=new ManualSession(store,crypto,d);
 await q.import('0000000000007890/9087');const id=q.begin().id;store.setItem=()=>{throw Error(secret);};await assert.rejects(q.confirm(id,'1',true));
 assert(d.report().events.some(e=>e.code==='persistence'&&e.reason==='storage-write'));assert.equal(q.history.length,0);
 const conflict=new ManualSession(store,crypto,d);raw='private concurrent data';await assert.rejects(conflict.write([]));assert.equal(d.report().events.at(-1).reason,'history-conflict');
 delete store.lock;await assert.rejects(conflict.write([]));assert.equal(d.report().events.at(-1).reason,'storage-lock');
 const batch=new ForegroundBatch(d);assert(batch.setTarget(10));assert.equal(batch.start(false),false);assert.equal(d.report().events.at(-1).reason,'hidden');assert(batch.start(true));for(let i=0;i<10;i++){assert(batch.submitted());assert(batch.verified());}batch.stop();assert.equal(d.report().events.at(-1).reason,'target-reached');
 assert.equal(JSON.stringify(d.report()).includes(secret),false);assert.equal(validSupportReport(d.report()),true);
});
