// No input values, raw replies, errors or identifiers enter this memory-only ring.
const supportCodes=['import','select','fill','submit','response','save','skip','pause','cancel','resume','transfer','launcher','copy','prepare','preview','apply'];
const supportOutcomes=['started','completed','ok','failed','unavailable','waiting','timeout','rejected','observed','blocked','uncertain'];
const supportFlags=['online','available','busy','stopped','selected','transfer'];
const supportRuntimes=['wallet','extension','bookmarklet','popup','standalone'];
// Both packaging paths inject the single companion/version.json authority.
const supportRelease=typeof __GC_SUPPORT_RELEASE__==='undefined'?'source':__GC_SUPPORT_RELEASE__;
function supportObject(value,keys){return !!value&&Object.getPrototypeOf(value)===Object.prototype&&Object.keys(value).every(k=>keys.includes(k));}
function supportEvent(value){
 if(!supportObject(value,['code','outcome','elapsedMs'])||!supportCodes.includes(value.code)||!supportOutcomes.includes(value.outcome)||!Number.isInteger(value.elapsedMs)||value.elapsedMs<0||value.elapsedMs>3600000)return null;
 return {code:value.code,outcome:value.outcome,elapsedMs:value.elapsedMs};
}
function supportState(value){
 if(!supportObject(value,supportFlags))return {};
 const entries=Object.entries(value);if(!entries.every(([,v])=>typeof v==='boolean'))return {};
 return Object.fromEntries(entries);
}
export function createSupportDiagnostics(runtime,clock=()=>performance.now()){
 let events=[],origin,generation={};try{origin=clock();}catch{origin=0;}
 const now=()=>{try{return Math.max(0,Math.min(3600000,Math.round(clock()-origin)||0));}catch{return 0;}};
 return {
  record(code,outcome='ok'){try{const event=supportEvent({code,outcome,elapsedMs:now()});if(event)events=[...events.slice(-39),event];}catch{}},
  capture(){const captured=generation;return (code,outcome)=>{if(captured===generation)this.record(code,outcome);};},
  clear(){events=[];generation={};try{origin=clock();}catch{origin=0;}},
  report(state={},synthetic='not-run'){
   // Revalidate the whole nested structure at export; never spread caller data.
   return {schema:1,build:'H1',release:supportRelease,runtime:supportRuntimes.includes(runtime)?runtime:'wallet',
    evidence:'runtime',state:supportState(state),events:events.map(supportEvent).filter(Boolean),
    synthetic:['not-run','passed','failed'].includes(synthetic)?synthetic:'not-run',
    components:{otherRuntimes:'unavailable',aggregation:'independent-local-exports'}};
  },
 };
}
// Observes only fixed method names and completion. Arguments/results never reach
// the collector. Return values, errors, synchronous behavior and `this` survive.
export function observeSupportActions(target,diagnostics,actions){
 for(const [method,code] of Object.entries(actions)){
  if(!supportCodes.includes(code)||typeof target[method]!=='function')continue;
  const original=target[method];target[method]=function(...args){
   const record=diagnostics.capture();record(code,'started');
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
 try{return supportObject(report,['schema','build','release','runtime','evidence','state','events','synthetic','components'])&&
  report.schema===1&&report.build==='H1'&&report.release===supportRelease&&supportRuntimes.includes(report.runtime)&&report.evidence==='runtime'&&
  supportObject(report.state,supportFlags)&&Object.values(report.state).every(v=>typeof v==='boolean')&&
  Array.isArray(report.events)&&report.events.length<=40&&report.events.every(e=>supportEvent(e)!==null)&&
  ['not-run','passed','failed'].includes(report.synthetic)&&
  supportObject(report.components,['otherRuntimes','aggregation'])&&report.components.otherRuntimes==='unavailable'&&report.components.aggregation==='independent-local-exports';
 }catch{return false;}
}
