// No input values, raw replies, errors or identifiers enter this memory-only ring.
const supportCodes=['import','select','fill','submit','response','save','skip','pause','cancel','resume','transfer','launcher','copy','prepare','preview','apply','guard','persistence','queue','batch','lifecycle','recovery'];
const supportOutcomes=['started','completed','ok','failed','unavailable','waiting','timeout','rejected','observed','blocked','uncertain','ready','ambiguous','mismatch','awaiting-save'];
const supportReasons=['none','unknown','missing-form','missing-field','field-unavailable','existing-dialog','existing-response','unresolved-submission','credential-mismatch','context-denied','messaging-unavailable','invalid-input','invalid-token','cancelled-attempt','attempt-unavailable','submit-unavailable','already-submitted','response-ambiguous','response-mismatch','merchant-rejection','merchant-denial','response-timeout','awaiting-save','dialog-conflict','form-not-ready','busy','stopped','storage-unavailable','storage-read','storage-write','storage-lock','history-conflict','selection-unavailable','reference-conflict','context-changed','request-unavailable','transfer-active','transfer-unconfirmed','transfer-invalid','no-results','preview-changed','clipboard-unavailable','hidden','capture-expired','target-reached','queue-exhausted','concealed','pagehide','reopened','reset','cleared','ended','fallback','routing-denied','navigation-unavailable','release-unavailable'];
const supportLimit=256,supportBytes=65536,supportCount=65535;
const supportFailure=e=>['failed','unavailable','timeout','rejected','blocked','uncertain','ambiguous','mismatch'].includes(e.outcome);
const supportFlags=['online','available','busy','stopped','selected','transfer'];
const supportRuntimes=['wallet','extension','bookmarklet','popup','standalone'];
// Both packaging paths inject the single companion/version.json authority.
const supportRelease=typeof __GC_SUPPORT_RELEASE__==='undefined'?'source':__GC_SUPPORT_RELEASE__;
function supportObject(value,keys){return !!value&&Object.getPrototypeOf(value)===Object.prototype&&Object.getOwnPropertySymbols(value).length===0&&Object.getOwnPropertyNames(value).every(k=>keys.includes(k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(value,k),'value'));}
function supportArray(value,limit,validate){return Array.isArray(value)&&Object.getPrototypeOf(value)===Array.prototype&&value.length<=limit&&Object.getOwnPropertySymbols(value).length===0&&Object.getOwnPropertyNames(value).length===value.length+1&&Array.from({length:value.length},(_,i)=>Object.getOwnPropertyDescriptor(value,String(i))).every(d=>d&&Object.hasOwn(d,'value')&&validate(d.value));}
function supportEvent(value){
 if(!supportObject(value,['code','outcome','reason','elapsedMs','lastElapsedMs','repeat'])||!supportCodes.includes(value.code)||!supportOutcomes.includes(value.outcome)||!supportReasons.includes(value.reason)||!Number.isInteger(value.elapsedMs)||value.elapsedMs<0||value.elapsedMs>3600000||!Number.isInteger(value.lastElapsedMs)||value.lastElapsedMs<value.elapsedMs||value.lastElapsedMs>3600000||!Number.isInteger(value.repeat)||value.repeat<1||value.repeat>supportCount)return null;
 return {code:value.code,outcome:value.outcome,reason:value.reason,elapsedMs:value.elapsedMs,lastElapsedMs:value.lastElapsedMs,repeat:value.repeat};
}
const supportSize=report=>new TextEncoder().encode(JSON.stringify(report,null,2)).byteLength;
const supportSame=(a,b)=>a.code===b.code&&a.outcome===b.outcome&&a.reason===b.reason;
export function noteSupport(diagnostics,code,outcome,reason='none'){try{diagnostics?.record(code,outcome,reason);}catch{}}
export const knownSupportReason=value=>supportReasons.includes(value)?value:'unknown';
function supportState(value){
 if(!supportObject(value,supportFlags))return {};
 const entries=Object.entries(value);if(!entries.every(([,v])=>typeof v==='boolean'))return {};
 return Object.fromEntries(entries);
}
export function createSupportDiagnostics(runtime,clock=()=>performance.now()){
 let events=[],failures=[],overflow=false,summaryOverflow=false,counterSaturated=false,origin,generation={};try{origin=clock();}catch{origin=0;}
 const now=()=>{try{return Math.max(0,Math.min(3600000,Math.round(clock()-origin)||0));}catch{return 0;}};
 return {
  record(code,outcome='ok',reason='none'){try{
   const elapsedMs=Math.max(now(),events.at(-1)?.lastElapsedMs??0),event=supportEvent({code,outcome,reason,elapsedMs,lastElapsedMs:elapsedMs,repeat:1});if(!event)return;
   const aggregate=entry=>{entry.lastElapsedMs=elapsedMs;if(entry.repeat<supportCount)entry.repeat++;else counterSaturated=true;};
   if(supportFailure(event)){
    const prior=failures.find(e=>supportSame(e,event));if(prior)aggregate(prior);
    else if(failures.length<16)failures.push({...event});else summaryOverflow=true;
   }
   const last=events.at(-1);
   if(last&&supportSame(last,event))aggregate(last);
   else {events.push(event);if(events.length>supportLimit){
    // Pin the first significant failure in chronological position, then keep
    // the latest evidence. Summaries are bounded fixed-code aggregates only.
    const first=failures[0];events.splice(first&&events[0].elapsedMs===first.elapsedMs&&supportSame(events[0],first)?1:0,1);overflow=true;
   }}
  }catch{}},
  capture(){const captured=generation;return (code,outcome,reason)=>{if(captured===generation)this.record(code,outcome,reason);};},
  clear(){events=[];failures=[];overflow=false;summaryOverflow=false;counterSaturated=false;generation={};try{origin=clock();}catch{origin=0;}},
  report(state={},synthetic='not-run'){
   // Revalidate the whole nested structure at export; never spread caller data.
   const report={schema:2,build:'H1.1',release:supportRelease,runtime:supportRuntimes.includes(runtime)?runtime:'wallet',
    evidence:'runtime',state:supportState(state),events:events.map(supportEvent).filter(Boolean),
    failures:failures.map(supportEvent).filter(Boolean),overflow,summaryOverflow,counterSaturated,
    synthetic:['not-run','passed','failed'].includes(synthetic)?synthetic:'not-run',
    components:{otherRuntimes:'unavailable',aggregation:'independent-local-exports'}};
   // Pretty-printed UTF-8 is the largest supported serialization. Keep the
   // first failure and recent chronology if a future enum grows the report.
   while(supportSize(report)>supportBytes&&report.events.length>1){report.events.splice(report.failures.length&&supportSame(report.events[0],report.failures[0])?1:0,1);report.overflow=true;}
   return report;
  },
 };
}
// Observes only fixed method names and completion. Arguments/results never reach
// the collector. Return values, errors, synchronous behavior and `this` survive.
export function observeSupportActions(target,diagnostics,actions){
 for(const [method,code] of Object.entries(actions)){
  if(!supportCodes.includes(code)||typeof target[method]!=='function')continue;
  const original=target[method];target[method]=function(...args){
   let record=()=>{};try{const captured=diagnostics.capture();record=(...values)=>{try{captured(...values);}catch{}};}catch{}record(code,'started');
   try{const result=original.apply(this,args);
    if(result&&typeof result.then==='function')return result.then(value=>{record(code,'completed');return value;},error=>{record(code,'failed');throw error;});
    record(code,'completed');return result;
   }catch(error){record(code,'failed');throw error;}
  };
 }
 return target;
}
export async function copySupportReport(report,copy,download){
 if(!validSupportReport(report))throw Error('Invalid support report');
 const text=JSON.stringify(report,null,2);
 try{if(await copy(text)!==false)return 'copied';}catch{}
 // Explicit copy action may fall back to the existing local download facility.
 try{download(text);return 'downloaded';}catch{return 'unavailable';}
}
export function validSupportReport(report){
 try{return supportObject(report,['schema','build','release','runtime','evidence','state','events','failures','overflow','summaryOverflow','counterSaturated','synthetic','components'])&&
  report.schema===2&&report.build==='H1.1'&&report.release===supportRelease&&supportRuntimes.includes(report.runtime)&&report.evidence==='runtime'&&
  supportObject(report.state,supportFlags)&&Object.values(report.state).every(v=>typeof v==='boolean')&&
  supportArray(report.events,supportLimit,e=>supportEvent(e)!==null)&&report.events.every((e,i)=>!i||e.elapsedMs>=report.events[i-1].lastElapsedMs)&&
  supportArray(report.failures,16,e=>supportEvent(e)!==null&&supportFailure(e))&&
  ['overflow','summaryOverflow','counterSaturated'].every(k=>typeof report[k]==='boolean')&&
  ['not-run','passed','failed'].includes(report.synthetic)&&
  supportObject(report.components,['otherRuntimes','aggregation'])&&report.components.otherRuntimes==='unavailable'&&report.components.aggregation==='independent-local-exports'&&supportSize(report)<=supportBytes;
 }catch{return false;}
}
