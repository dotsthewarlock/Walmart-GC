import {ForegroundBatch,batchDelay} from './batch-policy.js';
import {runManualAcceptance} from './manual-acceptance.js';
import {ManualSession,MANUAL_KEY,reviewProgress} from './manual-session.js';
import {formatWireResults,parseWireRequest,validRef} from './wire.js';
import {createSupportDiagnostics,observeSupportActions,copySupportReport,noteSupport,knownSupportReason} from './support-diagnostics.js';
const uiRoot=document,companionRuntime=globalThis.chrome?.runtime,bookmarkletMode=false;
const $=id=>uiRoot.getElementById(id);let panel='',minimized=false;
const store={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v),lock:fn=>{if(!navigator.locks)throw Error('Storage lock unavailable');return navigator.locks.request(MANUAL_KEY,fn);}};
const support=createSupportDiagnostics(bookmarkletMode?'bookmarklet':location.protocol==='chrome-extension:'?'extension':'standalone');
const note=(code,outcome,reason)=>noteSupport(support,code,outcome,reason);
const q=observeSupportActions(new ManualSession(store,globalThis.crypto,support),support,{import:'import',begin:'select',confirm:'save',skip:'skip',pause:'pause',cancel:'cancel',reset:'resume',stop:'cancel',clear:'queue',clearResults:'recovery',discardObservation:'recovery',restoreOriginal:'recovery'});
async function supportMessage(message){
 const code=({'assist-fill':'fill','assist-submit':'submit','assist-finish':'response','assist-reset':'cancel','wallet-transfer-take':'transfer','wallet-transfer-return':'transfer','wallet-transfer-cancel':'cancel','open-checker':'launcher'})[message.type];
 if(code)note(code,'started');
 try{const reply=await companionRuntime.sendMessage(message);
  if(code)note(code,reply?.ok?'ok':reply?.state??'unavailable',reply?.ok?'none':knownSupportReason(reply?.reason));
  // Observe only terminal classifications from existing reads, never add polling.
  if(message.type==='assist-read')note('response',reply?.state??'unavailable',reply?.reason===undefined?(reply?.state?'none':'unknown'):knownSupportReason(reply.reason));
  return reply;
 }catch(error){note(code??'response','failed','messaging-unavailable');throw error;}
}
let walletTransfer=null,walletAction=null;
const directWallet=location.protocol==='chrome-extension:'&&window.parent!==window&&!!companionRuntime?.id;
async function walletMessage(message){
 let timer;
 try{return await Promise.race([supportMessage(message),new Promise((_,reject)=>{timer=setTimeout(()=>{note('transfer','timeout','transfer-unconfirmed');reject(Error('Transfer interrupted. End it in Wallet and use saved requests or TSV fallback.'));},5000);})]);}
 finally{clearTimeout(timer);}
}
function releaseWallet(transfer=walletTransfer){
 if(transfer===walletTransfer){walletTransfer=null;walletAction=null;}
 if(transfer)note('recovery','ready','ended');
 if(transfer)void walletMessage({type:'wallet-transfer-cancel',version:1,sessionId:transfer.sessionId}).catch(()=>{});
}
$('receiveWallet').hidden=!directWallet;$('returnWallet').hidden=!directWallet;$('endWallet').hidden=!directWallet;
$('endWallet').onclick=e=>{
 if(!e.isTrusted||!directWallet||q.busy||(!walletTransfer&&!walletAction))return;
 releaseWallet();say('Wallet transfer ended. Queue and saved observations retained. End the old transfer in Wallet, then explicitly send saved requests again or use TSV fallback.');render();
};
$('receiveWallet').onclick=async e=>{
 if(!e.isTrusted||document.hidden||!directWallet||walletAction||walletTransfer||q.busy||q.issue||q.stopped||q.active!==null||batch.running)return;
 const action={};walletAction=action;render();let received=null;
 try{
  const r=await walletMessage({type:'wallet-transfer-take',version:1});
  if(!r?.ok||r.version!==1||!validRef(r.sessionId)){note('transfer','rejected','transfer-invalid');throw Error('No Wallet transfer available. End the old transfer in Wallet, then explicitly send saved requests again, or use paste fallback.');}
  received={sessionId:r.sessionId,refs:new Set()};
  received.refs=new Set(parseWireRequest(r.packet).map(row=>row.ref));
  if(walletAction!==action||document.hidden){releaseWallet(received);return;}
  await q.import(r.packet);
  if(walletAction!==action||q.stopped){releaseWallet(received);return;}
  walletTransfer=received;note('transfer','ready');
  say('Wallet cards received. Existing queue and saved observations retained. Choose a target and explicitly start checking.');show('',true);
 }catch(e){if(received)releaseWallet(received);if(walletAction===action)say(e.message+' Saved requests and observations remain available for TSV recovery.');}
 finally{if(walletAction===action)walletAction=null;render();}
};
$('returnWallet').onclick=async e=>{
 if(!e.isTrusted||document.hidden||!directWallet||walletAction||q.busy||!walletTransfer||q.stopped)return;
 const transfer=walletTransfer,action={};walletAction=action;render();
 try{
  const results=q.history.filter(r=>transfer.refs.has(r.walletRef)).map(r=>({ref:r.walletRef,balanceCAD:r.balance,checkedAt:r.checkedAt}));
  if(!results.length){note('transfer','waiting','no-results');throw Error('No verified Wallet observations to return.');}
  const packet=formatWireResults(results);
  const r=await walletMessage({type:'wallet-transfer-return',version:1,sessionId:transfer.sessionId,packet});
  if(walletAction!==action||walletTransfer!==transfer)return;
  if(!r?.ok||r.version!==1||r.sessionId!==transfer.sessionId){note('transfer','rejected','transfer-invalid');throw Error('Transfer interrupted or expired. End transfer in Wallet and copy Wallet results for TSV fallback.');}
  note('transfer','ok');say('Results returned. In Wallet choose Receive Companion results, review, then Apply.');
 }catch(e){if(walletAction===action&&walletTransfer===transfer)say(e.message);}
 finally{if(walletAction===action)walletAction=null;render();}
};
const assisted=bookmarkletMode||(location.protocol==='chrome-extension:'&&window.parent!==window&&!!companionRuntime?.id);let assistToken=null,assistTimer=null,assistBusy=false,checkReady=false,inFlight=false;
if(assisted)$('queuePanel').append($('supportTools'));
const batch=new ForegroundBatch(support);let autoTimer=null;
let lastPanelState=null;
function notifyPanel(){if(!assisted||window.parent===window)return;const open=!!panel&&!minimized;if(open===lastPanelState)return;lastPanelState=open;window.parent.postMessage({type:"gc-overlay-panel",open},"https://www.walmart.ca");}
function stopAuto(){clearTimeout(autoTimer);autoTimer=null;batch.stop();}
function confirmAction(title,message){const d=$('confirmDialog'),previous=uiRoot.activeElement||document.activeElement;return new Promise(resolve=>{if(d.open){resolve(false);return;}d.querySelector('#confirmTitle').textContent=title;d.querySelector('#confirmMessage').textContent=message;d.returnValue='cancel';d.addEventListener('close',()=>{previous?.focus();resolve(d.returnValue==='confirm');},{once:true});d.showModal();d.querySelector('[value=cancel]').focus();});}
const say=s=>{$('status').textContent=s;$('status').title=s;};
function endAssist(stopBatch=true){if(stopBatch)stopAuto();clearTimeout(assistTimer);assistTimer=null;const token=assistToken;assistToken=null;assistBusy=false;checkReady=false;inFlight=false;if(assisted&&token)void supportMessage({type:'assist-reset',token}).catch(()=>{});}
async function fillMerchant(){if(!assisted||assistBusy||q.issue||q.stopped||q.active===null){note('guard','blocked',!assisted?'context-denied':assistBusy?'busy':q.issue?'storage-unavailable':q.stopped?'stopped':'selection-unavailable');return;}const active=q.active,r=q.rows.find(x=>x.id===active);if(!r){note('guard','blocked','selection-unavailable');return;}endAssist(false);assistBusy=true;const token=crypto.randomUUID();assistToken=token;render();
 try{const response=await supportMessage({type:'assist-fill',number:r.cardNumber,pin:r.pin,token});if(assistToken!==token||q.active!==active||q.stopped)return;if(!response?.ok){endAssist();say(response?.state==='uncertain'?'A previous submission may still respond. Keep this queue for manual review, or reload the checker and explicitly reimport before assisted checking.':'Form unavailable. Close Walmart dialogs, then retry Fill.');return;}checkReady=true;say(batch.running?'Card filled. Preparing check.':'Card filled. Check balance when ready.');const until=Date.now()+150000;
 const poll=async()=>{if(assistToken!==token||q.active!==active||q.stopped)return;if(document.hidden||Date.now()>until){note('lifecycle','blocked',document.hidden?'hidden':'capture-expired');endAssist();say('Capture stopped. Verify manually or refill.');render();return;}let reply;try{reply=await supportMessage({type:'assist-read',token});}catch{reply={state:'unavailable'};}if(assistToken!==token||q.active!==active||q.stopped)return;
 if(reply?.state==='timeout'){endAssist();say('No matching response within 30 seconds. Inspect Walmart; no automatic retry. Keep this queue for manual review, or reload and explicitly reimport before assisted checking.');render();return;}
 if(reply?.state==='rejected'){endAssist();say('Walmart reports the gift card number and PIN do not match. Selected card retained; no balance saved. Inspect or open Queue to skip this card, then explicitly start the remaining batch.');render();return;}
 if(reply?.state==='observed'&&typeof reply.balance==='string'&&/^\d+\.\d{2}$/.test(reply.balance)){
   if(batch.running&&checkReady&&!batch.submitted()){endAssist();render();return;}clearTimeout(autoTimer);autoTimer=null;checkReady=false;assistBusy=true;try{const save=q.confirm(active,reply.balance,true);render();await save;if(batch.running)batch.verified();
     if(assistToken!==token||q.stopped)return;
     clearFields();
     if(!q.rows.some(r=>r.state==='pending')){note('queue','completed','queue-exhausted');const completedBatch=batch.running;if(completedBatch)stopAuto();endAssist();say('Review complete. Results ready to copy.');show('results',true);if(completedBatch)await copyBatchResults();return;}
     say('Balance saved. Preparing next card.');render();
     const ready=await supportMessage({type:'assist-finish',token});
     if(assistToken!==token||q.stopped)return;
     endAssist(false);
     if(!ready?.ok){note('recovery','waiting',knownSupportReason(ready?.reason));stopAuto();say('Balance saved. Close the Walmart dialog, then select next card.');return;}
     if(!batch.running){q.pause();say('Balance saved. Explicitly select the next card when ready.');return;}
     if(batch.running&&batch.count>=batch.segmentLimit){stopAuto();say('Target reached. Results ready to copy.');await copyBatchResults();return;}
     const next=q.begin();$('number').value=next.cardNumber;$('pin').value=next.pin;
     await fillMerchant();
   }catch(e){if(assistToken===token)endAssist();say(e.message||'Unable to prepare next card.');}finally{render();}return;}

 if(reply?.state==='waiting'){if(reply.submitted&&checkReady){if(batch.running){clearTimeout(autoTimer);autoTimer=null;if(!batch.submitted()){endAssist();render();return;}}checkReady=false;inFlight=true;render();}assistTimer=setTimeout(poll,600);return;}
 endAssist();say(reply?.state==='blocked'?'Merchant challenge or denial. Review stopped; do not bypass it. Nothing saved.':'Response could not be matched safely. Inspect Walmart; nothing saved. If a check was interrupted, reload the checker before refilling.');render();};assistTimer=setTimeout(poll,600);if(batch.running){const generation=batch.generation;autoTimer=setTimeout(()=>{autoTimer=null;if(generation===batch.generation&&batch.canSubmit(!document.hidden))submitCard(true);},batch.count?batchDelay(batch.count):0);}
 }catch{if(assistToken===token){endAssist();say('Form unavailable. Use manual review.');}}finally{if(assistToken===token)assistBusy=false;render();}}
