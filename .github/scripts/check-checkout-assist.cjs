'use strict';
// Synthetic safety contract fixtures. Native merchant acceptance is separate.
function checkCheckout(source){
  new Function(source);
  let n=0;
  const assert=(value,message)=>{if(!value)throw Error(message);n++;};
  const extract=(start,end)=>{const a=source.indexOf(start),b=source.indexOf(end,a);if(a<0||b<=a)throw Error('fixture contract missing: '+start);return source.slice(a,b);};
  const rules=new Function(extract('  function additionVerified','  function layoutPaste')+';return {additionVerified,safeRect};')();
  const a=rules.additionVerified;
  assert(a(['1111'],['1111','2222'],'2222'),'positive acknowledgement');
  assert(!a(['1111'],['2222'],'2222'),'lost existing card');
  assert(!a(['1111'],['1111','1111'],'1111'),'duplicate acknowledgement');
  assert(!a(null,['2222'],'2222'),'missing baseline');
  assert(!a(['1111'],['1111','2222','3333'],'2222'),'unrelated addition');
  const rect={left:10,top:10,right:50,bottom:50};
  assert(rules.safeRect(rect,[],100,100),'safe placement');
  assert(!rules.safeRect(rect,[{left:40,top:40,right:60,bottom:60}],100,100),'collision');
  assert(!rules.safeRect({...rect,left:-1},[],100,100),'viewport clipping');
  const form={},field={form},pin={form};
  const candidate={form,textContent:'Save card',visible:true,ready:true};
  const doc={querySelectorAll:s=>s==='form#single-form-add-payment'?doc.forms:doc.buttons,forms:[form],buttons:[candidate]};
  const exactSave=new Function('document','visible','actionable','SAVE',extract('  function exactSave','  pasteButton.onclick')+';return exactSave;')(doc,e=>e.visible,e=>e.ready,'synthetic-save');
  assert(exactSave(field,pin)===candidate,'exact native Save ownership');
  assert(exactSave(field,{form:{}})===null,'foreign PIN form');
  candidate.ready=false;assert(exactSave(field,pin)===null,'disabled Save');candidate.ready=true;
  candidate.textContent='Place order';assert(exactSave(field,pin)===null,'reject unrelated submission');candidate.textContent='Save card';
  doc.buttons=[candidate,{...candidate}];assert(exactSave(field,pin)===null,'ambiguous Save');doc.buttons=[candidate];
  doc.forms=[form,{}];assert(exactSave(field,pin)===null,'ambiguous form');doc.forms=[form];
  const allowed=source.match(/const allowed = new Set\([^\n]+/);
  if(!allowed)throw Error('diagnostic allowlist missing');
  const sanitize=new Function('get',allowed[0]+'\n'+extract('  const diagnosticKinds=','  function loadTimeline()')+';return sanitizeRecord;')((k,v)=>v);
  const now=Date.now(),record={kind:'CLICK',target:'CARD',code:'NATIVE',time:now,session:1,seq:1,op:1,n:0,ms:0,secret:'SYNTHETIC_PRIVATE_CANARY'};
  assert(!!sanitize(record,now),'valid diagnostic');
  assert(!JSON.stringify(sanitize(record,now)).includes('SYNTHETIC_PRIVATE_CANARY'),'private property removed');
  assert(sanitize({...record,code:'SYNTHETIC_PRIVATE_CANARY'},now)===null,'unknown code rejected');
  assert(sanitize({...record,target:'SYNTHETIC_PRIVATE_CANARY'},now)===null,'unknown target rejected');
  assert(sanitize({...record,time:now-604800001},now)===null,'expired diagnostic rejected');
  assert(sanitize({...record,time:now+1},now)===null,'future diagnostic rejected');
  assert(!/\b(?:requestSubmit|submit)\s*\(/.test(source),'direct form submission prohibited');
  assert(!/GM_xmlhttpRequest|@connect\s|navigator\.sendBeacon\s*\(/.test(source),'external credential transport prohibited');
  return n;
}
if(typeof module!=='undefined')module.exports={checkCheckout};
if(typeof require!=='undefined'&&require.main===module){
  const fs=require('node:fs');
  const source=fs.readFileSync('userscripts/checkout-assist/walmart-checkout-assist.user.js','utf8');
  console.log(checkCheckout(source)+' checkout safety fixtures passed');
}
