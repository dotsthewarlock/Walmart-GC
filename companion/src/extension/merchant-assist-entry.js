(()=>{
 const target='https://www.walmart.ca/en/account/giftcards/balance';
 if(window!==window.top||location.href!==target)return;
 const adapter=createMerchantFields(document,window);let active=null,expiry=null,expiredToken=null,unsettled=false;
 const RESPONSE_MS=30000,DIALOG_MS=5000,FORM_SETTLE_MS=1200;const cancelled=new Set();
 function reset(){active=null;clearTimeout(expiry);expiry=null;}
 function armResponse(){active.submitted=true;active.submitSeen=false;unsettled=true;active.until=Date.now()+RESPONSE_MS;clearTimeout(expiry);const token=active.token;expiry=setTimeout(()=>{expiredToken=token;reset();},RESPONSE_MS);}
 function submitButton(){const buttons=[...(adapter.form()?.querySelectorAll('button[type="submit"]')??[])].filter(b=>b.textContent.trim()==='Check Balance'&&adapter.visible(b)&&!b.disabled&&b.getAttribute('aria-disabled')!=='true');return buttons.length===1?buttons[0]:null;}
 function safeContext(){return location.href===target&&!document.hidden&&!document.getElementById('wmgc-helper-v01');}
 document.addEventListener('click',e=>{
   if(!e.isTrusted||!safeContext())return;
   const b=e.target.closest?.('button[type="submit"]');
   if(!b||!adapter.form()?.contains(b))return;
   if(!active){unsettled=true;return;}
   if(active.submitted||adapter.responsePresent()||!adapter.matches(active.number,active.pin)||b.textContent.trim()!=='Check Balance'){reset();return;}
   armResponse();
 },true);
 document.addEventListener('submit',e=>{if(e.target!==adapter.form())return;if(active?.submitted&&!active.submitSeen){active.submitSeen=true;return;}unsettled=true;reset();},true);
 document.addEventListener('input',e=>{if(e.isTrusted&&active&&adapter.fields().includes(e.target))reset();},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
 window.addEventListener('pagehide',reset);
 chrome.runtime.onMessage.addListener((m,s,reply)=>{
   if(s.id!==chrome.runtime.id||!['assist-fill','assist-read','assist-reset','assist-finish','assist-submit'].includes(m?.type))return false;
   if(m.type==='assist-reset'){if(typeof m.token==='string'){cancelled.add(m.token);setTimeout(()=>cancelled.delete(m.token),120000);}if(active?.token===m.token)reset();reply({ok:true});return false;}
   if(!safeContext()){reset();reply({ok:false,state:'unavailable',reason:document.hidden?'hidden':'context-denied'});return false;}
   if(m.type==='assist-fill'){
     reset();expiredToken=null;const {number,pin,token}=m;const hiddenResponses=adapter.responseSnapshot('hidden');
     // A cancelled/expired submitted attempt may still finish. Only a fresh
     // document can safely authorize another capture when its outcome is unknown.
     if(unsettled){reply({ok:false,state:'uncertain',reason:'unresolved-submission'});return false;}
     if(typeof token!=='string'||cancelled.has(token)||!/^[0-9a-f-]{36}$/.test(token)){reply({ok:false,state:'unavailable',reason:cancelled.has(token)?'cancelled-attempt':'invalid-token'});return false;}
     if(typeof number!=='string'||typeof pin!=='string'){reply({ok:false,state:'unavailable',reason:'invalid-input'});return false;}
     if(!adapter.fill(number,pin)){reply({ok:false,state:'unavailable',reason:adapter.fillReason()});return false;}
     // Ordinary input may clear a visible inline rejection. Retain hidden prior
     // signals and anything still present after filling; never dismiss merchant UI.
     const priorResponses=[...hiddenResponses,...adapter.responseSnapshot()];
     active={number,pin,token,priorResponses,submitted:false,until:Date.now()+120000};expiry=setTimeout(reset,120000);reply({ok:true});return false;
   }
   if(m.type==='assist-read'&&expiredToken===m.token){reply({ok:false,state:'timeout',reason:'response-timeout'});return false;}
   if(!active||active.token!==m.token||Date.now()>active.until){if(active?.token===m.token)reset();reply({ok:false,state:'unavailable',reason:'attempt-unavailable'});return false;}
   // A foreground session authorizes this single submission. Each token is single-use; the adapter never queues another request.
   if(m.type==='assist-submit'){
     const button=submitButton();
     const reason=active.submitted?'already-submitted':active.observed?'awaiting-save':!button?'submit-unavailable':adapter.responsePresent()?'existing-response':!adapter.matches(active.number,active.pin)?'credential-mismatch':null;
     if(reason){reply({ok:false,state:'unavailable',reason});return false;}
     armResponse();button.click();reply({ok:true});return false;
   }
   if(m.type==='assist-finish'){
     const saved=active;
     if(!saved.observed||saved.finishing){reply({ok:false,state:'unavailable',reason:'awaiting-save'});return false;}
     saved.finishing=true;
     if(!adapter.dismissSaved(saved.number,saved.pin,saved.observed.balance,saved.dialog)){reset();reply({ok:false,state:'blocked',reason:'dialog-conflict'});return false;}
     const until=Date.now()+DIALOG_MS;let readySince=null;
     function ready(){
       if(active!==saved||!safeContext()){reply({ok:false,state:'unavailable',reason:active!==saved?'attempt-unavailable':'context-denied'});return;}
       const ds=adapter.dialogs();const fs=adapter.fields();
       if(ds.some(d=>d!==saved.dialog)){reset();reply({ok:false,state:'blocked',reason:'dialog-conflict'});return;}
       if(!ds.length&&fs.every(f=>adapter.visible(f)&&!f.disabled&&!f.readOnly)){
         readySince??=Date.now();if(Date.now()-readySince>=FORM_SETTLE_MS){reset();reply({ok:true,state:'ready'});return;}
       }else readySince=null;
       if(Date.now()>=until){reset();reply({ok:false,state:'unavailable',reason:'form-not-ready'});return;}
       setTimeout(ready,80);
     }
     ready();return true;
   }
   if(active.observed){reply({ok:false,state:'awaiting-save',reason:'awaiting-save'});return false;}
   if(!active.submitted){if(adapter.responsePresent()){reset();reply({ok:false,state:'ambiguous',reason:'existing-response'});}else reply({ok:false,state:'waiting'});return false;}
   let result=adapter.read(active.number,active.pin);
   if(['observed','rejected'].includes(result.state)&&adapter.responseSnapshot('visible').some(text=>active.priorResponses.includes(text)))result={state:'ambiguous',reason:'existing-response'};
   if(result.state==='observed'){unsettled=false;clearTimeout(expiry);expiry=null;active.until=Date.now()+30000;active.observed=result;active.dialog=adapter.resultDialog();}
   else if(result.state==='rejected'){unsettled=false;reset();}
   else if(result.state!=='waiting')reset();
   reply({ok:result.state==='observed',...result,...(result.state==='waiting'?{submitted:true}:{})});return false;
 });
})();
