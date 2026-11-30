import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSupportDiagnostics,observeSupportActions,validSupportReport,copySupportReport} from '../../companion/src/core/support-diagnostics.js';
const secret='PRIVATE_CANARY_0000000000007890_pin_9087_account_sheet_ref_token_cookie_balance_987.65';
test('support collection drops private values, nested payloads and unknown fields; exports are bounded copies',()=>{
 let time=0;const d=createSupportDiagnostics('wallet',()=>time);
 d.record(secret,secret);d.record('import',{error:secret});
 for(let i=0;i<100;i++){time+=10;d.record('select','ok');}
 const r=d.report({online:false,busy:true});assert.equal(r.events.length,40);assert.equal(r.events[0].elapsedMs,610);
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
  {...good,events:Array(41).fill({code:'save',outcome:'ok',elapsedMs:0})},{...good,synthetic:{checks:secret}}];
 for(const r of bad){assert.equal(validSupportReport(r),false);await assert.rejects(copySupportReport(r,()=>assert.fail('copy must not run'),()=>assert.fail('download must not run')));}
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
