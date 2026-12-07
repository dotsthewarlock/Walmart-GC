// ==UserScript==
// @name         Walmart Checkout Assist
// @namespace    https://github.com/dotsthewarlock/Walmart-GC
// @version      0.1.15
// @description  User-initiated gift card cleanup and entry in the checkout wallet.
// @updateURL    https://raw.githubusercontent.com/dotsthewarlock/Walmart-GC/main/userscripts/checkout-assist/walmart-checkout-assist.user.js
// @downloadURL  https://raw.githubusercontent.com/dotsthewarlock/Walmart-GC/main/userscripts/checkout-assist/walmart-checkout-assist.user.js
// @match        https://www.walmart.ca/checkout/*
// @match        https://www.walmart.ca/en/checkout/*
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @noframes
// @run-at       document-idle
// ==/UserScript==
(() => {
  'use strict';
  const REMOVE = 'button[data-automation-id="delete"][aria-label^="Remove gift card ending in "]';
  const CLOSE = 'button[aria-label="close wallet panel"]';
  const CONFIRM = 'button[data-dca-aid="B:3B66EBF59F"]';
  const visible = e => !!e && e.isConnected && e.getClientRects().length > 0 && getComputedStyle(e).visibility === 'visible' && !e.closest('[hidden],[inert],[aria-hidden="true"]');
  const actionable = e => visible(e) && !e.disabled && e.getAttribute('aria-disabled') !== 'true';
  const delay = ms => new Promise(r => setTimeout(r, ms));
  const label = e => e.getAttribute('aria-label');
  const payment = () => {
    const fields = [...document.querySelectorAll('input#cc-number[autocomplete="cc-number"]')].filter(visible);
    const back = [...document.querySelectorAll('button[aria-label="Back to wallet"]')].filter(visible);
    return fields.length === 1 && back.length === 1 ? fields[0] : null;
  };
  function paymentContainer(field) {
    if(!field || payment()!==field)return null;
    const back=[...document.querySelectorAll('button[aria-label="Back to wallet"]')].filter(visible);
    if(back.length!==1)return null;
    for(let p=field.parentElement;p&&p!==document.body;p=p.parentElement){
      if(p.contains(back[0]) && [...p.querySelectorAll('h1,h2,h3,h4,[role="heading"],span,div')].some(e=>e.childElementCount===0&&visible(e)&&e.textContent.trim()==='Add a payment method'))return p;
    }
    return null;
  }
  const wallet = () => {
    if (payment() || new URLSearchParams(location.search).get('wv') === 'single_add_payment_form') return null;
    const close = [...document.querySelectorAll(CLOSE)].filter(visible);
    if (close.length !== 1) return null;
    for (let p = close[0].parentElement; p && p !== document.body; p = p.parentElement) {
      const heads=giftHeadings(p);
      if(heads.length>1)return null;
      if(heads.length===1)return p;
    }
    return null;
  };
  function scan(root, zero) {
    if (!root) return [];
    const all = [...root.querySelectorAll(REMOVE)];
    return all.filter(b => {
      const id = label(b);
      if (!actionable(b) || !/^Remove gift card ending in [0-9]{4}$/.test(id) || all.filter(x => label(x) === id).length !== 1) return false;
      const ending = id.slice(-4);
      for (let p = b.parentElement; p && p !== root; p = p.parentElement) {
        if (p.querySelectorAll(REMOVE).length !== 1) return false;
        const lines = [...p.querySelectorAll('div,span,p')].filter(e => e.childElementCount === 0 && visible(e)).map(e => e.textContent.trim());
        const ids = lines.filter(t => /^Card ending in [0-9]{4}$/.test(t));
        const checks = [...p.querySelectorAll('input[type="checkbox"][name^="select gift card ending in "]')];
        if (ids.some(t => t !== 'Card ending in ' + ending) || checks.some(e => e.name !== 'select gift card ending in ' + ending) || checks.length > 1) return false;
        const identified = ids.length > 0 || checks.length === 1;
        if (!identified) continue;
        const balances = lines.filter(t => /^Balance:/.test(t));
        if (!zero) return true;
        if (balances.some(t => !/^Balance:\s*\$0(?:\.00)?$/.test(t))) return false;
        if (lines.includes('$0 balance on this card.')) return true;
      }
      return false;
    });
  }
  const dialogs = () => [...document.querySelectorAll('[role="dialog"],[role="alertdialog"],dialog[open]')].filter(visible);
  function deleteContract(d) {
    const norm = t => t.trim().replace(/\s+/g,' ');
    const headings = [...d.querySelectorAll('h1,h2,h3,h4,[role="heading"]')].filter(visible);
    const title = headings.filter(e=>norm(e.textContent)==='Delete card');
    const message = [...d.querySelectorAll('p,div,span')].filter(e=>visible(e)&&norm(e.textContent)==='Are you sure you want to delete this card from your Wallet?');
    return title.length===1 && message.length>0;
  }
  async function waitFor(fn, ms = 6000) {
    const begin=performance.now(),end=begin+ms;let polls=0;
    try { do { polls++;pollCount++;const result = fn(); if (result) {record('POLL','NONE','OK',polls,performance.now()-begin);return result;} await delay(80); } while (performance.now() < end); } catch(e){record('POLL','NONE','FAIL',polls,performance.now()-begin);throw e;}
    record('POLL','NONE','TIMEOUT',polls,performance.now()-begin);
    if(busy && modalPending(phase)) abort(phase==='AWAIT_CONFIRM'?'CONFIRM_TIMEOUT':'RESTORE_TIMEOUT');
    throw Error('Timed out; inspect wallet before retrying.');
  }
  let zero = true, expanded = true, busy = false, stop = false, seen = false, status = '', timer, manualExpanded = false, disposed = false;
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;right:16px;bottom:88px;z-index:2147483646;';
  const shadow = host.attachShadow({mode:'open'});
  shadow.innerHTML = `<style>
    :host{font:14px system-ui;color:#182033}*{box-sizing:border-box}
    section{background:#f4f7ff;color:#182033;padding:12px;border-radius:20px;box-shadow:0 3px 14px #0003;width:min(290px,calc(100vw - 32px))}
    header{display:flex;align-items:center;justify-content:space-between;font-weight:600}
    button{font:inherit;cursor:pointer;border:0;min-height:44px;border-radius:24px;padding:8px 16px;background:#2458a6;color:white}
    button:disabled{opacity:.45;cursor:default}button:focus-visible,input:focus-visible{outline:3px solid #ba8400;outline-offset:2px}
    #fab{width:56px;height:56px;border-radius:16px;background:#d7e3ff;color:#173c75;padding:14px;box-shadow:0 3px 10px #0003}
    #min{background:transparent;color:inherit;padding:4px 12px}label{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:48px}
    input{appearance:none;width:48px;height:28px;border:2px solid #687281;border-radius:20px;background:#dce1eb;cursor:pointer}
    input:before{content:'';display:block;width:16px;height:16px;margin:4px;border-radius:50%;background:#687281}
    input:checked{background:#2458a6;border-color:#2458a6}input:checked:before{background:white;transform:translateX(19px)}
    #run,#stop{width:100%;margin-top:6px}#stop{background:#555e70}#status{font-size:12px;margin-top:8px;overflow-wrap:anywhere}
    [hidden]{display:none!important}
    </style><button id="fab" aria-label="Expand gift card assist"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20M6 15h5M15 15h4"/></svg></button>
    <section id="panel" aria-label="Gift card assist"><header>Gift card assist<button id="min" aria-label="Minimize">−</button></header>
    <label>Only $0 balance cards<input id="filter" type="checkbox" role="switch" checked></label>
    <button id="run"></button><button id="stop" hidden>Stop after current action</button><div id="status" role="status" aria-live="polite"></div></section>`;
  const $ = id => shadow.getElementById(id);
  function mount(node, root) { if(root && node.parentElement!==root) root.append(node); }
  let phase='IDLE';
  function modalPending(p){return p==='AWAIT_CONFIRM'||p==='AWAIT_RESTORE';}
  function render() {
    const root = wallet(), count = scan(root, zero).length, all = scan(root, false).length;
    if (disposed || !root || unsaved().length) { host.hidden = true; if (busy && !modalPending(phase) && !unsaved().length) stop = true; if(!busy){seen = false; manualExpanded = false;} return; }
    mount(host,root);
    if (!seen && all) { expanded = count > 0; seen = true; }
    if (!busy && !count && !status && !manualExpanded) expanded = false;
    host.hidden = !seen && !all && !busy;
    $('panel').hidden = !expanded;
    $('fab').hidden = expanded;
    $('fab').setAttribute('aria-label', 'Expand gift card assist; ' + count + ' eligible');
    $('fab').style.opacity = count ? '1' : '.65';
    $('run').textContent = 'Remove ' + count + (count === 1 ? ' card' : ' cards');
    $('run').disabled = busy || count === 0;
    $('filter').disabled = busy;
    $('stop').hidden = !busy;
    $('status').textContent = status || (count ? '' : 'No eligible gift cards.');
  }
  $('fab').onclick = () => { manualExpanded = true; expanded = true; render(); };
  $('min').onclick = () => { manualExpanded = false; expanded = false; render(); };
  $('filter').onchange = () => { zero = $('filter').checked; status = ''; render(); };
  $('stop').onclick = () => { stop = true; status = 'Stopping after current action…'; render(); };
  $('run').onclick = async () => {
    if (disposed || busy || pasting || tipping || unsaved().length) return;
    let root = wallet(); const batch = scan(root, zero).map(label), mode = zero;
    if (!batch.length) return;
    if (batch.length > 5 && !window.confirm('Remove ' + batch.length + ' gift cards' + (mode ? ' with $0 balances' : ', including cards that may have funds') + '?')) return;
    capacityPermit=null;
    busy = true; phase='WALLET_READY'; stop = false; interrupted=false; debug.total=batch.length;debug.done=0;debug.check='START';debug.matches=0;log('remove_start'); let done = 0;
    try {
      for (const id of batch) {
        if (stop) break;
        await recoverBoundary(root, batch.slice(done));
        if(stop) break;
        const current = wallet();
        if (!current) abort('WALLET_UNAVAILABLE');
        const b = scan(current, mode).find(e => label(e) === id);
        if (!b) abort('ELIGIBILITY_CHANGED');
        const prior = new Set(dialogs());
        if ([...prior].some(d => !d.contains(b))) abort('PREEXISTING_DIALOG');
        if ([...document.querySelectorAll(CONFIRM)].some(visible)) abort('PREEXISTING_CONFIRM');
        status = 'Removing ' + (done + 1) + '/' + batch.length; render();
        phase='AWAIT_CONFIRM';reportCheck('WAIT_DIALOG');helperClick(b);
        const c = await waitFor(() => {
          if (disposed || stop || unsaved().length || interrupted) abort(disposed?'DISPOSED':stop?'CANCELLED':'INTERRUPTED');
          const fresh = dialogs().filter(d => !prior.has(d));
          debug.dialogs=fresh.length;
          if (fresh.length > 1) {reportCheck('AMBIGUOUS_DIALOG');throw Error('Unexpected dialogs.');}
          if (fresh.length !== 1) {reportCheck('WAIT_DIALOG');return null;}
          const d = fresh[0], candidates = [...d.querySelectorAll(CONFIRM)].filter(visible);
          debug.matches=candidates.length;
          if (!deleteContract(d)) {reportCheck('WAIT_DELETE_CONTRACT');return null;}
          if (candidates.length > 1) {reportCheck('AMBIGUOUS_CONFIRM');throw Error('Ambiguous confirmation.');}
          if (candidates.length !== 1 || !actionable(candidates[0]) || candidates[0].textContent.trim()!=='Confirm') {reportCheck('WAIT_CONFIRM');return null;}
          reportCheck('CONFIRM_READY');
          const mentioned = [...d.textContent.matchAll(/ending in\s*(\d{4})/gi)].map(m => m[1]);
          if (mentioned.some(x => x !== id.slice(-4))) {reportCheck('IDENTITY_MISMATCH');throw Error('Confirmation card mismatch.');}
          return candidates[0];
        });
        if (disposed || stop || interrupted || unsaved().length || payment() || !actionable(c)) abort(disposed?'DISPOSED':stop?'CANCELLED':'CONFIRM_CONTEXT_CHANGED');
        const fresh=dialogs().filter(d=>!prior.has(d));
        if(fresh.length!==1 || !fresh[0].contains(c) || !deleteContract(fresh[0]) || [...fresh[0].querySelectorAll(CONFIRM)].filter(visible).length!==1) abort('CONFIRM_CONTEXT_CHANGED');
        const beforeOthers=[...current.querySelectorAll(REMOVE)].map(label).filter(x=>x!==id);
        phase='AWAIT_RESTORE';const confirmAt=performance.now();reportCheck('CONFIRM_CLICK');c.click();
        let absentSince=null;
        await waitFor(() => {
          if(disposed) abort('RESTORE_DISPOSED');
          if(payment()) abort('RESTORE_PAYMENT_CONTEXT');
          if(unsaved().length || interrupted) abort('RESTORE_UNSAVED');
          if(navigationAt>confirmAt) abort('RESTORE_NAVIGATION');
          const w = wallet();
          if (!w || visible(c) || dialogs().some(d=>!prior.has(d))) {absentSince=null;reportCheck('WAIT_RESTORE');return false;}
          const remaining=[...w.querySelectorAll(REMOVE)].map(label);
          if(w!==current && !beforeOthers.every(x=>remaining.filter(y=>y===x).length===1)){absentSince=null;reportCheck('WAIT_REPLACEMENT_EVIDENCE');return false;}
          if(!beforeOthers.every(x=>remaining.includes(x))){absentSince=null;reportCheck('WAIT_RESTORE_INVENTORY');return false;}
          if([...w.querySelectorAll(REMOVE)].some(e=>label(e)===id)){absentSince=null;reportCheck('WAIT_REMOVAL');return false;}
          if(absentSince===null)absentSince=performance.now();
          return performance.now()-absentSince>=500;
        });
        root=wallet();done++;debug.done=done;phase='WALLET_READY';reportCheck('REMOVAL_OBSERVED'); await delay(250);
      }
      phase=stop?'STOPPED':'COMPLETE';log('remove_done'); status = 'Removed ' + done + '/' + batch.length + ' cards.' + (stop ? ' Stopped.' : '');
      if (!stop) { clearTimeout(timer); timer = setTimeout(() => { if (!busy) { status = ''; manualExpanded = false; expanded = false; render(); } }, 2200); }
    } catch { phase='STOPPED';log('remove_failed'); status = 'Removed ' + done + '. Stopped; inspect wallet before retrying.'; expanded = true; }
    finally { saveSummary('REMOVE');busy = false; render(); publishDebug(); }
  };
  function abort(code){reportCheck(code);throw Error(code);}
  let operation=0, started=0;
  const allowed = new Set(['paste_start','paste_invalid','paste_filled','paste_failed','dialog_seen','dialog_stay','dialog_leave','remove_start','remove_done','remove_failed','helper_pointer','native_navigation','dialog_pause','dialog_recovered','dialog_uncertain','focus_native','focus_helper','WAIT_DIALOG','WAIT_DELETE_CONTRACT','AMBIGUOUS_DIALOG','AMBIGUOUS_CONFIRM','WAIT_CONFIRM','CONFIRM_READY','IDENTITY_MISMATCH','CONFIRM_CLICK','REMOVAL_OBSERVED','WALLET_UNAVAILABLE','ELIGIBILITY_CHANGED','PREEXISTING_DIALOG','PREEXISTING_CONFIRM','DISPOSED','CANCELLED','INTERRUPTED','CONFIRM_CONTEXT_CHANGED','RESTORE_INTERRUPTED','WALLET_REPLACED','WAIT_RESTORE','WAIT_REMOVAL','CONFIRM_TIMEOUT','RESTORE_TIMEOUT','RESTORE_DISPOSED','RESTORE_PAYMENT_CONTEXT','RESTORE_UNSAVED','RESTORE_NAVIGATION','WAIT_REPLACEMENT_EVIDENCE','WAIT_RESTORE_INVENTORY','PASTE_NO_CONTEXT','PASTE_BLOCKED','PASTE_NO_CONTAINER','PASTE_NO_LABEL','PASTE_NO_REQUIRED','PASTE_NO_SPACE','PASTE_PRIMARY','PASTE_FALLBACK','TIP_ALREADY_ZERO','TIP_ATTEMPTED','TIP_VERIFIED','TIP_FAILED','TIP_AMBIGUOUS','TIP_MANUAL','TIP_STORAGE_UNAVAILABLE','TIP_INPUT_UNVERIFIED','ADD_CONTROL_READY','ADD_OPENED','ADD_OPEN_FAILED','SAVE_READY','SAVE_CLICK','SAVE_VERIFIED','SAVE_UNCERTAIN','SAVE_NOT_READY','SAVE_CONTEXT_CHANGED','SAVE_FIELDS_CHANGED','SAVE_BASELINE_MISSING','CLIPBOARD_RETAINED','PASTE_NO_SAFE_SPACE','ADD_HEADING_MISSING','ADD_HEADING_READY','SAVE_FENCED','SAVE_DUPLICATE','ADD_HEADING_AMBIGUOUS','ADD_BALANCE_MISSING','ADD_BALANCE_AMBIGUOUS','ADD_FALLBACK_READY','ADD_CONTEXT_MISSING','ADD_CONTEXT_AMBIGUOUS','CAPACITY_LIMIT','CAPACITY_UNKNOWN','CAPACITY_READY','DIALOG_NATIVE_PRIORITY','DIALOG_HELPER_RECOVERY','DIALOG_NATIVE_PROMPT']);
  let storageReadsFailed=0, storageWritesFailed=0;
  const get = (key,fallback) => { try { return GM_getValue(key,fallback); } catch { storageReadsFailed++;return fallback; } };
  const put = (key,value) => { try { GM_setValue(key,value); } catch {storageWritesFailed++;} };
  function recoveryPreference(value,legacy){
    if(typeof value==='boolean')return value;
    // Existing Prompt/Leave users retain native confirmation. Keep legacy
    // preference for rollback, but never use it to authorize automatic Leave.
    return legacy===null||legacy==='stay';
  }
  let autoRecover=recoveryPreference(get('autoRecoverHelper',null),get('dialogMode',null));
  let clear = get('clearClipboard',true) !== false;
  let expose=get('exposeDiagnostics',true)!==false;
  let maxActive=normalizeLimit(get('maxActiveGC',5)),capacityPermit=null,capacityState='CAPACITY_UNKNOWN';
  const debug={total:0,done:0,dialogs:0,matches:0,check:'IDLE'};
  let overlay='PASTE_NO_CONTEXT',fallbackReason='NONE';
  function saveSummary(kind){
    put('lastSummary',{kind,phase:kind==='REMOVE'?phase:'FINISHED',done:kind==='REMOVE'?debug.done:0,total:kind==='REMOVE'?debug.total:0,check:kind==='REMOVE'?debug.check:pasteOutcome,time:Date.now()});
  }
  function lastSummary(){
    const x=get('lastSummary',null);
    if(!x||!['REMOVE','PASTE'].includes(x.kind)||!['COMPLETE','STOPPED','FINISHED'].includes(x.phase)||!allowed.has(x.check)||!Number.isSafeInteger(x.done)||!Number.isSafeInteger(x.total)||x.done<0||x.total<x.done||x.total>10000||!Number.isFinite(x.time)||Date.now()-x.time>604800000||x.time>Date.now())return '';
    return x.kind+' '+x.phase+' '+x.done+'/'+x.total+' '+x.check;
  }
  let pasteOutcome='paste_failed';
  // Diagnostic records contain only enumerated codes and bounded numbers.
  // No DOM text, attributes, input values, URLs, card identities or error messages.
  const diagnosticKinds=new Set(['STATE','CONTROL','MUTATION','CLICK','FOCUSIN','FOCUSOUT','INPUT','CHANGE','POLL','EXCEPTION','STORAGE','START','END','CHECK']);
  const diagnosticTargets=new Set(['ADD','WALLET_CLOSE','REMOVE','CONFIRM','BACK','CARD','PIN','CARD_LABEL','CUSTOM_TIP','TIP_OPTION','TIP_INPUT','STAY','LEAVE','SAVE','OTHER_INPUT','OTHER_BUTTON','HELPER','DIALOG','NONE']);
  const diagnosticCodes=new Set([...allowed,'IDLE','READY','DISABLED','BLOCKED','MISSING','AMBIGUOUS','ATTEMPT_EXISTS','MANUAL','LOCK_UNAVAILABLE','LOCK_BUSY','CONTEXT_CHANGED','NO_CART','NO_CRYPTO','NO_AMOUNT','NO_CONTROL','PENDING','OK','FAIL','TIMEOUT','SCRIPT','NATIVE','BOOT','PAGEHIDE','ERROR','REJECTION','REMOVED','ADDED','REPLACED','ATTR','CHILD','TEXT','START','FINISHED']);
  const diagnosticProfiles=new Set(['Standard','Enhanced','Trace']);
  let profile=get('diagnosticProfile','Enhanced');if(!diagnosticProfiles.has(profile))profile='Enhanced';
  let traceUntil=profile==='Trace'?Date.now()+120000:0;
  let diagnosticSession=Math.floor(Math.random()*1e9), diagnosticSeq=0, diagnosticDropped=0;
  let diagnosticDirty=false, diagnosticTimer=0, snapshotTimer=0, snapshotAt=-Infinity, snapshotText='', snapshotSignature='', diagnosticReportText='';
  let diagnosticCalls=0, diagnosticMs=0, diagnosticMax=0, observerCalls=0, observerRecords=0, observerRelevant=0, pollCount=0;
  let tipReason='PENDING',tipMarker='PENDING',tipLock='PENDING';
  const bounded=n=>Number.isFinite(n)?Math.max(0,Math.min(1e12,Math.round(n))):0;
  function sanitizeRecord(x,now){
    if(!x||!diagnosticKinds.has(x.kind)||!diagnosticTargets.has(x.target)||!diagnosticCodes.has(x.code)||!Number.isFinite(x.time)||x.time>now||x.time<now-604800000)return null;
    return {kind:x.kind,target:x.target,code:x.code,time:bounded(x.time),session:bounded(x.session),seq:bounded(x.seq),op:bounded(x.op),n:bounded(x.n),ms:bounded(x.ms)};
  }
  function loadTimeline(){
    const raw=get('diagnosticTimeline',[]);
    return (Array.isArray(raw)?raw.slice(-1000):[]).map(x=>sanitizeRecord(x,Date.now())).filter(Boolean).slice(-500);
  }
  let timeline=loadTimeline();
  function flushTimeline(){
    if(diagnosticTimer){clearTimeout(diagnosticTimer);diagnosticTimer=0;}
    if(diagnosticDirty){diagnosticDirty=false;put('diagnosticTimeline',timeline);}
  }
  function record(kind,target,code,n=0,ms=0){
    const row=sanitizeRecord({kind,target,code,time:Date.now(),session:diagnosticSession,seq:++diagnosticSeq,op:operation,n,ms},Date.now());
    if(!row)return;
    const prior=timeline[timeline.length-1];
    if(prior&&prior.session===row.session&&prior.kind===kind&&prior.target===target&&prior.code===code&&prior.op===row.op&&prior.n===row.n&&row.time-prior.time<200){diagnosticDropped++;return;}
    timeline.push(row);if(timeline.length>500){timeline.shift();diagnosticDropped++;}
    diagnosticDirty=true;if(!diagnosticTimer)diagnosticTimer=setTimeout(flushTimeline,1000);
  }
  function tipEvidence(reason){tipReason=reason;}
  const diagnosticSelectors=[
    ['ADD','button[data-dca-aid="B:3CA9E1C2C6"][aria-label="Add a new payment method"]'],['WALLET_CLOSE',CLOSE],['REMOVE',REMOVE],['CONFIRM',CONFIRM],
    ['BACK','button[aria-label="Back to wallet"]'],['CARD','input#cc-number[autocomplete="cc-number"]'],
    ['PIN','[data-automation-id="cvv"] input[name="cvv"][maxlength="4"]'],['CARD_LABEL','label[for="cc-number"]'],
    ['CUSTOM_TIP','button[data-testid="tipping-option-custom"],button[aria-label^="Custom tip"]'],
    ['TIP_OPTION','button[data-testid^="tipping-option-"]'],['STAY','button[data-dca-aid="B:FDB619F3D9"]'],
    ['LEAVE','button[data-dca-aid="B:A57259D2A0"]'],['SAVE','button[data-dca-aid="B:C07F7A2DCD"][type="submit"][form="single-form-add-payment"][data-test-id="continueBtn"]'],
    ['DIALOG','[role="dialog"],[role="alertdialog"],dialog[open]']
  ];
  let previousControls=[];
  let elementIds=new WeakMap(),elementSerial=0;
  function anonymousElement(e){if(!elementIds.has(e))elementIds.set(e,++elementSerial);return elementIds.get(e);}
  function targetKind(e){
    if(!e||typeof e.closest!=='function')return 'NONE';
    if([host,pasteHost,settingsHost,launcherHost].includes(e))return 'HELPER';
    for(const [name,selector] of diagnosticSelectors){if(e.closest(selector))return name;}
    if(e.closest('input'))return 'OTHER_INPUT';
    if(e.closest('button'))return 'OTHER_BUTTON';
    return 'NONE';
  }
  function diagnosticInteraction(e){
    try{
      const kind=({click:'CLICK',focusin:'FOCUSIN',focusout:'FOCUSOUT',input:'INPUT',change:'CHANGE'})[e.type];
      const target=targetKind(e.target);
      if(kind&&target!=='NONE'&&(profile!=='Standard'||kind==='CLICK'))record(kind,target,e.isTrusted?'NATIVE':'SCRIPT');
    }catch{record('EXCEPTION','NONE','ERROR');}
  }
  function diagnosticError(e){record('EXCEPTION','NONE',e.type==='unhandledrejection'?'REJECTION':'ERROR');}
  function snapshot(){
    const begin=performance.now();diagnosticCalls++;
    try{
      if(profile==='Trace'&&Date.now()>traceUntil){profile='Enhanced';put('diagnosticProfile',profile);}
      const w=wallet(),p=payment(),ds=dialogs(),tc=tipContext(),u=unsaved();
      const exact=(text)=>[...document.querySelectorAll('h1,h2,h3,h4,span,div,p,label')].filter(e=>e.childElementCount===0&&visible(e)&&e.textContent.trim()===text).length;
      const counts=diagnosticSelectors.map(([name,selector])=>{
        const nodes=[...document.querySelectorAll(selector)],shown=nodes.filter(visible),ready=nodes.filter(actionable);
        return name+':'+nodes.length+'/'+shown.length+'/'+ready.length+(profile==='Standard'?'':' ids='+shown.slice(0,6).map(anonymousElement).join(','));
      });
      const candidateInputs=tc?[...tc.root.querySelectorAll('input')].filter(visible):[];
      const inputMeta=candidateInputs.slice(0,8).map(e=>({id:anonymousElement(e),type:['number','text','tel','checkbox','radio'].includes(e.type)?e.type:'other',label:[...e.labels||[]].some(l=>/^(custom tip|tip amount|custom tip amount)$/i.test(l.textContent.trim())),ready:actionable(e),focused:document.activeElement===e}));
      const state=[
        'route='+(/^\/en\/checkout\//.test(location.pathname)?'EN_CHECKOUT':/^\/checkout\//.test(location.pathname)?'CHECKOUT':'OTHER'),
        'review='+exact('Review order')+' delivery='+exact('Delivery from store')+' tipHeading='+exact('Driver tip (optional):'),
        'wallet='+Boolean(w)+' eligible='+scan(w,zero).length+' eligibleAny='+scan(w,false).length+' zeroOnly='+zero+' helperVisible='+visible(host),
        'payment='+Boolean(p)+' container='+Boolean(paymentContainer(p))+' pasteVisible='+visible(pasteHost)+' clipboardAPI='+Boolean(navigator.clipboard?.readText)+' overlay='+overlay+'/'+fallbackReason,
        'dialogs='+ds.length+' deleteContract='+ds.filter(deleteContract).length+' unsaved='+u.length+' recovery='+autoRecover+' interrupted='+interrupted+' stop='+stop,
        'tip enabled='+autoTip+' context='+Boolean(tc)+' amountKnown='+Boolean(tc&&tipAmount(tc))+' zero='+Boolean(tc&&tipAmount(tc)==='$0.00')+' customReady='+Boolean(tc&&actionable(tc.custom))+' manual='+manualTip+' running='+tipping+' reason='+tipReason+' marker='+tipMarker+' lock='+tipLock+' cartPresent='+Boolean(new URLSearchParams(location.search).get('cartId'))+' crypto='+Boolean(crypto.subtle)+' locks='+Boolean(navigator.locks),
        'operation='+operation+' phase='+phase+' removal='+debug.done+'/'+debug.total+' check='+debug.check+' pasteActive='+pasting+' tipState='+tipState,
        'controls total/visible/actionable: '+counts.join(' ; '),
        'tip input structure: '+JSON.stringify(inputMeta)
      ].join('\n');
      if(state!==snapshotSignature){snapshotSignature=state;record('STATE','NONE','OK');for(let i=0;i<counts.length;i++){if(previousControls[i]!==counts[i])record('CONTROL',diagnosticSelectors[i][0],previousControls[i]===undefined?'ADDED':'REPLACED');}previousControls=counts;}
      snapshotText=state;
    }catch{record('EXCEPTION','NONE','ERROR');snapshotText='SNAPSHOT_FAILED';}
    finally{const ms=performance.now()-begin;diagnosticMs+=ms;diagnosticMax=Math.max(diagnosticMax,ms);snapshotAt=performance.now();}
  }
  function diagnosticsText(){
    const take=profile==='Standard'?20:profile==='Trace'?100:60;
    const recent=timeline.slice(-take);
    return '\nCHECKOUT ASSIST DIAGNOSTICS profile='+profile+' session='+diagnosticSession+'\n'+snapshotText+
      '\nmetrics snapshots='+diagnosticCalls+' totalMs='+Math.round(diagnosticMs)+' maxMs='+Math.round(diagnosticMax)+' observers='+observerCalls+' records='+observerRecords+' relevant='+observerRelevant+' polls='+pollCount+' storageReadFail='+storageReadsFailed+' storageWriteFail='+storageWritesFailed+
      '\nretained='+timeline.length+' exposed='+recent.length+' omitted='+Math.max(0,timeline.length-recent.length)+' droppedOrDedup='+diagnosticDropped+
      '\ntimeline (session/sequence operation timestamp kind target code count ms):\n'+recent.map(x=>[x.session,x.seq,x.op,x.time,x.kind,x.target,x.code,x.n,x.ms].join(' ')).join('\n')+'\nEND CHECKOUT ASSIST DIAGNOSTICS';
  }
  function scheduleSnapshot(){
    if(disposed||snapshotTimer)return;
    snapshotTimer=setTimeout(()=>{snapshotTimer=0;if(!disposed){snapshot();diagnosticReportText=diagnosticsText();publishDebug();}},Math.max(0,500-(performance.now()-snapshotAt)));
  }
  const report=document.createElement('div');
  report.id='checkout-assist-debug';
  report.style.cssText='position:fixed;left:2px;bottom:2px;width:2px;height:2px;overflow:hidden;font:10px/1.25 monospace;color:#263238;white-space:pre-wrap;pointer-events:none;z-index:1';
  function publishDebug(){
    if(disposed){report.remove();return;}
    updateLauncher();
    if(!expose){report.remove();return;}
    const context=payment()?'PAYMENT':wallet()?'WALLET':busy&&modalPending(phase)?'WALLET_MODAL':'OTHER';
    const history=safeEvents().slice(-8).map(x=>x.event+' '+x.elapsed+'ms').join(' | ');
    const content='CHECKOUT ASSIST v0.1.15 DEBUG | '+context+' | '+(busy?'REMOVE':pasting?'PASTE':'IDLE')+' | '+phase+' | '+debug.done+'/'+debug.total+' | '+debug.check+' | dialogs '+debug.dialogs+' | confirm matches '+debug.matches+' | tip '+tipState+' | overlay '+overlay+' ('+fallbackReason+') | capacity '+capacityState+' | last '+lastSummary()+' | '+history+diagnosticReportText;
    if(report.textContent!==content)report.textContent=content;
    if(!report.isConnected)document.body.append(report);
  }
  function reportCheck(code){if(debug.check!==code){debug.check=code;log(code);}else publishDebug();}
  function safeEvents() {
    const now=Date.now(), previous=get('events',[]);
    return (Array.isArray(previous)?previous:[]).filter(x=>x && allowed.has(x.event) && Number.isFinite(x.time) && x.time>now-604800000 && x.time<=now).map(x=>({event:x.event,time:x.time,operation:Number.isSafeInteger(x.operation)&&x.operation>=0?x.operation:0,elapsed:Number.isFinite(x.elapsed)&&x.elapsed>=0?Math.min(x.elapsed,600000):0})).slice(-500);
  }
  function log(event) {
    if(event==='paste_start'||event==='remove_start'||event==='TIP_ATTEMPTED'){operation=Math.floor(Math.random()*1000000000);started=performance.now();}
    if (allowed.has(event)) {record('CHECK','NONE',event,0,performance.now()-started);scheduleSnapshot();put('events',[...safeEvents(),{event,time:Date.now(),operation,elapsed:Math.min(600000,Math.max(0,Math.round(performance.now()-started)))}].slice(-500));publishDebug();}
  }
  function parsePair(text) {
    if (typeof text!=='string' || text.length>160) return null;
    const m=text.trim().match(/^(?:(?:gift\s*card|card\s*(?:number)?|gc)\s*[:=]\s*)?((?:\d[ -]?){15}\d)\s*(?:[/,;\t\n]|\s+|(?:pin\s*[:=]))\s*(?:pin\s*[:=]\s*)?(\d{4})$/i);
    return m ? {card:m[1].replace(/[ -]/g,''),pin:m[2]} : null;
  }
  const SAVE='button[data-dca-aid="B:C07F7A2DCD"][type="submit"][form="single-form-add-payment"][data-test-id="continueBtn"]';
  const pasteHost=document.createElement('div');
  pasteHost.style.cssText='position:fixed;z-index:10000;display:none';
  const ps=pasteHost.attachShadow({mode:'closed'});
  const pasteButton=document.createElement('button');
  const ADD_WIDTH=78,ADD_HEIGHT=28;
  pasteButton.type='button';pasteButton.textContent='+ Add GC';
  pasteButton.setAttribute('aria-label','Add and save gift card');
  pasteButton.style.cssText='box-sizing:border-box;font:600 13px system-ui;border:0;border-radius:24px;background:#d7e3ff;color:#173c75;padding:0 8px;width:'+ADD_WIDTH+'px;height:'+ADD_HEIGHT+'px;cursor:pointer';
  ps.append(pasteButton);
  let pasting=false, epoch=0, walletBefore=null, walletSeen=null, snackTimer=0;
  let unresolvedSave=false;
  const snack=document.createElement('div');snack.style.cssText='position:fixed;bottom:20px;left:50%;transform:translateX(-50%);max-width:calc(100vw - 32px);width:max-content;z-index:2147483645;pointer-events:none;background:#303033;color:white;padding:12px 16px;border-radius:8px;font:14px system-ui;box-shadow:0 2px 6px #0003;display:none';snack.setAttribute('role','status');
  let observedDialogs=new WeakSet();
  let navigationAt=-Infinity, interrupted=false, nativeIntent=0;
  function unsaved() {
    return dialogs().filter(d=>[...d.querySelectorAll('h2')].some(h=>h.textContent.trim()==='Unsaved changes') && d.textContent.includes('Are you sure you want to leave?'));
  }
  function stopInterrupted(){
    interrupted=true;stop=true;epoch++;capacityPermit=null;
  }
  function helperClick(button){
    // Only exact, already validated non-submission helper actions call here.
    // Attribute only a fresh dialog created during this synchronous click.
    if(disposed||(!busy&&!pasting)||unsaved().length||!actionable(button))throw Error('Helper context changed');
    const prior=new Set(dialogs()),proof={operation,epoch,cart:cartContext(),intent:nativeIntent};
    button.click();
    const fresh=dialogs().filter(d=>!prior.has(d)),u=unsaved();
    if(fresh.length===1&&u.length===1&&fresh[0]===u[0])dialogTick({...proof,dialog:u[0]});
    else if(u.length)dialogTick();
  }
  function protectPointer(root) {
    root.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      log('helper_pointer');e.preventDefault();e.stopPropagation();
    });
    root.addEventListener('mousedown',e=>{if(e.button===0){e.preventDefault();e.stopPropagation();}});
    root.addEventListener('click',e=>e.stopPropagation());
  }
  function nativeNavigation(e){
    if(!e.isTrusted||[host,pasteHost,settingsHost,launcherHost].includes(e.target))return;
    nativeIntent++;
    if(e.type!=='click')return;
    const target=e.target.closest?.('button');
    const navigation=target&&target.matches('button[aria-label="Back to wallet"],button[aria-label="close wallet panel"]')&&visible(target);
    const choice=unsaved().some(d=>d.contains(e.target));
    if(navigation||choice){
      navigationAt=performance.now();stopInterrupted();log('native_navigation');log('DIALOG_NATIVE_PRIORITY');
    }
  }
  function historyNavigation(){nativeIntent++;navigationAt=performance.now();stopInterrupted();log('DIALOG_NATIVE_PRIORITY');}
  function focusObserved(e){
    const target=e.target;
    if([host,pasteHost,settingsHost,launcherHost].includes(target))log('focus_helper');
    else if(wallet()?.contains(target)||payment()===target)log('focus_native');
  }
  function dialogTick(proof=null) {
    const ds=unsaved();
    if(!ds.length){observedDialogs=new WeakSet();return;}
    if(ds.length!==1){if(busy||pasting||tipping)stopInterrupted();return;}
    const d=ds[0];if(observedDialogs.has(d))return;
    const attributable=!!proof&&proof.dialog===d&&!!proof.cart&&proof.cart===cartContext()&&proof.operation===operation&&proof.epoch===epoch&&proof.intent===nativeIntent&&(busy||pasting)&&!disposed;
    observedDialogs.add(d);stopInterrupted();log('dialog_seen');log('dialog_pause');
    if(!autoRecover||!attributable){log('DIALOG_NATIVE_PROMPT');return;}
    const buttons=[...d.querySelectorAll('button')].filter(e=>actionable(e)&&e.getAttribute('data-dca-aid')==='B:FDB619F3D9'&&e.textContent.trim()==='Go back');
    // Never click Leave. Recovery returns control to the user, not the batch.
    if(buttons.length!==1||unsaved().length!==1||unsaved()[0]!==d||nativeIntent!==proof.intent){log('DIALOG_NATIVE_PROMPT');return;}
    log('DIALOG_HELPER_RECOVERY');log('dialog_stay');buttons[0].click();
  }
  async function recoverBoundary(root,remaining){
    if(!interrupted&&!unsaved().length)return;
    log('dialog_uncertain');throw Error('Interrupted; inspect wallet before retrying.');
  }
  function overlayState(code){
    if(overlay!==code){overlay=code;log(code);}
  }
  function notify(message){
    if(disposed)return;
    if(!snack.isConnected)document.body.append(snack);
    snack.textContent=message;snack.style.display='block';
    clearTimeout(snackTimer);snackTimer=setTimeout(()=>{snack.style.display='none';},4200);
  }
  function addControl(root){
    if(!root)return null;
    const a=[...root.querySelectorAll('button[data-dca-aid="B:3CA9E1C2C6"][type="button"][aria-label="Add a new payment method"]')].filter(visible);
    return a.length===1&&actionable(a[0])&&a[0].textContent.trim()==='Add a new payment method'?a[0]:null;
  }
  function isGiftHeading(e){
    // Native heading includes an optional nested, dynamic selection count.
    return visible(e)&&/^Gift cards(?:\s*\(\s*\d+\s+selected\s*\))?$/.test(e.textContent.trim().replace(/\s+/g,' '));
  }
  function giftHeadings(root){
    if(!root)return [];
    const semantic=[...root.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"]')].filter(isGiftHeading);
    if(semantic.length)return semantic;
    return [...root.querySelectorAll('span,div')].filter(e=>e.childElementCount===0&&isGiftHeading(e));
  }
  function resolveAddContext(doc,knownWallet,path,view,cart){
    if(!cart)return {reason:'ADD_CONTEXT_MISSING'};
    const selector='button[data-dca-aid="B:3CA9E1C2C6"][type="button"][aria-label="Add a new payment method"]';
    const candidates=[...doc.querySelectorAll(selector)].filter(visible);
    if(candidates.length>1)return {reason:'ADD_CONTEXT_AMBIGUOUS'};
    const add=addControl(doc);
    if(!add)return {reason:'ADD_CONTEXT_MISSING'};
    if(knownWallet&&knownWallet.contains(add)&&addControl(knownWallet)===add)return {root:knownWallet,add};
    if(!/^\/(?:en\/)?checkout\/review-order\/?$/.test(path)||(view!==null&&view!=='main'))return {reason:'ADD_CONTEXT_MISSING'};
    // Review page without a recognized wallet panel. Require the exact native
    // action and a unique nearby Gift cards heading in a non-document scope.
    const heads=giftHeadings(doc);
    if(heads.length!==1)return {reason:heads.length?'ADD_HEADING_AMBIGUOUS':'ADD_CONTEXT_MISSING'};
    for(let root=add.parentElement;root&&root!==doc.body&&root!==doc.documentElement;root=root.parentElement){
      if(root.contains(heads[0])&&addControl(root)===add)return {root,add};
    }
    return {reason:'ADD_CONTEXT_MISSING'};
  }
  function addContext(knownWallet=wallet()){
    if(payment()||new URLSearchParams(location.search).get('wv')==='single_add_payment_form')return {reason:'ADD_CONTEXT_MISSING'};
    return resolveAddContext(document,knownWallet,location.pathname,new URLSearchParams(location.search).get('wv'),cartContext());
  }
  function headingRow(root){
    const heads=giftHeadings(root);
    if(heads.length!==1)return {reason:heads.length?'ADD_HEADING_AMBIGUOUS':'ADD_HEADING_MISSING'};
    const heading=heads[0];
    for(let row=heading.parentElement,depth=0;row&&depth<4;row=row.parentElement,depth++){
      if(row!==root&&!root.contains(row))break;
      const balances=[...row.querySelectorAll('span,[data-qm-mask="true"]')].filter(e=>e.childElementCount===0&&visible(e)&&/^\$\s*\d[\d,]*\.\d{2}$/.test(e.textContent.trim()));
      if(balances.length>1)return {reason:'ADD_BALANCE_AMBIGUOUS'};
      if(balances.length===1)return {row,heading,balance:balances[0]};
      if(row===root)break;
    }
    return {reason:'ADD_BALANCE_MISSING'};
  }
  function headingPlacement(row,heading,balance,width,height){
    const left=Math.max(row.left,heading.right+8),right=Math.min(row.right,balance.left-8);
    if(right-left<width||row.bottom<=row.top||Math.min(heading.bottom,balance.bottom)<=Math.max(heading.top,balance.top))return null;
    const x=(left+right-width)/2,y=(row.top+row.bottom-height)/2;
    return {left:x,top:y,right:x+width,bottom:y+height};
  }
  async function acquireGiftCard(source='clipboard'){
    // No cross-origin or background acquisition. Credentials stay in the
    // current explicit operation; future sources require separate authorization.
    if(source!=='clipboard')return null;
    return parsePair(await navigator.clipboard.readText());
  }
  function cartContext(){return new URLSearchParams(location.search).get('cartId');}
  function normalizeLimit(value){return Number.isInteger(value)&&value>=1&&value<=5?value:5;}
  function selectedCount(root){
    const heads=giftHeadings(root);
    if(heads.length!==1)return null;
    const text=heads[0].textContent.trim().replace(/\s+/g,' ');
    const match=text.match(/^Gift cards\s*\(\s*(\d+)\s+selected\s*\)$/);
    if(match){const n=Number(match[1]);return Number.isSafeInteger(n)&&n>=0&&n<=10000?n:null;}
    // A bare heading is not proof of zero. Require complete matching controls.
    const removals=[...root.querySelectorAll(REMOVE)],checks=[...root.querySelectorAll('input[type="checkbox"][name^="select gift card ending in "]')];
    if(!removals.length||removals.length!==checks.length||[...removals,...checks].some(e=>!visible(e)))return null;
    const ids=removals.map(e=>/^Remove gift card ending in (\d{4})$/.exec(label(e)||'')?.[1]);
    const selected=checks.map(e=>/^select gift card ending in (\d{4})$/.exec(e.name||'')?.[1]);
    if(ids.some(x=>!x)||selected.some(x=>!x)||new Set(ids).size!==ids.length||new Set(selected).size!==selected.length||!ids.every(x=>selected.includes(x))||checks.some(e=>typeof e.checked!=='boolean'))return null;
    return checks.filter(e=>e.checked).length;
  }
  function capacityDecision(count,limit){
    return !Number.isSafeInteger(count)||count<0?'CAPACITY_UNKNOWN':count>=normalizeLimit(limit)?'CAPACITY_LIMIT':'CAPACITY_READY';
  }
  function permitValid(permit,cart,field,now,liveCount,liveHeading){
    return !!permit&&!!cart&&permit.cart===cart&&now>=permit.at&&now-permit.at<=30000&&!!field&&(!permit.field||permit.field===field)&&(!liveHeading||liveCount===permit.count);
  }
  function currentLimit(){return Math.min(maxActive,normalizeLimit(get('maxActiveGC',maxActive)));}
  function capacityFor(field,context){
    if(!field)return capacityDecision(context?.root?selectedCount(context.root):null,currentLimit());
    const liveHeading=giftHeadings(document).length>0;
    const liveCount=liveHeading?selectedCount(document):null;
    if(!permitValid(capacityPermit,cartContext(),field,performance.now(),liveCount,liveHeading)||!paymentContainer(field))return 'CAPACITY_UNKNOWN';
    capacityPermit.field=field;
    return capacityDecision(capacityPermit.count,currentLimit());
  }
  function armCapacity(context){
    capacityPermit=null;
    const count=context?.root?selectedCount(context.root):null,cart=cartContext();
    if(!cart||capacityDecision(count,currentLimit())!=='CAPACITY_READY')return false;
    capacityPermit={cart,count,at:performance.now(),field:null};
    return true;
  }
  function capacityNative(e){
    if(!e.isTrusted||[host,pasteHost,settingsHost,launcherHost].includes(e.target))return;
    if(e.type==='click'){
      const button=e.target.closest?.('button'),context=payment()?null:addContext();
      if(button&&context?.add===button){armCapacity(context);return;}
      const field=payment(),form=field&&paymentContainer(field);
      if(!form||!form.contains(e.target)||button?.matches('button[aria-label="Back to wallet"],button[aria-label="close wallet panel"],button[type="submit"]'))capacityPermit=null;
    }else if(e.target.matches?.('input[type="checkbox"][name^="select gift card ending in "]')||!payment()){
      capacityPermit=null;requestAnimationFrame(()=>{if(!disposed){layoutHelpers();publishDebug();}});
    }
  }
  function capacityMessage(code){return code==='CAPACITY_LIMIT'?'Gift card limit reached. Remove or deselect a card first.':'Selected gift card count unavailable. Return to the wallet and reopen the payment form.';}
  function inventoryEvidence(root){
    if(!root)return null;
    const nodes=[...root.querySelectorAll(REMOVE)];
    if(!nodes.length||nodes.some(e=>!visible(e)||!/^Remove gift card ending in \d{4}$/.test(label(e))))return null;
    const ids=nodes.map(e=>label(e).slice(-4));
    return new Set(ids).size===ids.length?ids.sort():null;
  }
  function observeWallet(root){
    const cart=cartContext(),ids=inventoryEvidence(root);
    if(!cart||!ids||unsaved().length||busy||pasting){walletSeen=null;return;}
    const now=performance.now(),sig=ids.join(',');
    if(!walletSeen||walletSeen.cart!==cart||walletSeen.sig!==sig){walletSeen={cart,sig,at:now};return;}
    if(now-walletSeen.at>=250)walletBefore={cart,ids,at:now};
  }
  function additionVerified(before,after,target){
    return Array.isArray(before)&&Array.isArray(after)&&before.length>0&&
      new Set(before).size===before.length&&new Set(after).size===after.length&&
      !before.includes(target)&&after.length===before.length+1&&
      after.includes(target)&&before.every(x=>after.includes(x));
  }
  function rectOverlap(a,b){return a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top;}
  function safeRect(candidate,obstacles,vw,vh){
    return candidate.left>=4&&candidate.top>=4&&candidate.right<=vw-4&&candidate.bottom<=vh-4&&!obstacles.some(r=>rectOverlap(candidate,r));
  }
  function headingCandidates(row,heading,balance,width,height){
    const preferred=headingPlacement(row,heading,balance||{left:row.right,top:heading.top,bottom:heading.bottom},width,height);
    const y=(heading.top+heading.bottom-height)/2;
    return [preferred,...[heading.right+8,row.right-width-8].filter(x=>x>=heading.right+8&&x>=row.left&&x+width<=row.right-4).map(left=>({left,top:y,right:left+width,bottom:y+height}))].filter(Boolean);
  }
  function placementControls(){
    const interactive='button,input,select,textarea,a,label,h1,h2,h3,h4,h5,h6,[role="heading"],[role="button"],[role="link"],[role="alert"],[tabindex]';
    return [...document.querySelectorAll(interactive+',p,span,div')].filter(e=>e.matches(interactive)||e.childElementCount===0&&e.textContent.trim()).map(e=>({e,r:e.getBoundingClientRect()}));
  }
  function placementObstacles(candidates,controls,helpers){
    const obstacles=controls.filter(({e,r})=>candidates.some(c=>rectOverlap(c,r))&&visible(e)).map(({r})=>r);
    for(const helper of helpers)if(visible(helper))obstacles.push(helper.getBoundingClientRect());
    return obstacles;
  }
  function setChanged(obj,key,value){if(obj[key]!==value)obj[key]=value;}
  function layoutPaste(controls=placementControls()) {
    const field=payment(),w=field?null:wallet(),context=field?null:addContext(w);
    if(w)observeWallet(w);
    fallbackReason='NONE';capacityState=capacityFor(field,context);
    const hide=code=>{setChanged(pasteHost.style,'display','none');overlayState(code);};
    if(disposed||(!field&&!context?.root)){fallbackReason=context?.reason||'PASTE_NO_CONTEXT';return hide('PASTE_NO_CONTEXT');}
    const parent=field?paymentContainer(field):context.root,anchor=field||context.add;
    if(!parent)return hide('PASTE_NO_CONTAINER');
    if(!anchor||unsaved().length||dialogs().some(d=>!d.contains(anchor)))return hide('PASTE_BLOCKED');
    const group=field?null:headingRow(parent);
    const heads=field?[...parent.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"],span,div')].filter(e=>e.childElementCount===0&&visible(e)&&e.textContent.trim()==='Add a payment method'):group.row?[group.heading]:giftHeadings(parent);
    if(heads.length!==1){fallbackReason=heads.length?'ADD_HEADING_AMBIGUOUS':'ADD_HEADING_MISSING';return hide('PASTE_NO_SAFE_SPACE');}
    const heading=heads[0],h=heading.getBoundingClientRect(),candidates=[];
    // Same heading band in both views; never fall back to unrelated inputs.
    for(let row=group?.row||heading.parentElement,depth=0;row&&depth<4&&(row===parent||parent.contains(row));row=row.parentElement,depth++){
      const rect=row.getBoundingClientRect(),band={left:rect.left,right:rect.right,top:h.top,bottom:h.bottom};
      candidates.push(...headingCandidates(band,h,group?.balance?.getBoundingClientRect(),ADD_WIDTH,ADD_HEIGHT));
      if(group?.row||row===parent)break;
    }
    const obstacles=placementObstacles(candidates,controls,[host,settingsHost,snack,launcherHost]);
    const placement=candidates.find(r=>safeRect(r,obstacles,innerWidth,innerHeight));
    if(!placement){fallbackReason='PASTE_NO_SAFE_SPACE';return hide('PASTE_NO_SAFE_SPACE');}
    mount(pasteHost,parent);
    setChanged(pasteHost.style,'left',placement.left+'px');setChanged(pasteHost.style,'top',placement.top+'px');setChanged(pasteHost.style,'display','block');
    const actual=pasteHost.getBoundingClientRect();
    if(!safeRect(actual,obstacles,innerWidth,innerHeight)||Math.abs(actual.left-placement.left)>2||Math.abs(actual.top-placement.top)>2){fallbackReason='PASTE_NO_SAFE_SPACE';return hide('PASTE_NO_SAFE_SPACE');}
    setChanged(pasteButton,'disabled',pasting||busy||tipping||unresolvedSave||capacityState!=='CAPACITY_READY');
    const reason=unresolvedSave?'Previous save not confirmed. Inspect Walmart before reloading.':capacityState!=='CAPACITY_READY'?capacityMessage(capacityState):'';
    setChanged(pasteHost,'title',reason);setChanged(pasteButton,'title',reason);setChanged(pasteButton.style,'opacity',pasteButton.disabled?'0.5':'1');
    overlayState(field?'PASTE_PRIMARY':group.row&&placement===candidates[0]?'ADD_HEADING_READY':'ADD_FALLBACK_READY');
  }
  function fill(e,value) {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,value);
    e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));
  }
  function exactSave(field,pin){
    const forms=[...document.querySelectorAll('form#single-form-add-payment')];
    if(forms.length!==1||field.form!==forms[0]||pin.form!==forms[0])return null;
    const candidates=[...document.querySelectorAll(SAVE)].filter(e=>visible(e)&&e.form===forms[0]&&e.textContent.trim()==='Save card');
    return candidates.length===1&&actionable(candidates[0])?candidates[0]:null;
  }
  pasteButton.onclick=async()=>{
    if(disposed||pasting||busy||tipping||unsaved().length)return;
    if(unresolvedSave){log('SAVE_FENCED');notify('Previous save not confirmed. Inspect Walmart before reloading.');return;}
    const initialField=payment(),context=initialField?null:addContext(),initialWallet=initialField?null:wallet(),add=context?.add;
    if(!initialField&&!add)return;
    if(dialogs().some(d=>!d.contains(initialField||add)))return;
    const cart=cartContext();
    if(!cart)return;
    const initialCapacity=capacityFor(initialField,context);
    if(initialCapacity!=='CAPACITY_READY'){log(initialCapacity);notify(capacityMessage(initialCapacity));return;}
    const cached=walletBefore&&walletBefore.cart===cart&&performance.now()-walletBefore.at<30000?walletBefore.ids:null;
    const before=initialField?cached:initialWallet?inventoryEvidence(initialWallet):null;
    pasting=true;pasteOutcome='paste_failed';const token=++epoch;log('paste_start');layoutPaste();
    let submitted=false;
    const check=()=>!disposed&&token===epoch&&cartContext()===cart&&!unsaved().length;
    const fail=code=>{pasteOutcome=code;log(code);throw Error(code);};
    try{
      const pair=await acquireGiftCard();
      if(!pair){pasteOutcome='paste_invalid';log('paste_invalid');notify('Clipboard does not contain a recognized gift card.');return;}
      if(!check())fail('SAVE_CONTEXT_CHANGED');
      if(before?.includes(pair.card.slice(-4))){pasteOutcome='SAVE_DUPLICATE';log(pasteOutcome);notify('Card ending already present. Inspect the wallet.');return;}
      if(!initialField){
        const current=addContext();
        if(current.root!==context.root||current.add!==add||dialogs().some(d=>!d.contains(add)))fail('ADD_OPEN_FAILED');
        if(!armCapacity(current))fail(capacityFor(null,current));
        helperClick(add);log('ADD_OPENED');
      }
      const field=initialField||await waitFor(()=>{if(!check())fail('SAVE_CONTEXT_CHANGED');return payment();});
      if(!check()||payment()!==field||field.value.trim())fail('SAVE_FIELDS_CHANGED');
      const formCapacity=capacityFor(field,null);if(formCapacity!=='CAPACITY_READY')fail(formCapacity);
      fill(field,pair.card);
      const pin=await waitFor(()=>{
        if(!check()||payment()!==field||field.value.replace(/\D/g,'')!==pair.card)fail('SAVE_FIELDS_CHANGED');
        const form=paymentContainer(field);
        if(!form)return null;
        const a=[...form.querySelectorAll('[data-automation-id="cvv"] input[name="cvv"][maxlength="4"]')].filter(e=>actionable(e)&&[...e.labels||[]].some(l=>/^PIN \(4 digits\)\s*\*?$/.test(l.textContent.trim())));
        return a.length===1?a[0]:null;
      });
      if(pin.value||!check()||payment()!==field||!actionable(pin))fail('SAVE_FIELDS_CHANGED');
      fill(pin,pair.pin);log('paste_filled');
      const validFields=()=>check()&&payment()===field&&field.value.replace(/\D/g,'')===pair.card&&pin.value===pair.pin&&actionable(field)&&actionable(pin)&&!dialogs().some(d=>!d.contains(field));
      const save=await waitFor(()=>{if(!validFields())fail('SAVE_FIELDS_CHANGED');return exactSave(field,pin);},3000).catch(e=>{if(pasteOutcome==='paste_failed')fail('SAVE_NOT_READY');throw e;});
      if(!validFields()||exactSave(field,pin)!==save)fail('SAVE_CONTEXT_CHANGED');
      const finalCapacity=capacityFor(field,null);if(finalCapacity!=='CAPACITY_READY')fail(finalCapacity);
      log('SAVE_READY');submitted=true;unresolvedSave=true;capacityPermit=null;log('SAVE_CLICK');save.click();
      // No retry. Success requires a new unique matching wallet identity and
      // preserved pre-submit inventory, stable across two observations.
      if(!before||before.includes(pair.card.slice(-4))){pasteOutcome='SAVE_BASELINE_MISSING';log(pasteOutcome);notify('Save requested. Check Walmart to confirm addition.');return;}
      let since=null;
      try{
        await waitFor(()=>{
          if(!check())fail('SAVE_CONTEXT_CHANGED');
          const root=wallet(),after=inventoryEvidence(root);
          if(!root||payment()||!additionVerified(before,after,pair.card.slice(-4))){since=null;return false;}
          if(since===null)since=performance.now();
          return performance.now()-since>=500;
        },6500);
      }catch{pasteOutcome='SAVE_UNCERTAIN';log(pasteOutcome);notify('Save not confirmed. Inspect the wallet before retrying.');return;}
      unresolvedSave=false;pasteOutcome='SAVE_VERIFIED';log(pasteOutcome);
      // Clipboard read/compare/write is not atomic; do not erase a newer copy.
      // Retain clipboard until ownership and native acknowledgement are proven.
      log('CLIPBOARD_RETAINED');notify('Gift card added.');
    }catch{
      if(pasteOutcome==='paste_failed')pasteOutcome=submitted?'SAVE_UNCERTAIN':'paste_failed';
      log(pasteOutcome);notify(submitted?'Save not confirmed. Inspect the wallet.':pasteOutcome.startsWith('CAPACITY_')?capacityMessage(pasteOutcome):'Gift card not saved. Inspect the payment form.');
    }finally{capacityPermit=null;walletBefore=null;walletSeen=null;saveSummary('PASTE');pasting=false;layoutPaste();publishDebug();}
  };
  // Delivery tip: bounded one-shot, local only, never submit an order.
  let autoTip=get('autoTipZero',true)!==false, tipping=false, tipState='IDLE';
  let tipLocal=new Set(), manualTip=false,tipEpoch=-1;
  function tipStatus(code){if(tipState!==code){tipState=code;log(code);}}
  function tipContext(){
    if(!/^\/(?:en\/)?checkout\//.test(location.pathname))return null;
    const exact=(root,selector,text)=>[...root.querySelectorAll(selector)].filter(e=>visible(e)&&e.childElementCount===0&&e.textContent.trim()===text);
    if(exact(document,'h1,h2,h3,h4,span,div,p','Delivery from store').length!==1)return null;
    const titles=exact(document,'h1,h2,h3,h4,span,div,p,label','Driver tip (optional):');
    if(titles.length!==1)return null;
    for(let root=titles[0].parentElement;root&&root!==document.body;root=root.parentElement){
      const controls=[...root.querySelectorAll('button[data-testid^="tipping-option-"],button[aria-label^="Custom tip"]')].filter(visible);
      const custom=controls.filter(e=>e.getAttribute('data-testid')==='tipping-option-custom'||/^Custom tip \$\d+\.\d{2} edit amount selected$/.test(e.getAttribute('aria-label')||''));
      if(custom.length===1&&controls.length>1)return {root,title:titles[0],custom:custom[0]};
    }
    return null;
  }
  function tipAmount(ctx){
    const parent=ctx.title.parentElement;
    const amounts=[...parent.querySelectorAll('span,div')].filter(e=>visible(e)&&e.childElementCount===0&&/^\$\d+\.\d{2}$/.test(e.textContent.trim()));
    return amounts.length===1?amounts[0].textContent.trim():null;
  }
  function zeroVerified(ctx){
    return tipAmount(ctx)==='$0.00' && (ctx.custom.getAttribute('aria-label')==='Custom tip $0.00 edit amount selected'||ctx.custom.getAttribute('aria-pressed')==='true');
  }
  async function tipKey(){
    const cart=new URLSearchParams(location.search).get('cartId');
    if(!cart||cart.length>160||!crypto.subtle)return null;
    const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(cart));
    return 'tipAttempt:'+Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
  }
  function tipManual(e){
    if(!e.isTrusted||!e.target.closest)return;
    const ctx=tipContext();
    if(ctx&&ctx.root.contains(e.target)){
      const target=e.target.closest('button,input');
      if(target&&(target.matches('button[data-testid^="tipping-option-"],button[aria-label^="Custom tip"],input'))){manualTip=true;tipStatus('TIP_MANUAL');}
    }
  }
  function tipSafe(){return !disposed&&(!tipping||tipEpoch===epoch)&&autoTip&&!manualTip&&!busy&&!pasting&&!wallet()&&!payment()&&dialogs().length===0;}
  async function tipTick(){
    if(tipping||!tipSafe()){tipEvidence(!autoTip?'DISABLED':manualTip?'MANUAL':'BLOCKED');return;}
    const initial=tipContext();
    if(!initial){tipEvidence('MISSING');return;}
    tipEvidence('READY');
    tipping=true;tipEpoch=epoch;
    try{
      const key=await tipKey();
      if(!key){tipEvidence('NO_CART');tipStatus('TIP_STORAGE_UNAVAILABLE');return;}
      if(tipLocal.has(key)||GM_getValue(key,false)){tipMarker='ATTEMPT_EXISTS';tipEvidence('ATTEMPT_EXISTS');return;}tipMarker='MISSING';
      if(!tipSafe())return;
      const ctx=tipContext();
      if(!ctx||ctx.root!==initial.root)return;
      const amount=tipAmount(ctx);
      if(!amount){tipEvidence('NO_AMOUNT');tipStatus('TIP_AMBIGUOUS');return;}
      if(amount==='$0.00'){GM_setValue(key,true);tipLocal.add(key);tipStatus('TIP_ALREADY_ZERO');return;}
      if(!actionable(ctx.custom)||ctx.custom.getAttribute('data-testid')!=='tipping-option-custom'||ctx.custom.getAttribute('aria-label')!=='Custom tip'){tipStatus('TIP_AMBIGUOUS');return;}
      // Reserve attempt before any mutation. Browser lock prevents simultaneous
      // attempts in separate checkout tabs; fail closed when unavailable.
      if(!navigator.locks){tipLock='LOCK_UNAVAILABLE';tipStatus('TIP_STORAGE_UNAVAILABLE');return;}
      await navigator.locks.request('checkout-assist:'+key,{ifAvailable:true},async lock=>{
        tipLock=lock?'OK':'LOCK_BUSY';if(!lock||!tipSafe()||GM_getValue(key,false))return;
        const latest=tipContext();
        if(!latest||latest.custom!==ctx.custom||tipAmount(latest)!==amount)return;
        GM_setValue(key,true);
        if(GM_getValue(key,false)!==true){tipStatus('TIP_STORAGE_UNAVAILABLE');return;}
        tipMarker='ATTEMPT_EXISTS';tipLocal.add(key);tipStatus('TIP_ATTEMPTED');
        ctx.custom.click();
        const end=performance.now()+4000;
        while(performance.now()<end){
          if(!tipSafe()){tipStatus('TIP_FAILED');return;}
          const current=tipContext();
          if(current&&zeroVerified(current)){tipStatus('TIP_VERIFIED');return;}
          if(current){
            const inputs=[...current.root.querySelectorAll('input')].filter(e=>actionable(e)&&['number','text','tel'].includes(e.type)&&[...e.labels||[]].some(l=>/^(custom tip|tip amount|custom tip amount)$/i.test(l.textContent.trim())));
            if(inputs.length===1){
              const input=inputs[0];
              if(!tipSafe()){tipStatus('TIP_FAILED');return;}
              fill(input,'0');input.blur();
              await delay(350);
              const after=tipContext();
              if(after&&zeroVerified(after)){tipStatus('TIP_VERIFIED');return;}
              tipStatus('TIP_INPUT_UNVERIFIED');return;
            }
            if(inputs.length>1){tipStatus('TIP_AMBIGUOUS');return;}
          }
          await delay(100);
        }
        tipStatus('TIP_INPUT_UNVERIFIED');
      });
    }catch{tipStatus('TIP_FAILED');}
    finally{tipping=false;scheduleSnapshot();}
  }
  const launcherHost=document.createElement('div');
  launcherHost.style.cssText='position:fixed;left:8px;bottom:8px;z-index:2147483644;width:48px;height:48px';
  const launcherShadow=launcherHost.attachShadow({mode:'closed'});
  launcherShadow.innerHTML=`<style>:host{font:13px system-ui;color:#172333}button{display:grid;place-items:center;width:48px;height:48px;padding:0;border:0;border-radius:50%;background:transparent;cursor:pointer;opacity:.58}button:hover,button:focus-visible,button[aria-expanded=true]{opacity:1;background:#dce5ef}button:focus-visible{outline:2px solid #2458a6;outline-offset:1px}button:disabled{cursor:default}#hint{display:none;position:absolute;bottom:52px;left:4px;max-width:min(240px,calc(100vw - 24px));width:max-content;background:#303033;color:white;padding:8px 10px;border-radius:8px;pointer-events:none;overflow-wrap:anywhere}button:hover+#hint,button:focus-visible+#hint{display:block}button[aria-expanded=true]+#hint{display:none}</style><button id="launch" type="button" aria-label="Checkout Assist settings" aria-expanded="false" aria-describedby="hint"><svg viewBox="0 0 512 512" width="30" height="30" aria-hidden="true"> <rect width="512" height="512" rx="112" fill="#0B7DFF" /> <rect x="126" y="156" width="260" height="200" rx="28" fill="none" stroke="#FFFFFF" stroke-width="24" /> <path d="M128 220H384" stroke="#FFFFFF" stroke-width="24" stroke-linecap="round" /> <g fill="#FFFFFF"> <rect x="166" y="266" width="18" height="66" rx="9" /> <rect x="206" y="266" width="18" height="66" rx="9" /> <rect x="247" y="266" width="18" height="66" rx="9" /> <rect x="288" y="266" width="18" height="66" rx="9" /> <rect x="328" y="266" width="18" height="66" rx="9" /> </g> </svg></button><span id="hint" role="tooltip">Checkout Assist v0.1.15</span>`;
  const launcher=launcherShadow.getElementById('launch'),hint=launcherShadow.getElementById('hint');
  function updateLauncher(){
    const state=busy?'Removing cards':pasting?'Adding card':unresolvedSave?'Save not confirmed':capacityState==='CAPACITY_LIMIT'?'Card limit reached':capacityState==='CAPACITY_READY'?'Ready':'Active';
    const summary='Checkout Assist v0.1.15 · '+state;
    if(hint.textContent!==summary)hint.textContent=summary;
    launcher.disabled=busy||pasting||tipping;
    const status=settings.getElementById('runtime'),message=summary+' · '+overlay+' · '+(lastSummary()||'No recorded operation');
    if(status.textContent!==message)status.textContent=message;
  }
  function resolveLauncherRoot(body,root,restricted,modals,isVisible){
    if(restricted&&!root||modals.some(d=>!root||!d.contains(root)))return null;
    const scope=root||body;
    return isVisible(scope)?scope:null;
  }
  function launcherRoot(){
    const field=payment(),w=field?null:wallet(),root=field?paymentContainer(field):w;
    const restricted=!!field||!!w||new URLSearchParams(location.search).get('wv')==='single_add_payment_form'||[...document.querySelectorAll(CLOSE+',button[aria-label="Back to wallet"]')].some(visible);
    return resolveLauncherRoot(document.body,root,restricted,dialogs(),visible);
  }
  function launcherCandidates(bounds,vw,vh){
    const left=Math.max(8,bounds.left+8),bottom=Math.min(vh-8,bounds.bottom-8);
    return [0,56,112,168].map(offset=>({left,right:left+48,top:bottom-offset-48,bottom:bottom-offset})).filter(r=>r.right<=Math.min(vw-4,bounds.right-4)&&r.top>=Math.max(4,bounds.top+4));
  }
  function sameLauncherContext(root){
    return !!root&&launcherHost.parentElement===root&&settingsHost.parentElement===root&&visible(root);
  }
  function launcherHit(rect){
    const target=document.elementFromPoint((rect.left+rect.right)/2,(rect.top+rect.bottom)/2);
    return target===launcherHost||launcherHost.contains(target);
  }
  function layoutLauncher(controls=placementControls()){
    if(disposed)return false;
    const root=launcherRoot();
    const hide=()=>{closeSettings(false);setChanged(launcherHost,'hidden',true);return false;};
    if(!root||unsaved().length)return hide();
    if(!sameLauncherContext(root)){
      closeSettings(false);mount(launcherHost,root);mount(settingsHost,root);
    }
    const bounds=root===document.body?{left:0,top:0,right:innerWidth,bottom:innerHeight}:root.getBoundingClientRect();
    const candidates=launcherCandidates(bounds,innerWidth,innerHeight);
    const obstacles=placementObstacles(candidates,controls,[host,pasteHost,snack]);
    for(const placement of candidates){
      if(!safeRect(placement,obstacles,innerWidth,innerHeight))continue;
      setChanged(launcherHost.style,'left',placement.left+'px');setChanged(launcherHost.style,'bottom',(innerHeight-placement.bottom)+'px');
      setChanged(launcherHost,'hidden',false);
      const actual=launcherHost.getBoundingClientRect();
      if(!safeRect(actual,obstacles,innerWidth,innerHeight)||Math.abs(actual.left-placement.left)>2||Math.abs(actual.top-placement.top)>2||!launcherHit(actual))continue;
      setChanged(settingsHost.style,'left',placement.left+'px');
      setChanged(settingsHost.style,'bottom',(innerHeight-placement.top+8)+'px');
      const panel=settings.getElementById('pane');
      setChanged(panel.style,'maxWidth',Math.max(0,Math.min(innerWidth,bounds.right)-placement.left-8)+'px');
      setChanged(panel.style,'maxHeight',Math.max(0,placement.top-Math.max(0,bounds.top)-16)+'px');
      if(busy||pasting||tipping)closeSettings(false);
      if(!settingsHost.hidden&&!settingsFits(root))closeSettings(false);
      return true;
    }
    return hide();
  }
  function settingsFits(root){
    const r=settingsHost.getBoundingClientRect(),b=root===document.body?{left:0,top:0,right:innerWidth,bottom:innerHeight}:root.getBoundingClientRect();
    return r.width>=160&&r.height>=80&&r.left>=Math.max(0,b.left)&&r.top>=Math.max(0,b.top)&&r.right<=Math.min(innerWidth,b.right)&&r.bottom<=Math.min(innerHeight,b.bottom);
  }
  function layoutHelpers(){const controls=placementControls();layoutLauncher(controls);layoutPaste(controls);updateLauncher();}
  const settingsHost=document.createElement('div');
  settingsHost.style.cssText='position:fixed;left:8px;bottom:64px;z-index:2147483646';
  settingsHost.hidden=true;
  const settings=settingsHost.attachShadow({mode:'closed'});
  settings.innerHTML='<style>:host{font:14px system-ui;color:#182033}*{box-sizing:border-box}section{padding:16px;background:#f4f7ff;border-radius:20px;box-shadow:0 3px 14px #0003;width:min(320px,calc(100vw - 16px));max-height:min(70vh,calc(100vh - 80px));overflow:auto}button,select{font:inherit;border:1px solid #687281;background:transparent;color:#173c75;border-radius:20px;min-height:48px;padding:8px 12px;cursor:pointer}button[aria-pressed=true]{background:#d7e3ff}button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #2458a6;outline-offset:2px}header{display:flex;align-items:center;justify-content:space-between;gap:8px}h2{font-size:16px;margin:0}h3{font-size:13px;margin:16px 0 4px}p{font-size:12px;overflow-wrap:anywhere;margin:6px 0}fieldset{border:0;padding:0;margin:10px 0}label{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px}label input{width:20px;height:20px;flex:none}select{max-width:120px}#close{min-width:48px}details{margin-top:12px}summary{cursor:pointer;min-height:48px;display:flex;align-items:center}</style><section id="pane" role="region" aria-label="Checkout Assist settings"><header><h2>Checkout Assist</h2><button id="close" type="button" aria-label="Close settings">×</button></header><p id="runtime"></p><h3>Checkout</h3><label for="maxActive">Maximum active gift cards<select id="maxActive"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></label><label for="autoTip">Default store delivery tip to $0<input id="autoTip" type="checkbox"></label><h3>Behaviour</h3><label for="autoRecover">Recover helper-induced interruptions<input id="autoRecover" type="checkbox"></label><p>Only positively attributed helper interruptions. Native exits and confirmations remain yours.</p><p>Clipboard retained after addition.</p><details><summary>Diagnostics</summary><label for="profile">Profile<select id="profile"><option>Standard</option><option>Enhanced</option><option>Trace</option></select></label><label for="expose">Expose sanitized diagnostics to GPT<input id="expose" type="checkbox"></label><p>Local, up to 500 events for seven days.</p><button id="export">Export JSON</button> <button id="clearLog">Clear log</button></details></section>';
  function refreshSettings(){
    settings.getElementById('autoRecover').checked=autoRecover;
    settings.getElementById('autoTip').checked=autoTip;settings.getElementById('expose').checked=expose;
    settings.getElementById('maxActive').value=String(maxActive);settings.getElementById('profile').value=profile;updateLauncher();
  }
  function openSettings(){
    if(disposed||busy||pasting||tipping||unsaved().length||!layoutLauncher())return;
    const root=launcherRoot();if(!sameLauncherContext(root))return;
    refreshSettings();setChanged(settingsHost,'hidden',false);launcher.setAttribute('aria-expanded','true');
    if(!settingsFits(root)){closeSettings(false);return;}
    settings.getElementById('close').focus({preventScroll:true});
    if(settings.activeElement!==settings.getElementById('close'))closeSettings(false);
  }
  function closeSettings(restore=false){
    const wasOpen=!settingsHost.hidden;
    setChanged(settingsHost,'hidden',true);
    if(launcher.getAttribute('aria-expanded')!=='false')launcher.setAttribute('aria-expanded','false');
    if(wasOpen&&restore&&!launcherHost.hidden&&sameLauncherContext(launcherRoot())&&visible(launcherHost)&&!launcher.disabled)launcher.focus({preventScroll:true});
  }
  launcher.onclick=()=>{if(settingsHost.hidden)openSettings();else closeSettings(true);};
  function settingsOutside(e){if(!settingsHost.hidden&&!e.composedPath().includes(settingsHost)&&!e.composedPath().includes(launcherHost))closeSettings(false);}
  function settingsEscape(e){if(e.key==='Escape'&&!settingsHost.hidden&&e.composedPath().some(n=>n===settingsHost||n===launcherHost)){e.stopPropagation();e.preventDefault();closeSettings(true);}}
  settings.getElementById('maxActive').onchange=e=>{maxActive=normalizeLimit(Number(e.target.value));put('maxActiveGC',maxActive);capacityPermit=null;layoutHelpers();publishDebug();};
  function chooseProfile(name){if(!diagnosticProfiles.has(name))return;profile=name;traceUntil=name==='Trace'?Date.now()+120000:0;put('diagnosticProfile',name);settings.getElementById('profile').value=name;scheduleSnapshot();}
  settings.getElementById('profile').onchange=e=>chooseProfile(e.target.value);
  settings.getElementById('autoRecover').onchange=e=>{autoRecover=e.target.checked;put('autoRecoverHelper',autoRecover);scheduleSnapshot();};
  settings.getElementById('autoTip').onchange=e=>{autoTip=e.target.checked;put('autoTipZero',autoTip);if(autoTip)void tipTick();};
  settings.getElementById('expose').onchange=e=>{expose=e.target.checked;put('exposeDiagnostics',expose);publishDebug();};
  settings.getElementById('close').onclick=()=>closeSettings(true);
  settings.getElementById('export').onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify({events:safeEvents(),timeline,snapshot:snapshotText,profile},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='checkout-assist-diagnostics.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  settings.getElementById('clearLog').onclick=()=>{put('events',[]);put('lastSummary',null);timeline=[];diagnosticDropped=0;diagnosticDirty=true;flushTimeline();scheduleSnapshot();publishDebug();settings.getElementById('clearLog').textContent='Cleared';};
  GM_registerMenuCommand('Checkout Assist settings',openSettings);
  for(const name of diagnosticProfiles)GM_registerMenuCommand('Diagnostics: '+name,()=>chooseProfile(name));
  protectPointer(shadow);protectPointer(ps);
  for(const root of [settings,launcherShadow])for(const type of ['pointerdown','mousedown','click'])root.addEventListener(type,e=>e.stopPropagation());
  document.addEventListener('pointerdown',settingsOutside,true);document.addEventListener('keydown',settingsEscape,true);
  for(const type of ['click','input','change'])document.addEventListener(type,capacityNative,true);
  GM_registerMenuCommand('Add / Paste and Save GC',()=>{void pasteButton.onclick();});
  GM_registerMenuCommand('Toggle expanded diagnostics',()=>{const expanded=report.style.height==='2px';report.style.width=expanded?'min(95vw,640px)':'2px';report.style.height=expanded?'25vh':'2px';report.style.overflow=expanded?'auto':'hidden';});
  GM_registerMenuCommand('Toggle automatic $0 delivery tip',()=>{autoTip=!autoTip;put('autoTipZero',autoTip);if(autoTip)void tipTick();});
  document.addEventListener('click',tipManual,true);
  document.addEventListener('input',tipManual,true);
  for(const type of ['pointerdown','keydown','click'])document.addEventListener(type,nativeNavigation,true);
  window.addEventListener('popstate',historyNavigation);
  document.addEventListener('focusin',focusObserved,true);
  for(const type of ['click','focusin','focusout','input','change'])document.addEventListener(type,diagnosticInteraction,true);
  window.addEventListener('error',diagnosticError);window.addEventListener('unhandledrejection',diagnosticError);
  let pending = false;
  const observer = new MutationObserver(records => {
    observerCalls++;observerRecords+=records.length;
    if (disposed || !records.some(r => r.target !== report && !report.contains(r.target) && r.target !== snack && !snack.contains(r.target) && r.target !== host && r.target !== pasteHost && r.target !== settingsHost && r.target !== launcherHost && !host.contains(r.target) && !pasteHost.contains(r.target))) return;
    observerRelevant++;
    if(profile==='Trace'&&Date.now()<traceUntil){for(const change of records.slice(0,20)){const kind=targetKind(change.target);if(kind!=='NONE')record('MUTATION',kind,change.type==='attributes'?'ATTR':change.type==='childList'?'CHILD':'TEXT',change.addedNodes.length+change.removedNodes.length);}}
    scheduleSnapshot();
    if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; if (!disposed) { dialogTick(); render(); layoutHelpers(); publishDebug(); void tipTick(); } }); }
  });
  observer.observe(document.body, {subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['disabled','aria-disabled','aria-hidden','hidden','class','style','aria-pressed','inert','aria-label','data-testid','data-dca-aid','data-qm-mask','type','role']});
  window.addEventListener('pagehide', () => { record('END','NONE','PAGEHIDE');flushTimeline();clearTimeout(snapshotTimer);for(const type of ['click','focusin','focusout','input','change'])document.removeEventListener(type,diagnosticInteraction,true);window.removeEventListener('error',diagnosticError);window.removeEventListener('unhandledrejection',diagnosticError);disposed = true; stop = true; document.removeEventListener('click',tipManual,true);document.removeEventListener('input',tipManual,true);for(const type of ['pointerdown','keydown','click'])document.removeEventListener(type,nativeNavigation,true);window.removeEventListener('popstate',historyNavigation);document.removeEventListener('focusin',focusObserved,true);observer.disconnect(); clearTimeout(timer); window.removeEventListener('resize',layoutHelpers); window.removeEventListener('scroll',layoutHelpers,true);document.removeEventListener('pointerdown',settingsOutside,true);document.removeEventListener('keydown',settingsEscape,true);for(const type of ['click','input','change'])document.removeEventListener(type,capacityNative,true);capacityPermit=null; host.remove(); pasteHost.remove(); settingsHost.remove();launcherHost.remove(); report.remove();clearTimeout(snackTimer);snack.remove(); epoch++; }, {once:true});
  window.addEventListener('resize',layoutHelpers);
  window.addEventListener('scroll',layoutHelpers,true);
  record('START','NONE','BOOT');dialogTick(); render(); layoutHelpers(); publishDebug(); void tipTick(); scheduleSnapshot();
})();