document.addEventListener('gc-review-concealed',()=>{note('lifecycle','ok','concealed');if(assistToken){endAssist();if(!q.busy){q.pause();clearFields();}say('Capture paused. Select next card when ready.');render();}});
$('checkCard').hidden=!assisted;
async function submitCard(automatic=false){if(!checkReady||!assistToken||assistBusy||q.stopped||document.hidden||(automatic&&!batch.canSubmit(true))){note('guard','blocked',document.hidden?'hidden':q.stopped?'stopped':assistBusy?'busy':'attempt-unavailable');return;}if(batch.running&&!batch.submitted()){endAssist();render();return;}clearTimeout(autoTimer);autoTimer=null;const token=assistToken;checkReady=false;inFlight=true;render();try{const r=await supportMessage({type:'assist-submit',token});if(assistToken!==token)return;if(!r?.ok){endAssist();say('Check unavailable. Inspect Walmart before refilling.');}else say('Checking balance. Waiting up to 30 seconds.');}catch{if(assistToken===token){endAssist();say('Check status unknown. Inspect Walmart; no automatic retry.');}}finally{render();}}
$('checkCard').onclick=e=>{if(e.isTrusted&&!batch.running)submitCard();};
$('autoProceed').onchange=e=>{if(!e.isTrusted)return;batch.setTarget(Number(e.target.value));if(!batch.enabled){endAssist();if(!q.busy)q.pause();clearFields();say('Auto proceed disabled. Select next card when ready.');}render();};
$('autoOption').hidden=!assisted;if(assisted){$('queuePanel').append($('current'),$('denied'));$('current').prepend($('fillCard'));uiRoot.querySelector('.dockControls').prepend($('checkCard'));}
$('fillCard').hidden=!assisted;$('fillCard').onclick=e=>{if(e.isTrusted&&!batch.running)fillMerchant();};if(assisted){$('start').textContent='Fill next card';$('manualFallback').open=false;}else $('manualFallback').querySelector('summary').hidden=true;
function conceal(){for(const id of ['number','pin'])$(id).type='password';$('reveal').textContent='Show credentials';}
function clearFields(){conceal();for(const id of ['number','pin','amount'])$(id).value='';$('confirmed').checked=false;}
function wipe(){endAssist();clearFields();}
function countsPlaceholder(){return q.rows.some(r=>r.state==='pending')?'Ready to check':q.rows.length?'Review finished':'Paste card/PIN, CSV or TSV.';}
function render(){const active=q.rows.find(r=>r.id===q.active);$('current').hidden=!active;$('selectedSummary').textContent=active?'Card ending '+active.last4:countsPlaceholder();$('selectedHeading').textContent=active?'Selected card · •••• '+active.last4:'Selected card';$('checkCard').disabled=batch.running||!checkReady||assistBusy||q.busy||!active||q.stopped;$('fillCard').disabled=batch.running||inFlight||assistBusy||q.busy||q.issue||!active||q.stopped;const counts=reviewProgress(q.rows);$('reviewProgress').max=Math.max(1,counts.total);$('reviewProgress').value=counts.reviewed;$('progress').textContent=counts.total?`${counts.verified}/${counts.total} completed${counts.skipped?' · '+counts.skipped+' skipped':''} · ${q.stopped?'stopped':q.issue?'storage error':batch.running?'batch '+batch.count+'/'+batch.segmentLimit+' · target '+batch.completed+'/'+batch.target:active?'awaiting observation':counts.pending?'ready':'review finished'}`:(q.stopped?'Stopped · saved results retained':q.issue?'Storage unavailable':'No cards imported');$('reviewProgress').setAttribute('aria-valuetext',`${counts.reviewed} of ${counts.total} reviewed; ${counts.verified} verified; ${counts.skipped} skipped`);for(const id of ['start','import','clear','skip','restore','restoreLegacy'])$(id).disabled=batch.running||q.busy||assistBusy||q.issue||q.stopped||!!active;$('start').disabled||=batch.running||!q.rows.some(r=>r.state==='pending');$('start').textContent=assisted?(batch.enabled?'Start batch':'Fill next card'):'Select next card';$('autoProceed').disabled=q.busy||q.stopped||batch.running||!!active;$('pause').disabled=q.busy||(!active&&!assistBusy&&!batch.running);$('abort').disabled=q.busy||q.stopped;$('denied').disabled=q.stopped;$('save').disabled=batch.running||q.busy||q.issue||q.stopped||!active||!$('confirmed').checked;$('wallet').disabled=!q.history.some(r=>r.walletRef);$('legacy').disabled=!q.rows.length&&!q.history.length;$('exportHistory').disabled=q.busy||!q.history.length;$('clearResults').disabled=batch.running||q.busy||q.issue||q.stopped||!!active||!q.history.length;$('discardLast').disabled=q.busy||q.issue||q.stopped||!!active||batch.running||!lastDiscardable();
 $('skip').disabled=batch.running||q.busy||assistBusy||inFlight||q.issue||q.stopped||!q.rows.some(r=>r.state==='pending');$('skip').textContent=active?'Skip selected card':'Skip next card';
 $('queueTab').textContent='Queue ('+counts.pending+')';$('resultsTab').textContent='Results ('+q.history.length+')';$('selectedHeading').textContent=active?'Card ending '+active.last4:'Ready';$('batchHint').textContent=batch.enabled?'1.4 s between checks':'One check at a time';
 if(assisted){$('start').hidden=batch.running||!!active&&!batch.enabled;$('checkCard').hidden=!active||batch.running;$('start').classList.toggle('primary-wide',!batch.running);if(!counts.total&&!q.stopped&&!q.issue&&!q.busy){$('start').textContent='Add cards';$('start').disabled=false;}$('pause').hidden=!active&&!batch.running;$('abort').hidden=!batch.running&&!active; $('fillCard').hidden=!active||batch.running; $('denied').hidden=!active&&!batch.running; }
 if(assisted&&batch.enabled&&active&&!batch.running)$('start').disabled=q.busy||assistBusy||q.issue||q.stopped;
 $('endBatch').hidden=!batch.enabled;$('endBatch').disabled=q.busy||q.stopped;
 $('resetSession').disabled=q.busy||q.issue;
 $('receiveWallet').disabled=!!walletAction||!!walletTransfer||q.busy||q.issue||q.stopped||q.active!==null||batch.running;
 $('endWallet').disabled=q.busy||(!walletTransfer&&!walletAction);
 $('returnWallet').disabled=!!walletAction||q.busy||q.stopped||!walletTransfer||!q.history.some(row=>walletTransfer.refs.has(row.walletRef));
 if(walletAction)for(const id of ['start','import','clear','skip','restore','restoreLegacy','fillCard','checkCard','save','clearResults','discardLast','autoProceed'])$(id).disabled=true;
 const item=(r,t)=>{const e=document.createElement('div');e.className='queue-row';const a=document.createElement('span'),b=document.createElement('strong');a.textContent='•••• '+r.last4;b.textContent=t;e.append(a,b);return e;};$('rows').replaceChildren(...q.rows.map(r=>{const row=item(r,r.state);if(r.state==='pending'){const select=document.createElement('button');select.type='button';select.className='secondary';select.textContent='Select';select.setAttribute('aria-label','Select card ending '+r.last4);select.disabled=q.busy||q.issue||q.stopped||q.active!==null||assistBusy||batch.running||batch.enabled;select.onclick=e=>{if(e.isTrusted)beginSelection(r.id);};row.append(select);}return row;}));$('history').replaceChildren(...q.history.map(r=>item(r,'$'+r.balance)));}
function show(name,force=false){panel=force?name:panel===name?'':name;$('panel').hidden=!panel||minimized;for(const k of ['queue','results']){$(k+'Panel').hidden=panel!==k;$(k+'Tab').setAttribute('aria-expanded',String(panel===k&&!minimized));}notifyPanel();if(panel!=='results'){$('output').value='';$('output').hidden=true;}}
$('drawerClose').onclick=()=>show('',true);$('queueTab').onclick=()=>show('queue');$('resultsTab').onclick=()=>show('results');$('minimize').onclick=()=>{minimized=!minimized;conceal();if(minimized)document.dispatchEvent(new Event('gc-review-concealed'));$('minimize').textContent=minimized?'+':'−';$('minimize').setAttribute('aria-expanded',String(!minimized));$('dockBody').hidden=minimized;$('panel').hidden=minimized||!panel;$('close').hidden=!minimized;for(const k of ['queue','results'])$(k+'Tab').disabled=minimized;notifyPanel();};
function stop(){releaseWallet();q.stop();wipe();$('input').value='';say('Security stop. Pending credentials discarded. Saved observations retained. Use Reset session after resolving the challenge; no bypass or automatic retry.');render();}
$('close').onclick=()=>{note('lifecycle','ok','concealed');conceal();document.dispatchEvent(new Event('gc-review-concealed'));if(bookmarkletMode){uiRoot.host.hidden=true;uiRoot.host.style.setProperty('display','none');}else uiRoot.querySelector('.dock').hidden=true;};
if(bookmarkletMode)uiRoot.host.addEventListener('gc-companion-reopen',()=>{note('lifecycle','ready','reopened');uiRoot.host.hidden=false;uiRoot.host.style.setProperty('display','block');if(minimized)$('minimize').onclick();});
$('import').onclick=async()=>{const input=$('input'),raw=input.value;input.value='';try{const p=q.import(raw);render();const r=await p;say(`${r.added} added · ${r.linked} linked · ${r.duplicates} duplicate · ${r.historical} history · ${r.rejected} rejected`);if(r.added||r.linked)show('',true);}catch(e){say(e.message);}finally{render();}};
function beginSelection(id=null){if(document.hidden||walletAction||q.busy||q.issue||q.stopped){note('guard','blocked',document.hidden?'hidden':q.issue?'storage-unavailable':q.stopped?'stopped':'busy');return;}try{wipe();const r=id===null&&q.active!==null?q.rows.find(r=>r.id===q.active&&r.state==='pending'):q.begin(id);if(!r)throw Error('No pending card selected');if(assisted&&batch.enabled&&!batch.start(!document.hidden)){q.pause();render();return;}$('number').value=r.cardNumber;$('pin').value=r.pin;show('',true);if(assisted)fillMerchant();else say('Copy fields one at a time; check on Walmart.');}catch(e){say(e.message);}render();}
$('start').onclick=e=>{if(!e.isTrusted||document.hidden)return;if(assisted&&!q.rows.some(r=>r.state==='pending')&&!q.stopped&&!q.issue){show('queue',true);$('input').focus();return;}beginSelection();};$('reveal').onclick=()=>{const visible=$('number').type==='password';for(const id of ['number','pin'])$(id).type=visible?'text':'password';$('reveal').textContent=visible?'Hide credentials':'Show credentials';};document.addEventListener('visibilitychange',()=>{if(document.hidden){note('lifecycle','blocked','hidden');conceal();endAssist();if(!q.busy){q.pause();clearFields();}say('Tab hidden. Review paused.');render();}});
// Clipboard writes are individual trusted user actions, never merchant DOM access.
async function writeClipboard(kind,text){
 note('copy','started');try{
 if(assisted){const reply=await companionRuntime.sendMessage({type:'clipboard-copy',kind,text});if(!reply?.ok)throw Error('Clipboard unavailable');return;}
 if(window.parent!==window||!navigator.clipboard?.writeText)throw Error('Clipboard unavailable');await navigator.clipboard.writeText(text);
 }catch(error){note('copy','failed','clipboard-unavailable');throw error;}finally{note('copy','completed');}
}
async function copyBatchResults(){if(!$('autoCopy').checked||!q.history.some(r=>r.walletRef))return;let packet;try{packet=q.walletResults();}catch{say('Verified results could not be prepared.');return;}try{await writeClipboard('wallet',packet);say('Wallet results copied.');}catch{show('results',true);const field=$('output');field.value=packet;field.hidden=false;field.focus();field.select();say('Clipboard unavailable. Press Ctrl+C to copy selected results.');}}
async function copyField(event,id,label){if(!event.isTrusted||q.stopped||q.busy||q.active===null)return;const input=$(id),value=input.value,active=q.active;if(!value)return;try{await writeClipboard(id,value);if(q.active===active&&!q.stopped)say(label+' copied. Paste on Walmart; clear clipboard history after use.');}catch{if(q.active!==active||q.stopped)return;input.type='text';input.focus();input.select();$('reveal').textContent='Hide credentials';say('Clipboard unavailable. Press Ctrl+C to copy selected '+label.toLowerCase()+'.');}}
$('copyNumber').onclick=e=>copyField(e,'number','Card number');$('copyPin').onclick=e=>copyField(e,'pin','PIN');
$('confirmed').onchange=render;$('save').onclick=async()=>{if(batch.running)return;try{const p=q.confirm(q.active,$('amount').value,$('confirmed').checked);render();await p;wipe();say('Observation saved. Select next card when ready.');}catch(e){say(e.message);}finally{render();}};
$('pause').onclick=()=>{if(q.busy)return;note('pause','ok');endAssist();conceal();say('Paused on the selected card. Refill deliberately when ready; pending cards and results retained.');render();};
$('manualFallback').querySelector('summary').onclick=e=>{
 if(!e.isTrusted||!assisted||$('manualFallback').open)return;
 if(q.busy){e.preventDefault();return;}
 endAssist();say('Manual fallback selected. Capture and batch paused; confirm only the balance you actually observed. Interrupted submissions still require checker reload before assisted capture.');render();
};
$('abort').textContent='Cancel check';
$('abort').onclick=()=>{try{q.cancel();wipe();say('Check cancelled. Pending cards and saved results retained. An interrupted submission requires checker reload before assisted capture.');}catch(e){say(e.message);}render();};
$('endBatch').onclick=()=>{if(q.busy)return;q.cancel();wipe();batch.setTarget(0);$('autoProceed').value='0';say('Batch ended. Pending cards and results retained.');render();};
$('resetSession').onclick=async()=>{if(q.busy||q.issue||!await confirmAction('Reset session?','All queued credentials will be discarded. Saved results remain. Submitted uncertainty still requires checker reload.')||q.busy||q.issue)return;releaseWallet();wipe();q.reset();batch.setTarget(0);$('autoProceed').value='0';$('input').value='';$('output').value='';say('Session reset. Import cards deliberately; nothing starts automatically.');render();};
$('denied').onclick=async()=>{endAssist();conceal();render();if(await confirmAction('Security stop?','Pending credentials will be discarded. Saved results remain. Resolve the challenge before resetting; no bypass or automatic retry.'))stop();else say('Capture paused. Pending cards and results retained.');render();};
$('skip').onclick=()=>{if(batch.running||assistBusy||inFlight)return;try{endAssist();q.skip();clearFields();say('Selected pending card skipped. Explicitly start when ready.');}catch(e){say(e.message);}render();};$('clear').onclick=async()=>{if(!batch.running&&await confirmAction('Clear queue?','Pending credentials will be discarded. Saved observations remain.')&&!batch.running){try{q.clear();releaseWallet();wipe();$('input').value='';say('Queue cleared.');}catch(e){say(e.message);}render();}};
function lastDiscardable(){return [...q.history].reverse().find(h=>q.rows.some(r=>r.id===h.id&&r.state==='verified'));}
$('discardLast').onclick=async()=>{const last=lastDiscardable();if(batch.running||!last||!await confirmAction('Discard observation?','The last observation will be removed and its card returned to the pending queue.')||batch.running)return;try{const pending=q.discardObservation(last.id);render();await pending;$('output').value='';$('output').hidden=true;say('Observation discarded. Card returned to queue.');}catch(e){say(e.message);}finally{render();}};
$('clearResults').onclick=async()=>{if(batch.running||!await confirmAction('Clear results?','Saved observations will be deleted. Pending queue entries remain.')||batch.running)return;try{const pending=q.clearResults();render();await pending;$('output').value='';$('output').hidden=true;say('Results cleared. Queue retained.');}catch(e){say(e.message);}finally{render();}};
// Only explicit user clicks export results; output contains no card number or PIN.
async function output(event,kind){if(!event.isTrusted)return;const b=$(kind==='wallet'?'wallet':'legacy');if(b.disabled)return;const field=$('output');let packet;try{packet=kind==='wallet'?q.walletResults():q.legacyResults();}catch{say('Results unavailable. Reopen after checking saved history.');return;}field.value=packet;field.hidden=false;field.focus();field.select();try{await writeClipboard(kind,packet);say(kind==='wallet'?'Wallet results copied. Paste into GC Wallet to preview.':'Legacy TSV copied.');}catch{if(field.value===packet&&!field.hidden){field.focus();field.select();say('Clipboard unavailable. Press Ctrl+C to copy selected results.');}}} $('wallet').onclick=e=>output(e,'wallet');$('legacy').onclick=e=>output(e,'legacy');
$('restore').onclick=async()=>{const f=$('backup').files[0];if(!f)return;try{if(f.size>2_000_000)throw Error('Backup too large');const raw=await f.text();const pending=q.restoreOriginal(raw);render();await pending;say('History restored.');}catch(e){say(e.message);}finally{$('backup').value='';render();}};
$('restoreLegacy').hidden=!bookmarkletMode;
$('restoreLegacy').onclick=async()=>{if(!await confirmAction('Restore previous history?','Restore the previous bookmarklet history into an unused companion history. The original data remains in place.'))return;try{const raw=localStorage.getItem('wmgc-helper:verified-results:v1');if(raw===null)throw Error('No previous bookmarklet history found.');await q.restoreOriginal(raw);say('Previous history restored; original data retained.');}catch(e){say(e.message);}finally{render();}};
$('exportHistory').onclick=()=>{if(!q.raw)return;const url=URL.createObjectURL(new Blob([q.historyBackup()],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='private-companion-history.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
if(q.issue)say('History unavailable; existing data untouched.');render();if(!q.issue&&!assisted)show('queue',true);

let diagnostic=null,syntheticSummary='not-run';$('self').onclick=async()=>{if(q.busy||q.active!==null)return;let key;$('self').disabled=true;$('report').disabled=true;try{key=MANUAL_KEY+':test:'+crypto.randomUUID();diagnostic=await runManualAcceptance({getItem:()=>localStorage.getItem(key),setItem:(_,v)=>localStorage.setItem(key,v),lock:fn=>navigator.locks.request(key,fn)});syntheticSummary=diagnostic.complete?'passed':'failed';$('testStatus').textContent=(diagnostic.complete?'PASS':'FAIL')+' · '+diagnostic.checks.length+' checks';$('report').disabled=false;}catch{syntheticSummary='failed';$('testStatus').textContent='FAIL · test setup';}finally{try{if(key)localStorage.removeItem(key);}catch{}$('self').disabled=false;}};
function downloadSupport(text){const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='gc-companion-support.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
async function exportSupport(copy){try{const report=support.report({online:navigator.onLine!==false,available:true,busy:!!q.busy,stopped:!!q.stopped,selected:q.active!==null,transfer:!!walletTransfer},syntheticSummary);const result=copy?await copySupportReport(report,text=>navigator.clipboard.writeText(text),downloadSupport):(downloadSupport(JSON.stringify(report,null,2)),'downloaded');$('supportStatus').textContent=result==='copied'?'Sanitized report copied.':result==='downloaded'?(copy?'Clipboard unavailable. Sanitized report downloaded.':'Sanitized report downloaded.'):'Export unavailable. Try Download support JSON.';}catch{$('supportStatus').textContent='Export unavailable. Try Download support JSON.';}}
$('copySupport').onclick=()=>exportSupport(true);$('downloadSupport').onclick=()=>exportSupport(false);
$('report').onclick=()=>{if(!diagnostic)return;const url=URL.createObjectURL(new Blob([JSON.stringify(diagnostic,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='gc-companion-v100-acceptance.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
// Navigating away discards the ephemeral queue, including back/forward-cache restoration.
window.addEventListener('pagehide',()=>{note('lifecycle','ok','pagehide');releaseWallet();q.stop();wipe();$('input').value='';$('output').value='';});
window.addEventListener('pageshow',()=>{note('lifecycle','ready','reopened');if(q.stopped){say('Session ended. Reopen and import a fresh request.');render();}});

// Extension review window reuses the existing checker tab; hosted candidate retains its ordinary link.
if(location.protocol==='chrome-extension:'&&globalThis.chrome?.runtime?.id){uiRoot.querySelector('.merchantLink').addEventListener('click',async e=>{e.preventDefault();try{const r=await supportMessage({type:'open-checker'});if(!r?.ok)throw Error();}catch{say('Open the official checker from the extension popup.');}});}
