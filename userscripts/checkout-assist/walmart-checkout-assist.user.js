// ==UserScript==
// @name         Walmart Checkout Assist
// @namespace    https://github.com/dotsthewarlock/Walmart-GC
// @version      0.1.24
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
  // Pure lifecycle owner. The installed script and hosted unit tests use the
  // same contract; no DOM or userscript storage is reachable from this module.
  function createDismissalLifecycle(clock,schedule,cancelTimer){
    let current=null,timer=null,serial=0,marks=new WeakMap(),heldEscape=null;
    const clear=()=>{if(timer!==null)cancelTimer(timer);timer=null;current=null;};
    function begin(proof,onExpire){
      clear();current={...proof,id:++serial,at:clock(),phase:'tracking'};
      const expected=current;timer=schedule(()=>{if(current===expected){timer=null;onExpire(expected);}},410);
      return current;
    }
    function transition(proof,phase){if(current!==proof)return false;proof.phase=phase;return true;}
    function take(proof=current){if(current!==proof)return null;clear();return proof;}
    function valid(proof,context,now=clock()){
      return !!proof&&current===proof&&!!proof.cart&&proof.cart===context.cart&&proof.path===context.path&&proof.epoch===context.epoch&&now>=proof.at&&now-proof.at<=400&&context.visible;
    }
    return {begin,transition,take,valid,get current(){return current;},nextId:()=>++serial,mark:(d,state)=>marks.set(d,state),status:d=>marks.get(d),resetDialogs:()=>{marks=new WeakMap();},holdEscape:context=>{heldEscape=context;},get heldEscape(){return heldEscape;},releaseEscape:()=>{heldEscape=null;}};
  }
  // Submission ownership is document-local. Unknown native rejection
  // contracts must not release this fence; no credential or card identity is retained.
  function createSaveOutcome(){
    let state='IDLE',challenge=false;
    return {get state(){return state;},get locked(){return state==='PENDING'||state==='UNCERTAIN';},
      begin(){if(this.locked)return false;state='PENDING';return true;},
      uncertain(){if(state==='PENDING')state='UNCERTAIN';},
      verified(){if(state!=='PENDING')return false;state='VERIFIED';return true;},
      observeChallenge(active){if(challenge===active)return null;challenge=active;return active?'HUMAN_VERIFICATION_ACTIVE':'HUMAN_VERIFICATION_CLEARED';}};
  }
  function dismissalFenced(active,locked,policy){return active||locked&&policy!=='Stay';}
  if(typeof document==='undefined'&&typeof module==='object'&&module.exports){
    module.exports={createDismissalLifecycle,createSaveOutcome,dismissalFenced,uxPreference,uxPolicy};return;
  }
  const REMOVE = 'button[data-automation-id="delete"][aria-label^="Remove gift card ending in "]';
  const CLOSE = 'button[aria-label="close wallet panel"]';
  const CONFIRM = 'button[data-dca-aid="B:3B66EBF59F"]';
  const visible = e => !!e && e.isConnected && e.getClientRects().length > 0 && getComputedStyle(e).visibility === 'visible' && !e.closest('[hidden],[inert],[aria-hidden="true"]');
  const actionable = e => visible(e) && !e.disabled && e.getAttribute('aria-disabled') !== 'true';
  const delay = ms => new Promise(r => setTimeout(r, ms));
  const label = e => e.getAttribute('aria-label');
  const payment = (back=[...document.querySelectorAll('button[aria-label="Back to wallet"]')].filter(visible)) => {
    const fields = [...document.querySelectorAll('input#cc-number[autocomplete="cc-number"]')].filter(visible);
    return fields.length === 1 && back.length === 1 ? fields[0] : null;
  };
  function paymentContainer(field,known=field&&payment(),back=null){
    if(!field||known!==field)return null;
    back??=[...document.querySelectorAll('button[aria-label="Back to wallet"]')].filter(visible);
    if(back.length!==1)return null;
    for(let p=field.parentElement;p&&p!==document.body;p=p.parentElement){
      if(p.contains(back[0]) && [...p.querySelectorAll('h1,h2,h3,h4,[role="heading"],span,div')].some(e=>e.childElementCount===0&&visible(e)&&e.textContent.trim()==='Add a payment method'))return p;
    }
    return null;
  }
  const wallet = (field=payment(),view=new URLSearchParams(location.search).get('wv'),close=null) => {
    if(field||view==='single_add_payment_form')return null;
    close??=[...document.querySelectorAll(CLOSE)].filter(visible);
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
  let zero=true,busy=false,stop=false,status='',timer,disposed=false;
  // Walmart-inspired repository seed; neutral M3 semantic roles shared across helper surfaces.
  const palette='--gc-primary:#0071dc;--gc-hover:#0066c6;--gc-header:#0053e2;--gc-on-primary:#fff;--gc-surface:#fff;--gc-surface-low:#f5f5f5;--gc-text:#2e2f32;--gc-tonal:#e6f1fc;--gc-on-tonal:#004b91;--gc-outline:#737579;--gc-inverse:#2e2f32;--gc-on-inverse:#fff;';
  const host=document.createElement('div');
  host.style.cssText='position:fixed;z-index:2147483646;width:48px;height:48px;'+palette;
  host.hidden=true;
  const shadow=host.attachShadow({mode:'closed'});
  shadow.innerHTML=`<style>
    :host{font:14px system-ui;color:var(--gc-text)}*{box-sizing:border-box}[hidden]{display:none!important}
    button,select{font:inherit;border:1px solid var(--gc-outline);background:var(--gc-surface);color:var(--gc-text);border-radius:24px;min-height:48px;padding:8px 12px;cursor:pointer}
    button:disabled,input:disabled,select:disabled{opacity:.48;cursor:default}button:focus-visible,input:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid var(--gc-primary);outline-offset:2px}
    #launch{display:grid;place-items:center;width:48px;height:48px;padding:0;border:0;background:transparent;opacity:.65}
    #launch:hover,#launch:focus-visible,#launch[aria-expanded=true]{opacity:1;background:var(--gc-tonal)}
    #hint{display:none;position:absolute;bottom:52px;right:4px;max-width:min(240px,calc(100vw - 24px));width:max-content;background:var(--gc-inverse);color:var(--gc-on-inverse);padding:8px 10px;border-radius:8px;pointer-events:none;overflow-wrap:anywhere}
    #launch:hover+#hint,#launch:focus-visible+#hint{display:block}#launch[aria-expanded=true]+#hint{display:none}
    #pane{position:absolute;right:0;bottom:56px;padding:16px;background:var(--gc-surface);border:1px solid var(--gc-outline);border-radius:20px;box-shadow:0 3px 14px #0003;width:320px;overflow:auto;overscroll-behavior:contain}
    header{display:flex;align-items:center;justify-content:space-between;gap:8px;background:var(--gc-header);color:var(--gc-on-primary);margin:-16px -16px 8px;padding:4px 12px 4px 16px}h2{font-size:16px;margin:0}h3{font-size:13px;margin:12px 0 4px}p,#status{font-size:12px;overflow-wrap:anywhere;margin:6px 0}
    label{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:48px}label input{width:20px;height:20px;flex:none;accent-color:var(--gc-primary)}select{max-width:120px}
    label input[type=checkbox]{appearance:none;width:52px;height:32px;border:2px solid var(--gc-outline);border-radius:20px;background:var(--gc-surface);position:relative;margin:0;cursor:pointer}
    label input[type=checkbox]:before{content:'';position:absolute;width:16px;height:16px;top:6px;left:6px;border-radius:50%;background:var(--gc-outline)}
    label input[type=checkbox]:checked{background:var(--gc-primary);border-color:var(--gc-primary)}label input[type=checkbox]:checked:before{width:24px;height:24px;top:2px;left:22px;background:var(--gc-on-primary)}
    #uxDiscard{margin:0 0 6px;color:var(--gc-text);font-size:12px}
    .policy{border:0;padding:0;margin:0;display:flex;justify-content:flex-end;align-items:center;gap:0;min-height:48px}.policy legend{float:left;font-size:12px;margin-right:auto;padding:0}.policy label{flex:none}@media(max-width:360px){.policy{flex-wrap:wrap}.policy legend{width:100%;margin:0}.policy span{padding:0 6px}}.policy label{min-height:48px;position:relative;gap:0}.policy input{position:absolute;width:1px;height:1px;opacity:0}.policy span{display:grid;place-items:center;border:1px solid var(--gc-outline);padding:0 7px;height:40px;font-size:12px;cursor:pointer}.policy label+label span{border-left:0}.policy label:first-of-type span{border-radius:20px 0 0 20px}.policy label:last-of-type span{border-radius:0 20px 20px 0}.policy input:checked+span{background:var(--gc-tonal);color:var(--gc-on-tonal);font-weight:700}.policy input:focus-visible+span{outline:3px solid var(--gc-primary);outline-offset:2px}.policy input:disabled+span{opacity:.48}
    #close{width:48px;padding:0;border:0;background:transparent;color:inherit}#close:focus-visible{outline-color:var(--gc-on-primary)}#run:not(:disabled):hover,#run:not(:disabled):active{background:var(--gc-hover)}#run,#stop{width:100%;margin:6px 0}#run{background:var(--gc-primary);color:var(--gc-on-primary);border:0}#stop{background:var(--gc-tonal);color:var(--gc-on-tonal)}
    details{border-top:1px solid var(--gc-outline);margin-top:8px}summary{cursor:pointer;min-height:48px;display:flex;align-items:center;justify-content:space-between}summary:after{content:'▾'}details[open]>summary:after{content:'▴'}
    </style><button id="launch" type="button" aria-label="GC Wallet controls" aria-controls="pane" aria-expanded="false" aria-describedby="hint"><svg viewBox="0 0 512 512" width="30" height="30" aria-hidden="true"> <rect width="512" height="512" rx="112" fill="var(--gc-header)" /> <rect x="126" y="156" width="260" height="200" rx="28" fill="none" stroke="var(--gc-on-primary)" stroke-width="24" /> <path d="M128 220H384" stroke="var(--gc-on-primary)" stroke-width="24" stroke-linecap="round" /> <g fill="var(--gc-on-primary)"> <rect x="166" y="266" width="18" height="66" rx="9" /> <rect x="206" y="266" width="18" height="66" rx="9" /> <rect x="247" y="266" width="18" height="66" rx="9" /> <rect x="288" y="266" width="18" height="66" rx="9" /> <rect x="328" y="266" width="18" height="66" rx="9" /> </g> </svg></button><span id="hint" role="tooltip">Checkout Assist v0.1.24</span>
    <section id="pane" role="region" aria-label="GC Wallet" hidden><header><h2>GC Wallet</h2><button id="close" type="button" aria-label="Close GC Wallet">×</button></header>
    <div id="removal" hidden><label>Only $0 balance cards<input id="filter" type="checkbox" role="switch" checked></label><button id="run" type="button"></button><button id="stop" type="button" hidden>Stop after current action</button><div id="status" role="status" aria-live="polite"></div></div>
    <details id="prefs"><summary>Settings</summary><label for="maxActive">Maximum active gift cards<select id="maxActive"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select></label><label for="autoTip">Default store delivery tip to $0<input id="autoTip" type="checkbox"></label><label for="uxEnabled">UX enhancement<input id="uxEnabled" type="checkbox" role="switch"></label><div id="uxOptions" hidden><label for="uxKey">Popup keystroke<input id="uxKey" type="checkbox" role="switch"></label><label for="uxSilent">Popup silence<input id="uxSilent" type="checkbox" role="switch" aria-describedby="uxDiscard"></label><p id="uxDiscard">Leave discards unsaved changes.</p><div id="uxPolicies" hidden><fieldset class="policy"><legend>Unfocus</legend><label><input type="radio" name="policy0" value="Native"><span>Native</span></label><label><input type="radio" name="policy0" value="Leave"><span>Leave</span></label><label><input type="radio" name="policy0" value="Stay"><span>Stay</span></label></fieldset><fieldset class="policy"><legend>Back</legend><label><input type="radio" name="policy1" value="Native"><span>Native</span></label><label><input type="radio" name="policy1" value="Leave"><span>Leave</span></label><label><input type="radio" name="policy1" value="Stay"><span>Stay</span></label></fieldset><fieldset class="policy"><legend>Close</legend><label><input type="radio" name="policy2" value="Native"><span>Native</span></label><label><input type="radio" name="policy2" value="Leave"><span>Leave</span></label><label><input type="radio" name="policy2" value="Stay"><span>Stay</span></label></fieldset><fieldset class="policy"><legend>Escape</legend><label><input type="radio" name="policy3" value="Native"><span>Native</span></label><label><input type="radio" name="policy3" value="Leave"><span>Leave</span></label><label><input type="radio" name="policy3" value="Stay"><span>Stay</span></label></fieldset></div></div><details><summary>Diagnostics</summary><p id="runtime" role="status"></p><label for="profile">Profile<select id="profile"><option>Standard</option><option>Enhanced</option><option>Trace</option></select></label><label for="expose">Expose sanitized diagnostics to GPT<input id="expose" type="checkbox"></label><p>Local, up to 500 events for seven days.</p><button id="export">Export JSON</button> <button id="clearLog">Clear log</button></details></details></section>`;
  const $=id=>shadow.getElementById(id),launcher=$('launch'),pane=$('pane'),hint=$('hint');
  function mount(node,root){if(root&&node.parentElement!==root)root.append(node);}
  let phase='IDLE';
  function modalPending(p){return p==='AWAIT_CONFIRM'||p==='AWAIT_RESTORE';}
  function render(frame=renderContext()){
    const root=frame.wallet,blocked=disposed||frame.challenge||!root||frame.unsaved.length;
    if(blocked&&busy&&!modalPending(phase)&&!frame.unsaved.length)stop=true;
    const count=blocked?0:scan(root,zero).length;
    setChanged($('removal'),'hidden',blocked);
    setChanged($('run'),'textContent','Remove '+count+(count===1?' card':' cards'));
    setChanged($('run'),'disabled',blocked||busy||pasting||tipping||count===0);
    setChanged($('filter'),'disabled',busy||pasting||tipping);
    setChanged($('stop'),'hidden',!busy);
    setChanged($('status'),'textContent',status||(count?'':'No eligible gift cards.'));
  }
  $('filter').onchange=()=>{zero=$('filter').checked;status='';render();};
  $('stop').onclick=()=>{stop=true;status='Stopping after current action…';render();};
  $('run').onclick = async () => {
    if (disposed || busy || pasting || tipping || humanVerification() || unsaved().length) return;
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
          if (disposed || stop || humanVerification() || unsaved().length || interrupted) abort(disposed?'DISPOSED':stop?'CANCELLED':'INTERRUPTED');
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
        if (disposed || stop || interrupted || humanVerification() || unsaved().length || payment() || !actionable(c)) abort(disposed?'DISPOSED':stop?'CANCELLED':'CONFIRM_CONTEXT_CHANGED');
        const fresh=dialogs().filter(d=>!prior.has(d));
        if(fresh.length!==1 || !fresh[0].contains(c) || !deleteContract(fresh[0]) || [...fresh[0].querySelectorAll(CONFIRM)].filter(visible).length!==1) abort('CONFIRM_CONTEXT_CHANGED');
        const beforeOthers=[...current.querySelectorAll(REMOVE)].map(label).filter(x=>x!==id);
        phase='AWAIT_RESTORE';const confirmAt=performance.now();reportCheck('CONFIRM_CLICK');c.click();
        let absentSince=null;
        await waitFor(() => {
          if(disposed) abort('RESTORE_DISPOSED');
          if(humanVerification())abort('INTERRUPTED');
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
      if (!stop) { clearTimeout(timer); timer = setTimeout(() => { if (!busy) { status = ''; render(); } }, 2200); }
    } catch { phase='STOPPED';log('remove_failed'); status = 'Removed ' + done + '. Stopped; inspect wallet before retrying.'; }
    finally { saveSummary('REMOVE');busy = false; render(); publishDebug(); }
  };
  function abort(code){reportCheck(code);throw Error(code);}
  let operation=0, started=0;
  const allowed = new Set(['HUMAN_VERIFICATION_ACTIVE','HUMAN_VERIFICATION_CLEARED','paste_start','paste_invalid','paste_filled','paste_failed','dialog_seen','dialog_stay','dialog_leave','remove_start','remove_done','remove_failed','helper_pointer','native_navigation','dialog_pause','dialog_recovered','dialog_uncertain','focus_native','focus_helper','WAIT_DIALOG','WAIT_DELETE_CONTRACT','AMBIGUOUS_DIALOG','AMBIGUOUS_CONFIRM','WAIT_CONFIRM','CONFIRM_READY','IDENTITY_MISMATCH','CONFIRM_CLICK','REMOVAL_OBSERVED','WALLET_UNAVAILABLE','ELIGIBILITY_CHANGED','PREEXISTING_DIALOG','PREEXISTING_CONFIRM','DISPOSED','CANCELLED','INTERRUPTED','CONFIRM_CONTEXT_CHANGED','RESTORE_INTERRUPTED','WALLET_REPLACED','WAIT_RESTORE','WAIT_REMOVAL','CONFIRM_TIMEOUT','RESTORE_TIMEOUT','RESTORE_DISPOSED','RESTORE_PAYMENT_CONTEXT','RESTORE_UNSAVED','RESTORE_NAVIGATION','WAIT_REPLACEMENT_EVIDENCE','WAIT_RESTORE_INVENTORY','PASTE_NO_CONTEXT','PASTE_BLOCKED','PASTE_NO_CONTAINER','PASTE_NO_LABEL','PASTE_NO_REQUIRED','PASTE_NO_SPACE','PASTE_PRIMARY','PASTE_FALLBACK','TIP_ALREADY_ZERO','TIP_ATTEMPTED','TIP_VERIFIED','TIP_FAILED','TIP_AMBIGUOUS','TIP_MANUAL','TIP_STORAGE_UNAVAILABLE','TIP_INPUT_UNVERIFIED','ADD_CONTROL_READY','ADD_OPENED','ADD_OPEN_FAILED','SAVE_READY','SAVE_CLICK','SAVE_VERIFIED','SAVE_UNCERTAIN','SAVE_NOT_READY','SAVE_CONTEXT_CHANGED','SAVE_FIELDS_CHANGED','SAVE_BASELINE_MISSING','CLIPBOARD_RETAINED','PASTE_NO_SAFE_SPACE','ADD_HEADING_MISSING','ADD_HEADING_READY','SAVE_FENCED','SAVE_DUPLICATE','ADD_HEADING_AMBIGUOUS','ADD_BALANCE_MISSING','ADD_BALANCE_AMBIGUOUS','ADD_FALLBACK_READY','ADD_CONTEXT_MISSING','ADD_CONTEXT_AMBIGUOUS','CAPACITY_LIMIT','CAPACITY_UNKNOWN','CAPACITY_READY','DIALOG_NATIVE_PRIORITY','DIALOG_HELPER_RECOVERY','DIALOG_NATIVE_PROMPT','UX_UNFOCUS','UX_BACK','UX_CLOSE','UX_ESCAPE','UX_NATIVE','UX_STAY','UX_LEAVE','UX_KEY','UX_FENCED','UX_UNATTRIBUTED','UX_RESOLVED','UX_UNCONFIRMED','PLACE_LABEL_MISSING','PLACE_LABEL_AMBIGUOUS','PLACE_LABEL_CONTRACT','PLACE_GEOMETRY','PLACE_COLLISION','PLACE_VIEWPORT','PLACE_CLIPPED','PLACE_RENDER','PLACE_HIT','PLACE_COLLISION_CONTROL','PLACE_COLLISION_TEXT','PLACE_COLLISION_HELPER','UX_POINTER_DOWN','UX_POINTER_UP','UX_POINTER_CANCEL','UX_POINTER_CLICK','UX_FOCUS_OUT','UX_FOCUS_IN','UX_POINTER_TIMEOUT','UX_POINTER_SUPERSEDED','UX_POINTER_CLICK_REJECTED','UX_STAY_PREVENTED','UX_CLEAN','UX_NO_TRANSITION','UX_CANCELLED','UX_CONTEXT_LOST','UX_POLICY_CHANGED','UX_CONFIRMATION','UX_PANEL_RETAINED','UX_PANEL_CHANGED']);
  let storageReadsFailed=0, storageWritesFailed=0;
  const get = (key,fallback) => { try { return GM_getValue(key,fallback); } catch { storageReadsFailed++;return fallback; } };
  const put = (key,value) => { try { GM_setValue(key,value); } catch {storageWritesFailed++;} };
  function uxPreference(value,legacy,mode){
    const defaults={enabled:typeof legacy==='boolean'?legacy:mode===null||mode==='stay',key:true,silent:false,policies:['Stay','Leave','Leave','Leave']};
    if(!value||typeof value!=='object')return defaults;
    const valid=typeof value.enabled==='boolean'&&typeof value.key==='boolean'&&typeof value.silent==='boolean'&&Array.isArray(value.policies)&&value.policies.length===4&&value.policies.every(p=>['Native','Leave','Stay'].includes(p));
    return valid?{enabled:value.enabled,key:value.key,silent:value.silent,policies:[...value.policies]}:{...defaults,silent:false};
  }
  let ux=uxPreference(get('uxEnhancementV1',null),get('autoRecoverHelper',null),get('dialogMode',null));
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
  const diagnosticKinds=new Set(['STATE','CONTROL','MUTATION','CLICK','FOCUSIN','FOCUSOUT','INPUT','CHANGE','POLL','EXCEPTION','STORAGE','START','END','CHECK','INTENT','DECISION','OUTCOME','PLACEMENT']);
  const diagnosticTargets=new Set(['ADD','WALLET_CLOSE','REMOVE','CONFIRM','BACK','CARD','PIN','CARD_LABEL','CUSTOM_TIP','TIP_OPTION','TIP_INPUT','STAY','LEAVE','SAVE','OTHER_INPUT','OTHER_BUTTON','HELPER','DIALOG','NONE']);
  const diagnosticCodes=new Set([...allowed,'IDLE','READY','DISABLED','BLOCKED','MISSING','AMBIGUOUS','ATTEMPT_EXISTS','MANUAL','LOCK_UNAVAILABLE','LOCK_BUSY','CONTEXT_CHANGED','NO_CART','NO_CRYPTO','NO_AMOUNT','NO_CONTROL','PENDING','OK','FAIL','TIMEOUT','SCRIPT','NATIVE','BOOT','PAGEHIDE','ERROR','REJECTION','REMOVED','ADDED','REPLACED','ATTR','CHILD','TEXT','START','FINISHED','VISIBILITY','ACTIONABILITY','COUNT']);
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
    return {kind:x.kind,target:x.target,code:x.code,time:Math.round(x.time),session:bounded(x.session),seq:bounded(x.seq),op:bounded(x.op),n:bounded(x.n),ms:bounded(x.ms)};
  }
  function loadTimeline(){
    const raw=get('diagnosticTimeline',[]);
    return (Array.isArray(raw)?raw.slice(-1000):[]).map(x=>sanitizeRecord(x,Date.now())).filter(Boolean).slice(-500);
  }
  let diagnosticClearedAt=get('diagnosticClearedAt',0),pendingRows=[];
  let timeline=loadTimeline().filter(x=>x.time>diagnosticClearedAt);
  function flushTimeline(){
    if(diagnosticTimer){clearTimeout(diagnosticTimer);diagnosticTimer=0;}
    diagnosticClearedAt=Math.max(diagnosticClearedAt,Number(get('diagnosticClearedAt',0))||0);
    if(diagnosticDirty){diagnosticDirty=false;const rows=new Map(loadTimeline().filter(x=>x.time>diagnosticClearedAt).map(x=>[x.session+':'+x.seq,x]));for(const x of pendingRows)if(x.time>diagnosticClearedAt)rows.set(x.session+':'+x.seq,x);pendingRows=[];timeline=[...rows.values()].sort((a,b)=>a.time-b.time||a.session-b.session||a.seq-b.seq).slice(-500);put('diagnosticTimeline',timeline);}
    flushEvents();
  }
  function record(kind,target,code,n=0,ms=0){
    const row=sanitizeRecord({kind,target,code,time:Date.now(),session:diagnosticSession,seq:++diagnosticSeq,op:busy||pasting||tipping?operation:0,n,ms},Date.now());
    if(!row)return;
    const prior=timeline[timeline.length-1];
    if(prior&&prior.session===row.session&&prior.kind===kind&&prior.target===target&&prior.code===code&&prior.op===row.op&&prior.n===row.n&&row.time-prior.time<200){diagnosticDropped++;return;}
    const cutoff=row.time-604800000;
    while(timeline.length&&timeline[0].time<cutoff)timeline.shift();
    timeline.push(row);
    if(timeline.length>500){
      const noise=timeline.findIndex(x=>!['INTENT','DECISION','OUTCOME','PLACEMENT','CHECK','START','END'].includes(x.kind));
      timeline.splice(noise<0?0:noise,1);diagnosticDropped++;
    }
    pendingRows.push(row);if(pendingRows.length>500)pendingRows.shift();diagnosticDirty=true;if(!diagnosticTimer)diagnosticTimer=setTimeout(flushTimeline,1000);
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
    if([host,pasteHost].includes(e))return 'HELPER';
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
      const evidence=diagnosticSelectors.map(([name,selector])=>{
        const nodes=[...document.querySelectorAll(selector)],shown=nodes.filter(visible),ready=nodes.filter(actionable);
        return {name,total:nodes.length,visible:shown.length,ready:ready.length,ids:nodes.slice(0,12).map(anonymousElement).join(','),shown:shown.slice(0,6).map(anonymousElement).join(',')};
      });
      const counts=evidence.map(x=>x.name+':'+x.total+'/'+x.visible+'/'+x.ready+(profile==='Standard'?'':' ids='+x.shown));
      const candidateInputs=tc?[...tc.root.querySelectorAll('input')].filter(visible):[];
      const inputMeta=candidateInputs.slice(0,8).map(e=>({id:anonymousElement(e),type:['number','text','tel','checkbox','radio'].includes(e.type)?e.type:'other',label:[...e.labels||[]].some(l=>/^(custom tip|tip amount|custom tip amount)$/i.test(l.textContent.trim())),ready:actionable(e),focused:document.activeElement===e}));
      const state=[
        'route='+(/^\/en\/checkout\//.test(location.pathname)?'EN_CHECKOUT':/^\/checkout\//.test(location.pathname)?'CHECKOUT':'OTHER'),
        'review='+exact('Review order')+' delivery='+exact('Delivery from store')+' tipHeading='+exact('Driver tip (optional):'),
        'wallet='+Boolean(w)+' eligible='+scan(w,zero).length+' eligibleAny='+scan(w,false).length+' zeroOnly='+zero+' helperVisible='+visible(host),
        'payment='+Boolean(p)+' container='+Boolean(paymentContainer(p))+' pasteVisible='+visible(pasteHost)+' clipboardAPI='+Boolean(navigator.clipboard?.readText)+' overlay='+overlay+'/'+fallbackReason,
        'saveOutcome='+saveOutcome.state+' submissionLocked='+saveOutcome.locked+' humanVerification='+humanVerification(),
        'dialogs='+ds.length+' deleteContract='+ds.filter(deleteContract).length+' unsaved='+u.length+' ux='+ux.enabled+'/'+ux.key+'/'+ux.silent+' interrupted='+interrupted+' stop='+stop,
        'tip enabled='+autoTip+' context='+Boolean(tc)+' amountKnown='+Boolean(tc&&tipAmount(tc))+' zero='+Boolean(tc&&tipAmount(tc)==='$0.00')+' customReady='+Boolean(tc&&actionable(tc.custom))+' manual='+manualTip+' running='+tipping+' reason='+tipReason+' marker='+tipMarker+' lock='+tipLock+' cartPresent='+Boolean(new URLSearchParams(location.search).get('cartId'))+' crypto='+Boolean(crypto.subtle)+' locks='+Boolean(navigator.locks),
        'operation='+operation+' phase='+phase+' removal='+debug.done+'/'+debug.total+' check='+debug.check+' pasteActive='+pasting+' tipState='+tipState,
        'controls total/visible/actionable: '+counts.join(' ; '),
        'tip input structure: '+JSON.stringify(inputMeta)
      ].join('\n');
      if(state!==snapshotSignature||evidence.some((b,i)=>b.ids!==previousControls[i]?.ids)){
        snapshotSignature=state;
        for(let i=0;i<evidence.length;i++){
          const a=previousControls[i],b=evidence[i];if(!a){if(b.total)record('CONTROL',b.name,'ADDED',b.total);continue;}
          if(a.total!==b.total)record('CONTROL',b.name,'COUNT',b.total);
          else if(a.ids!==b.ids)record('CONTROL',b.name,'REPLACED',b.total);
          if(a.visible!==b.visible)record('CONTROL',b.name,'VISIBILITY',b.visible);
          if(a.ready!==b.ready)record('CONTROL',b.name,'ACTIONABILITY',b.ready);
        }
        previousControls=evidence;
      }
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
  function publishDebug(frame=null){
    if(disposed){report.remove();return;}
    const previous=lastSummary();updateLauncher(previous);
    if(!expose){report.remove();return;}
    const field=frame?frame.field:payment(),w=frame?frame.wallet:wallet(field);
    const context=field?'PAYMENT':w?'WALLET':busy&&modalPending(phase)?'WALLET_MODAL':'OTHER';
    const history=safeEvents().slice(-8).map(x=>x.event+' '+x.elapsed+'ms').join(' | ');
    const content='CHECKOUT ASSIST v0.1.24 DEBUG | '+context+' | '+(busy?'REMOVE':pasting?'PASTE':'IDLE')+' | '+phase+' | '+debug.done+'/'+debug.total+' | '+debug.check+' | dialogs '+debug.dialogs+' | confirm matches '+debug.matches+' | tip '+tipState+' | overlay '+overlay+' ('+fallbackReason+') | capacity '+capacityState+' | last '+previous+' | '+history+diagnosticReportText;
    if(report.textContent!==content)report.textContent=content;
    if(!report.isConnected)document.body.append(report);
  }
  function reportCheck(code){if(debug.check!==code){debug.check=code;log(code);}else publishDebug();}
  function storedEvents() {
    const now=Date.now(), previous=get('events',[]);
    return (Array.isArray(previous)?previous:[]).filter(x=>x && allowed.has(x.event) && Number.isFinite(x.time) && x.time>now-604800000 && x.time<=now).map(x=>({event:x.event,time:x.time,operation:Number.isSafeInteger(x.operation)&&x.operation>=0?x.operation:0,elapsed:x.operation&&Number.isFinite(x.elapsed)&&x.elapsed>=0?Math.min(x.elapsed,600000):0})).slice(-500);
  }
  // Legacy event history is buffered; no storage round-trip or report rebuild
  // on the dismissal critical path. Preserve the existing export contract.
  let eventBuffer=storedEvents().filter(x=>x.time>diagnosticClearedAt),eventDirty=false,pendingEvents=[];
  function safeEvents(){
    const now=Date.now();return eventBuffer.filter(x=>x.time<=now&&x.time>now-604800000).slice(-500);
  }
  function flushEvents(){
    if(eventDirty){eventDirty=false;const rows=new Map(storedEvents().filter(x=>x.time>diagnosticClearedAt).map(x=>[JSON.stringify(x),x]));for(const x of pendingEvents)if(x.time>diagnosticClearedAt)rows.set(JSON.stringify(x),x);pendingEvents=[];eventBuffer=[...rows.values()].sort((a,b)=>a.time-b.time).slice(-500);put('events',eventBuffer);}
  }
  function log(event) {
    if(event==='paste_start'||event==='remove_start'||event==='TIP_ATTEMPTED'){operation=Math.floor(Math.random()*1000000000);started=performance.now();}
    if (allowed.has(event)) {
      const active=busy||pasting||tipping||['paste_start','remove_start','TIP_ATTEMPTED'].includes(event);
      const elapsed=active?Math.min(600000,Math.max(0,Math.round(performance.now()-started))):0;
      record('CHECK','NONE',event,0,elapsed);const entry={event,time:Date.now(),operation:active?operation:0,elapsed};eventBuffer.push(entry);pendingEvents.push(entry);if(eventBuffer.length>500)eventBuffer.shift();if(pendingEvents.length>500)pendingEvents.shift();eventDirty=true;if(!diagnosticTimer)diagnosticTimer=setTimeout(flushTimeline,1000);scheduleSnapshot();
    }
  }
  function parsePair(text) {
    if (typeof text!=='string' || text.length>160) return null;
    // Accept exactly one native Batch v1 request; the opaque ref stays in this
    // explicit acquisition only. No result attribution from masked card labels.
    const request=text.replace(/^\uFEFF/,'').replace(/\r\n/g,'\n').trimEnd();
    const row=/^WMGC-REQUEST\t1\nref\tcardNumber\tpin\n([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\t(\d{16})\t(\d{4})$/.exec(request);
    if(row)return {ref:row[1],card:row[2],pin:row[3]};
    // A malformed or multi-row Batch packet must never fall back to raw parsing.
    if(request.startsWith('WMGC-REQUEST'))return null;
    const m=text.trim().match(/^(?:(?:gift\s*card|card\s*(?:number)?|gc)\s*[:=]\s*)?((?:\d[ -]?){15}\d)\s*(?:[/,;\t\n]|\s+|(?:pin\s*[:=]))\s*(?:pin\s*[:=]\s*)?(\d{4})$/i);
    return m ? {card:m[1].replace(/[ -]/g,''),pin:m[2]} : null;
  }
  const SAVE='button[data-dca-aid="B:C07F7A2DCD"][type="submit"][form="single-form-add-payment"][data-test-id="continueBtn"]';
  const pasteHost=document.createElement('div');
  pasteHost.style.cssText='position:fixed;z-index:10000;display:none;'+palette;
  const ps=pasteHost.attachShadow({mode:'closed'});
  const pasteButton=document.createElement('button');
  const ADD_WIDTH=78,ADD_HEIGHT=28;
  pasteButton.type='button';pasteButton.textContent='+ Add GC';
  pasteButton.setAttribute('aria-label','Add and save gift card');
  pasteButton.style.cssText='box-sizing:border-box;font:600 13px system-ui;border:0;border-radius:24px;background:var(--gc-primary);color:var(--gc-on-primary);padding:0 8px;width:'+ADD_WIDTH+'px;height:'+ADD_HEIGHT+'px;cursor:pointer';
  ps.append(pasteButton);const pasteStyle=document.createElement('style');pasteStyle.textContent='button:focus-visible{outline:3px solid var(--gc-primary);outline-offset:2px}button:not(:disabled):hover,button:not(:disabled):active{background:var(--gc-hover)!important}';ps.append(pasteStyle);
  let pasting=false, epoch=0, walletBefore=null, walletSeen=null, snackTimer=0;
  const saveOutcome=createSaveOutcome();
  // Detect only the visible native challenge surface; never inspect the iframe,
  // token, or challenge internals. Unknown visible verification is also blocking.
  function humanVerification(){
    const marker=document.getElementById('px-captcha');
    const surface=marker?.closest('[role="dialog"],[role="alertdialog"],dialog[open]');
    return !!surface&&visible(surface);
  }
  function challengeTick(){
    const transition=saveOutcome.observeChallenge(humanVerification());
    if(!transition)return;
    if(transition==='HUMAN_VERIFICATION_ACTIVE'){
      cancelIntent('UX_CONTEXT_LOST');dismissal.releaseEscape();stopInterrupted();
      saveOutcome.uncertain();closeSettings(false);host.hidden=true;
      pasteHost.style.display='none';snack.style.display='none';
    }
    log(transition);
  }
  const snack=document.createElement('div');snack.style.cssText='position:fixed;bottom:20px;left:50%;transform:translateX(-50%);max-width:calc(100vw - 32px);width:max-content;z-index:2147483645;pointer-events:none;background:var(--gc-inverse);color:var(--gc-on-inverse);padding:12px 16px;border-radius:8px;font:14px system-ui;box-shadow:0 2px 6px #0003;display:none;'+palette;snack.setAttribute('role','status');
  const dismissal=createDismissalLifecycle(()=>performance.now(),setTimeout,clearTimeout);
  let navigationAt=-Infinity, interrupted=false;
  function unsaved(ds=dialogs()) {
    return ds.filter(d=>[...d.querySelectorAll('h2')].some(h=>h.textContent.trim()==='Unsaved changes') && d.textContent.includes('Are you sure you want to leave?'));
  }
  function stopInterrupted(){
    interrupted=true;stop=true;epoch++;capacityPermit=null;
  }
  function helperClick(button){
    if(disposed||humanVerification()||(!busy&&!pasting)||unsaved().length||!actionable(button))throw Error('Helper context changed');
    dismissal.take();button.click();
    if(unsaved().length)dialogTick();
  }
  function protectPointer(root) {
    root.addEventListener('pointerdown',e=>{
      if(e.button!==0)return;
      log('helper_pointer');e.preventDefault();e.stopPropagation();
    });
    root.addEventListener('mousedown',e=>{if(e.button===0){e.preventDefault();e.stopPropagation();}});
    root.addEventListener('click',e=>e.stopPropagation());
  }
  function uxFenced(policy='Leave'){return dismissalFenced(disposed||busy||pasting||tipping||humanVerification(),saveOutcome.locked,policy);}
  const pointerActionable='button,a,input,textarea,select,label,[role="button"],[role="link"],[contenteditable],[tabindex]';
  const intentCodes=['UX_UNFOCUS','UX_BACK','UX_CLOSE','UX_ESCAPE'];
  // Exact, current native panel identity. A generic launcher root is not
  // sufficient authority to intercept a dismissal.
  function dismissalContext(target){
    const panel=target?.closest?.('[data-testid="dialog-panel"]');
    if(!panel||!visible(panel))return null;
    const ds=dialogs();
    if(ds.length!==1||!panel.contains(ds[0])||!ds[0].matches('[role="dialog"]')||unsaved(ds).length)return null;
    const surface=ds[0],field=payment(),view=new URLSearchParams(location.search).get('wv');
    const root=field?paymentContainer(field):wallet(field,view);
    return root&&(surface.contains(root)||root.contains(surface))?{root,panel,surface,view}:null;
  }
  function backdropIntent(e,context){
    if(!context||e.defaultPrevented||e.button!==0||e.isPrimary===false||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return false;
    const {panel,surface}=context,target=e.target;
    if(!target?.closest||surface.contains(target)||target.closest(pointerActionable)||target.closest('[data-focus-guard]')||!panel.contains(target))return false;
    const b=surface.getBoundingClientRect();
    return b.width>0&&b.height>0&&(e.clientX<b.left||e.clientX>=b.right||e.clientY<b.top||e.clientY>=b.bottom);
  }
  function uxTrigger(e,context){
    if(!context||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return -1;
    const {surface}=context,target=e.target;
    if(e.type==='keydown')return e.key==='Escape'&&!e.repeat&&!e.isComposing&&surface.contains(target)?3:-1;
    if(e.type!=='click'||e.button!==0)return -1;
    const button=target.closest?.('button');
    if(button&&surface.contains(button)&&actionable(button)){
      if(button.matches('button[aria-label="Back to wallet"]'))return 1;
      if(button.matches(CLOSE))return 2;
    }
    return backdropIntent(e,context)?0:-1;
  }
  function uxPolicy(config,index,valid,fenced){
    return config.enabled&&config.silent&&valid&&!fenced&&index>=0&&index<4?config.policies[index]:'Native';
  }
  function samePointer(proof,e){
    const click=e.type==='click',target=e.target===document?document.documentElement:e.target;
    return !!proof?.pointer&&e.isTrusted&&e.button===0&&
      (click?proof.pointer.released&&e.detail>0:e.isPrimary!==false&&e.pointerId===proof.pointer.id)&&
      Math.abs(e.clientX-proof.pointer.x)<=12&&Math.abs(e.clientY-proof.pointer.y)<=12&&
      !e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!!target?.closest&&!target.closest(pointerActionable+' ,[data-focus-guard]');
  }
  function panelRetained(proof){
    return !!proof.context&&visible(proof.context.panel)&&visible(proof.context.surface)&&
      new URLSearchParams(location.search).get('wv')===proof.context.view;
  }
  function finishIntent(proof,code){
    if(!proof||proof.done)return;
    proof.done=true;dismissal.take(proof);
    record('OUTCOME','DIALOG',code,proof.id,performance.now()-proof.at);
    record('OUTCOME','DIALOG',panelRetained(proof)?'UX_PANEL_RETAINED':'UX_PANEL_CHANGED',proof.id,performance.now()-proof.at);
    scheduleSnapshot();
  }
  function expireIntent(proof){
    if(disposed||dismissal.current!==proof)return;
    if(proof.phase==='prevented'){dismissal.take(proof);return;}
    const fresh=unsaved().filter(d=>!proof.prior.has(d));
    finishIntent(proof,fresh.length?'UX_POINTER_TIMEOUT':panelRetained(proof)?'UX_NO_TRANSITION':'UX_CLEAN');
    dialogTick();
  }
  function startIntent(context,trigger,policy,e){
    const proof=dismissal.begin({trigger,policy,context,cart:cartContext(),path:location.pathname,epoch,prior:new Set(dialogs()),done:false},expireIntent);
    if(e.type==='pointerdown')proof.pointer={id:e.pointerId,x:e.clientX,y:e.clientY,target:e.target,released:false,complete:false};
    record('INTENT','DIALOG',intentCodes[trigger],proof.id);
    return proof;
  }
  function cancelIntent(code='UX_CANCELLED'){
    const proof=dismissal.current;
    if(proof?.phase==='prevented')dismissal.take(proof);
    else if(proof)finishIntent(proof,code);
  }
  function interruptIntent(proof){
    if(proof.interrupted)return;
    navigationAt=performance.now();stopInterrupted();proof.epoch=epoch;proof.interrupted=true;
  }
  function consumeDismissal(e){
    if(!e.cancelable)return false;
    e.preventDefault();e.stopImmediatePropagation();return true;
  }
  function stayPreempt(proof,e){
    if(!consumeDismissal(e))return false;
    record('DECISION','DIALOG','UX_STAY_PREVENTED',proof.id,performance.now()-proof.at);
    if(proof.pointer&&!proof.pointer.complete){
      dismissal.transition(proof,'prevented');
      record('OUTCOME','DIALOG','UX_RESOLVED',proof.id,performance.now()-proof.at);
      record('OUTCOME','DIALOG','UX_PANEL_RETAINED',proof.id,performance.now()-proof.at);
      scheduleSnapshot();
    }else finishIntent(proof,'UX_RESOLVED');
    return true;
  }
  function pointerStart(e){
    if(!e.isTrusted)return;
    cancelIntent();
    if(!ux.enabled||!ux.silent||uxFenced(ux.policies[0])||document.visibilityState!=='visible'||[host,pasteHost].includes(e.target)||!e.target?.closest?.('[data-testid="dialog-panel"]')||!cartContext())return;
    const context=dismissalContext(e.target);
    if(!backdropIntent(e,context))return;
    const proof=startIntent(context,0,uxPolicy(ux,0,true,false),e);
    record('INTENT','DIALOG','UX_POINTER_DOWN',proof.id);
    if(proof.policy==='Stay'&&e.pointerType==='mouse')stayPreempt(proof,e);
  }
  function pointerEnd(e){
    const proof=dismissal.current;
    if(!proof?.pointer||!e.isTrusted)return;
    if(e.type==='pointercancel'||!samePointer(proof,e)){cancelIntent('UX_POINTER_CANCEL');dialogTick();return;}
    proof.pointer.released=true;
    record('INTENT','DIALOG','UX_POINTER_UP',proof.id,performance.now()-proof.at);
  }
  function pointerMotion(e){
    const proof=dismissal.current;
    if(!proof?.pointer||!e.isTrusted||e.pointerId!==proof.pointer.id)return;
    if(Math.abs(e.clientX-proof.pointer.x)>12||Math.abs(e.clientY-proof.pointer.y)>12){cancelIntent('UX_POINTER_CANCEL');dialogTick();}
  }
  function pointerFocus(e){
    const proof=dismissal.current;
    if(!e.isTrusted||!proof||proof.phase==='prevented')return;
    record('INTENT','DIALOG',e.type==='focusout'?'UX_FOCUS_OUT':'UX_FOCUS_IN',proof.id,performance.now()-proof.at);
  }
  function matchingBackdropClick(proof,e){
    if(!samePointer(proof,e))return false;
    const target=e.target===document?document.documentElement:e.target;
    const sameTarget=target===proof.pointer.target||proof.pointer.target.contains(target);
    const fresh=unsaved().filter(d=>!proof.prior.has(d));
    return sameTarget||fresh.some(d=>d.contains(target))||
      fresh.length===1&&!visible(proof.pointer.target)&&!target.closest('[role="dialog"],[role="alertdialog"]');
  }
  function nativeNavigation(e){
    if(!e.isTrusted)return;
    if(humanVerification()){cancelIntent('UX_CONTEXT_LOST');dismissal.releaseEscape();return;}
    if(e.type==='keydown'&&e.key==='Escape'){
      const held=dismissal.heldEscape;
      if(e.repeat&&held&&held.cart===cartContext()&&held.epoch===epoch&&dismissalContext(e.target)?.panel===held.context.panel&&!uxFenced('Stay')&&ux.enabled&&ux.silent&&ux.policies[3]==='Stay'){consumeDismissal(e);return;}
      if(!e.repeat)dismissal.releaseEscape();
    }
    const proof=dismissal.current;
    if(e.composedPath().includes(host)||e.composedPath().includes(pasteHost)){cancelIntent();return;}
    if(e.type==='click'&&proof?.pointer){
      if(matchingBackdropClick(proof,e)&&uxIntentValid(proof,null,performance.now())){
        proof.pointer.complete=true;record('INTENT','DIALOG','UX_POINTER_CLICK',proof.id,performance.now()-proof.at);
        if(proof.policy==='Stay'&&!unsaved().length&&panelRetained(proof)&&!uxFenced('Stay')&&uxPolicy(ux,0,true,false)==='Stay'&&stayPreempt(proof,e))return;
        if(proof.phase==='prevented')dismissal.transition(proof,'tracking');
        interruptIntent(proof);
        queueMicrotask(()=>{if(!disposed)dialogTick();});return;
      }
      cancelIntent('UX_POINTER_CLICK_REJECTED');
    }else if(proof)cancelIntent();
    if(e.type!=='click'&&e.type!=='keydown')return;
    const button=e.target.closest?.('button'),navigation=e.type==='click'&&button&&button.matches('button[aria-label="Back to wallet"],button[aria-label="close wallet panel"]')&&visible(button);
    // No document-wide discovery for ordinary checkout clicks or keystrokes.
    const inPanel=e.target.closest?.('[data-testid="dialog-panel"],[data-testid="dialog-modal"],[role="dialog"],[role="alertdialog"]');
    if(!inPanel&&!navigation)return;
    const ds=unsaved();
    if(ds.length){
      if(e.type==='keydown')popupKey(e,ds);
      else if(ds.some(d=>d.contains(e.target))){navigationAt=performance.now();stopInterrupted();log('native_navigation');log('DIALOG_NATIVE_PRIORITY');}
      return;
    }
    const context=ux.enabled&&ux.silent?dismissalContext(e.target):null;
    const trigger=uxTrigger(e,context),policy=uxPolicy(ux,trigger,true,false),fenced=uxFenced(policy);
    if(trigger<0||fenced||!cartContext()||document.visibilityState!=='visible'){
      if(navigation||trigger>=0&&fenced){navigationAt=performance.now();stopInterrupted();log('native_navigation');log('DIALOG_NATIVE_PRIORITY');}
      return;
    }
    const next=startIntent(context,trigger,policy,e);
    if(next.policy==='Stay'&&stayPreempt(next,e)){if(trigger===3)dismissal.holdEscape(next);return;}
    interruptIntent(next);queueMicrotask(()=>{if(!disposed)dialogTick();});
  }
  function historyNavigation(){cancelIntent('UX_CONTEXT_LOST');navigationAt=performance.now();stopInterrupted();log('DIALOG_NATIVE_PRIORITY');}
  function uxIntentValid(proof,d,now){
    return dismissal.valid(proof,{cart:cartContext(),path:location.pathname,epoch,visible:document.visibilityState==='visible'},now)&&(!d||!proof.prior.has(d));
  }
  function popupControls(d){
    if(unsaved().length!==1||unsaved()[0]!==d||dialogs().some(x=>x!==d&&!x.contains(d)))return null;
    const buttons=[...d.querySelectorAll('button')].filter(actionable);
    const stay=buttons.filter(b=>b.getAttribute('data-dca-aid')==='B:FDB619F3D9'&&b.textContent.trim()==='Go back');
    const leave=buttons.filter(b=>b.getAttribute('data-dca-aid')==='B:A57259D2A0'&&b.textContent.trim()==='Leave');
    return stay.length===1&&leave.length===1?{Stay:stay[0],Leave:leave[0]}:null;
  }
  function resolvePopup(d,policy,id,proof=null){
    const controls=popupControls(d);
    if(uxFenced(policy)||['fenced','acted'].includes(dismissal.status(d))||!controls||!controls[policy]){record('DECISION','DIALOG','UX_FENCED',id);return false;}
    dismissal.mark(d,'acted');dismissal.take();
    record('DECISION','DIALOG',policy==='Stay'?'UX_STAY':'UX_LEAVE',id,proof?performance.now()-proof.at:0);
    controls[policy].click();
    setTimeout(()=>{if(!disposed){const code=unsaved().length?'UX_UNCONFIRMED':'UX_RESOLVED';if(proof)finishIntent(proof,code);else record('OUTCOME','DIALOG',code,id);scheduleSnapshot();}},400);
    return true;
  }
  function popupKey(e,ds){
    if(!ux.enabled||!ux.key||uxFenced()||ds.length!==1||e.defaultPrevented||e.repeat||e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!['Enter',' '].includes(e.key))return;
    const d=ds[0],focus=document.activeElement;
    if(!d.contains(focus)||focus.closest?.('button,a,input,textarea,select,[contenteditable],[role="button"],[role="link"]'))return;
    if(!popupControls(d)||['fenced','acted'].includes(dismissal.status(d)))return;
    const id=dismissal.nextId();record('INTENT','DIALOG','UX_KEY',id);
    e.preventDefault();e.stopImmediatePropagation();resolvePopup(d,'Stay',id);
  }
  function focusObserved(e){
    const target=e.target;
    if([host,pasteHost].includes(target))log('focus_helper');
    else if(wallet()?.contains(target)||payment()===target)log('focus_native');
  }
  function dialogTick(){
    if(humanVerification()){cancelIntent('UX_CONTEXT_LOST');return;}
    const ds=unsaved();
    if(!ds.length){dismissal.resetDialogs();return;}
    if(ds.length!==1){cancelIntent();for(const d of ds)dismissal.mark(d,'fenced');if(busy||pasting||tipping)stopInterrupted();return;}
    const d=ds[0];if(dismissal.status(d))return;
    const proof=dismissal.current,now=performance.now(),fenced=uxFenced(proof?.policy);
    // Fresh modal plus observed loss of the exact originating panel is
    // necessary, not just proximity in time. Ambiguous portals stay native.
    const valid=uxIntentValid(proof,d,now)&&proof.phase!=='prevented'&&!!d.closest('[data-testid="dialog-modal"]')&&
      !panelRetained(proof)&&uxPolicy(ux,proof.trigger,true,fenced)===proof.policy;
    if(valid&&!fenced&&proof.pointer&&!proof.pointer.complete)return;
    dismissal.take();const policy=uxPolicy(ux,proof?.trigger??-1,valid,fenced);
    dismissal.mark(d,fenced?'fenced':'observed');stopInterrupted();
    if(proof)record('INTENT','DIALOG','UX_CONFIRMATION',proof.id,now-proof.at);
    if(policy==='Native'||!resolvePopup(d,policy,proof.id,proof)){
      record('DECISION','DIALOG',fenced?'UX_FENCED':valid?'UX_NATIVE':'UX_UNATTRIBUTED',proof?.id||0);
      if(proof)finishIntent(proof,'UX_NO_TRANSITION');log('DIALOG_NATIVE_PROMPT');
    }
    log('dialog_seen');log('dialog_pause');
  }
  async function recoverBoundary(root,remaining){
    if(!interrupted&&!unsaved().length)return;
    log('dialog_uncertain');throw Error('Interrupted; inspect wallet before retrying.');
  }
  function overlayState(code){
    if(overlay!==code){overlay=code;log(code);}
  }
  function notify(message){
    if(disposed||humanVerification())return;
    if(!snack.isConnected)document.body.append(snack);
    snack.textContent=message;snack.style.display='block';
    placeSnack();
    clearTimeout(snackTimer);snackTimer=setTimeout(()=>{snack.style.display='none';},4200);
  }
  function placeSnack(){
    if(humanVerification()){snack.style.display='none';return;}
    if(!visible(snack))return;
    const obstacles=[...document.querySelectorAll(nativeSummarySelector)].filter(visible).map(e=>e.getBoundingClientRect());
    snack.style.top='auto';snack.style.bottom='20px';
    if(!obstacles.some(r=>rectOverlap(r,snack.getBoundingClientRect())))return;
    snack.style.bottom='auto';snack.style.top='20px';
    if(obstacles.some(r=>rectOverlap(r,snack.getBoundingClientRect())))snack.style.display='none';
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
  function addContext(knownWallet=wallet(),field=payment(),view=new URLSearchParams(location.search).get('wv')){
    if(field||view==='single_add_payment_form')return {reason:'ADD_CONTEXT_MISSING'};
    return resolveAddContext(document,knownWallet,location.pathname,view,cartContext());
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
  function capacityFor(field,context,form){
    if(!field)return capacityDecision(context?.root?selectedCount(context.root):null,currentLimit());
    const liveHeading=giftHeadings(document).length>0;
    const liveCount=liveHeading?selectedCount(document):null;
    if(!permitValid(capacityPermit,cartContext(),field,performance.now(),liveCount,liveHeading)||!(form===undefined?paymentContainer(field):form))return 'CAPACITY_UNKNOWN';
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
    if(!e.isTrusted||[host,pasteHost].includes(e.target))return;
    if(e.type==='click'){
      const button=e.target.closest?.('button'),context=payment()?null:addContext();
      if(button&&context?.add===button){armCapacity(context);return;}
      const field=payment(),form=field&&paymentContainer(field);
      if(!form||!form.contains(e.target)||button?.matches('button[aria-label="Back to wallet"],button[aria-label="close wallet panel"],button[type="submit"]'))capacityPermit=null;
    }else if(e.target.matches?.('input[type="checkbox"][name^="select gift card ending in "]')||!payment()){
      capacityPermit=null;requestAnimationFrame(()=>{if(!disposed){layoutHelpers();}});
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
  function observeWallet(root,blocked=unsaved().length){
    const cart=cartContext(),ids=inventoryEvidence(root);
    if(!cart||!ids||blocked||busy||pasting){walletSeen=null;return;}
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
  function renderedText(element){
    const walker=document.createTreeWalker(element,NodeFilter.SHOW_TEXT),rects=[];
    for(let node=walker.nextNode();node;node=walker.nextNode()){
      if(!node.textContent.trim()||!visible(node.parentElement))continue;
      const range=document.createRange();range.selectNodeContents(node);
      for(const r of range.getClientRects())if(r.width>0&&r.height>0)rects.push(r);
    }
    return rects.length?{left:Math.min(...rects.map(r=>r.left)),right:Math.max(...rects.map(r=>r.right)),top:Math.min(...rects.map(r=>r.top)),bottom:Math.max(...rects.map(r=>r.bottom))}:null;
  }
  function cardNumberPlacement(parent,field,width,height){
    const labels=[...field.labels||[]].filter(visible);
    if(labels.length!==1)return {reason:labels.length?'PLACE_LABEL_AMBIGUOUS':'PLACE_LABEL_MISSING'};
    const label=labels[0];
    if(!parent.contains(label)||label.control!==field||!/^Card number\s*\*?$/.test(label.textContent.trim().replace(/\s+/g,' ')))return {reason:'PLACE_LABEL_CONTRACT'};
    const text=renderedText(label),input=field.getBoundingClientRect(),bounds=parent.getBoundingClientRect();
    if(!text||input.width<=0||input.height<=0||text.bottom>input.top)return {reason:'PLACE_GEOMETRY'};
    const right=Math.min(input.right,bounds.right-4,innerWidth-4),left=right-width;
    const top=Math.floor(Math.min((text.top+text.bottom-height)/2,input.top-height-4)),bottom=top+height;
    if(left<Math.max(text.right+8,input.left,bounds.left+4)||top<bounds.top+4||bottom<=text.top||top>=text.bottom)return {reason:'PLACE_GEOMETRY'};
    return {label,text,candidate:{left,right,top,bottom}};
  }
  function clippedPlacement(node,r){
    for(let p=node.parentElement;p;p=p.parentElement){
      const css=getComputedStyle(p),b=p.getBoundingClientRect();
      if(/hidden|clip|auto|scroll/.test(css.overflowX)&&(r.left<b.left||r.right>b.right))return true;
      if(/hidden|clip|auto|scroll/.test(css.overflowY)&&(r.top<b.top||r.bottom>b.bottom))return true;
    }
    return false;
  }
  function placementControls(){
    const interactive='button,input,select,textarea,a,label,h1,h2,h3,h4,h5,h6,[role="heading"],[role="button"],[role="link"],[role="alert"],[tabindex]';
    return [...document.querySelectorAll(interactive+',p,span,div')].filter(e=>e.matches(interactive)||e.childElementCount===0&&e.textContent.trim()).map(e=>({e,r:e.getBoundingClientRect()}));
  }
  const nativeSummarySelector='[data-testid="purchase-order-summary"],[data-testid="mobile-sticky-footer"],[data-testid="place-order-button"]';
  function placementObstacles(candidates,controls,helpers){
    const obstacles=controls.filter(({e,r})=>candidates.some(c=>rectOverlap(c,r))&&visible(e)).map(({r})=>r);
    for(const e of document.querySelectorAll(nativeSummarySelector))if(visible(e))obstacles.push(e.getBoundingClientRect());
    for(const helper of helpers)if(visible(helper))obstacles.push(helper.getBoundingClientRect());
    return obstacles;
  }
  function setChanged(obj,key,value){if(obj[key]!==value)obj[key]=value;}
  function positionOverlay(node,placement,obstacles){
    setChanged(node.style,'left',placement.left+'px');setChanged(node.style,'top',placement.top+'px');
    const actual=node.getBoundingClientRect();
    return safeRect(actual,obstacles,innerWidth,innerHeight)&&Math.abs(actual.left-placement.left)<=2&&Math.abs(actual.top-placement.top)<=2;
  }
  let lastPlacementReason='NONE';
  function layoutPaste(controls=placementControls(),frame=renderContext()) {
    const {field,wallet:w,context,form,unsaved:blocked,dialogs:modals}=frame;
    if(w)observeWallet(w,blocked.length);
    fallbackReason='NONE';capacityState=capacityFor(field,context,form);
    const hide=code=>{setChanged(pasteHost.style,'display','none');if(!field&&!context?.root&&pasteHost.isConnected)pasteHost.remove();if(field&&fallbackReason.startsWith('PLACE_')&&fallbackReason!==lastPlacementReason){record('PLACEMENT','CARD_LABEL',fallbackReason);lastPlacementReason=fallbackReason;}overlayState(code);};
    if(frame.challenge){fallbackReason='HUMAN_VERIFICATION_ACTIVE';return hide('PASTE_BLOCKED');}
    if(disposed||(!field&&!context?.root)){lastPlacementReason='NONE';fallbackReason=context?.reason||'PASTE_NO_CONTEXT';return hide('PASTE_NO_CONTEXT');}
    const parent=field?form:context.root,anchor=field||context.add;
    if(!parent)return hide('PASTE_NO_CONTAINER');
    if(!anchor||blocked.length||modals.some(d=>!d.contains(anchor)))return hide('PASTE_BLOCKED');
    const group=field?null:headingRow(parent),candidates=[];
    let relevantControls=controls;
    if(field){
      const target=cardNumberPlacement(parent,field,ADD_WIDTH,ADD_HEIGHT);
      if(!target.candidate){fallbackReason=target.reason;return hide('PASTE_NO_SAFE_SPACE');}
      candidates.push(target.candidate);
      // The helper occupies only unused label-row space; text and all other controls stay protected.
      relevantControls=controls.map(item=>{
        if(item.e===target.label)return {e:item.e,r:target.text};
        const passive=!item.e.matches('button,a,input,textarea,select,[role],[tabindex],[contenteditable]');
        if(passive&&target.label.contains(item.e))return {e:item.e,r:renderedText(item.e)||item.r};
        // The native flex form places its required-field note in a full-width span.
        // Its painted text, not the empty remainder of that row, is an obstacle.
        const form=field.closest('form#single-form-add-payment');
        if(passive&&form?.contains(item.e)&&item.e.matches('span,p,div')&&item.e.childElementCount===0&&/^\*\s*Required field$/.test(item.e.textContent.trim().replace(/\s+/g,' ')))return {e:item.e,r:renderedText(item.e)||item.r};
        return item;
      });
    }else{
      const heads=group.row?[group.heading]:giftHeadings(parent);
      if(heads.length!==1){fallbackReason=heads.length?'ADD_HEADING_AMBIGUOUS':'ADD_HEADING_MISSING';return hide('PASTE_NO_SAFE_SPACE');}
      const heading=heads[0],h=heading.getBoundingClientRect();
      for(let row=group?.row||heading.parentElement,depth=0;row&&depth<4&&(row===parent||parent.contains(row));row=row.parentElement,depth++){
        const rect=row.getBoundingClientRect(),band={left:rect.left,right:rect.right,top:h.top,bottom:h.bottom};
        candidates.push(...headingCandidates(band,h,group?.balance?.getBoundingClientRect(),ADD_WIDTH,ADD_HEIGHT));
        if(group?.row||row===parent)break;
      }
    }
    const obstacles=placementObstacles(candidates,relevantControls,[host,snack,...(!host.hidden&&!pane.hidden?[pane]:[])]);
    const placement=candidates.find(r=>safeRect(r,obstacles,innerWidth,innerHeight));
    if(!placement){
      fallbackReason=field?(candidates.some(r=>safeRect(r,[],innerWidth,innerHeight))?'PLACE_COLLISION':'PLACE_VIEWPORT'):'PASTE_NO_SAFE_SPACE';
      if(field&&fallbackReason==='PLACE_COLLISION'&&lastPlacementReason!==fallbackReason){
        const overlap=relevantControls.filter(({e,r})=>visible(e)&&candidates.some(c=>rectOverlap(c,r)));
        const native=overlap.filter(({e})=>e.matches('button,input,select,textarea,a,label,[role],[tabindex],[contenteditable]')).length;
        if(native)record('PLACEMENT','CARD_LABEL','PLACE_COLLISION_CONTROL',native);
        if(overlap.length>native)record('PLACEMENT','CARD_LABEL','PLACE_COLLISION_TEXT',overlap.length-native);
        const helpers=[host,snack,...(!host.hidden&&!pane.hidden?[pane]:[])].filter(e=>visible(e)&&candidates.some(c=>rectOverlap(c,e.getBoundingClientRect())));
        if(helpers.length)record('PLACEMENT','CARD_LABEL','PLACE_COLLISION_HELPER',helpers.length);
      }
      return hide('PASTE_NO_SAFE_SPACE');
    }
    mount(pasteHost,parent);
    // In the payment form, remove the inline baseline's extra line-box height.
    // Restore the existing inline layout in all other contexts.
    setChanged(pasteButton.style,'display',field?'block':'');
    setChanged(pasteHost.style,'display','block');
    if(!positionOverlay(pasteHost,placement,obstacles)){fallbackReason=field?'PLACE_RENDER':'PASTE_NO_SAFE_SPACE';return hide('PASTE_NO_SAFE_SPACE');}
    if(field){
      const actual=pasteHost.getBoundingClientRect(),input=field.getBoundingClientRect();
      if(input.top-actual.bottom<4||Math.abs(actual.width-ADD_WIDTH)>0.1||Math.abs(actual.height-ADD_HEIGHT)>0.1){fallbackReason='PLACE_RENDER';return hide('PASTE_NO_SAFE_SPACE');}
      if(clippedPlacement(pasteHost,actual)){fallbackReason='PLACE_CLIPPED';return hide('PASTE_NO_SAFE_SPACE');}
      const points=[[.5,.5],[.2,.5],[.8,.5]];
      if(points.some(([x,y])=>{const hit=document.elementFromPoint(actual.left+x*actual.width,actual.top+y*actual.height);return hit!==pasteHost&&!pasteHost.contains(hit);})){fallbackReason='PLACE_HIT';return hide('PASTE_NO_SAFE_SPACE');}
      lastPlacementReason='NONE';
    }
    setChanged(pasteButton,'disabled',pasting||busy||tipping||saveOutcome.locked||capacityState!=='CAPACITY_READY');
    const reason=saveOutcome.locked?'Previous save not confirmed. Inspect Walmart before reloading.':capacityState!=='CAPACITY_READY'?capacityMessage(capacityState):'';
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
    if(disposed||pasting||busy||tipping||humanVerification()||unsaved().length)return;
    if(saveOutcome.locked){log('SAVE_FENCED');notify('Previous save not confirmed. Inspect Walmart before reloading.');return;}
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
    const check=()=>!disposed&&token===epoch&&cartContext()===cart&&!humanVerification()&&!unsaved().length;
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
      log('SAVE_READY');if(!saveOutcome.begin())fail('SAVE_FENCED');submitted=true;capacityPermit=null;log('SAVE_CLICK');save.click();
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
      if(!saveOutcome.verified())fail('SAVE_UNCERTAIN');pasteOutcome='SAVE_VERIFIED';log(pasteOutcome);
      // Clipboard read/compare/write is not atomic; do not erase a newer copy.
      // Retain clipboard until ownership and native acknowledgement are proven.
      log('CLIPBOARD_RETAINED');notify('Gift card added.');
    }catch{
      if(pasteOutcome==='paste_failed')pasteOutcome=submitted?'SAVE_UNCERTAIN':'paste_failed';
      log(pasteOutcome);notify(submitted?'Save not confirmed. Inspect the wallet.':pasteOutcome.startsWith('CAPACITY_')?capacityMessage(pasteOutcome):'Gift card not saved. Inspect the payment form.');
    }finally{if(submitted)saveOutcome.uncertain();capacityPermit=null;walletBefore=null;walletSeen=null;saveSummary('PASTE');pasting=false;layoutPaste();publishDebug();}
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
  function tipSafe(){return !disposed&&!humanVerification()&&(!tipping||tipEpoch===epoch)&&autoTip&&!manualTip&&!busy&&!pasting&&!wallet()&&!payment()&&dialogs().length===0;}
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
  const preferenceControls=[...$('prefs').querySelectorAll('input,select,button')];
  function updateLauncher(previous){
    const state=humanVerification()?'Complete human verification manually':busy?'Removing cards':pasting?'Adding card':saveOutcome.locked?'Save not confirmed':capacityState==='CAPACITY_LIMIT'?'Card limit reached':capacityState==='CAPACITY_READY'?'Ready':'Active';
    const summary='Checkout Assist v0.1.24 · '+state;
    setChanged(hint,'textContent',summary);
    setChanged($('runtime'),'textContent',summary+' · '+overlay+' · '+(previous||'No recorded operation'));
    // Keep removal Stop reachable while the native context is safe.
    for(const e of preferenceControls)setChanged(e,'disabled',busy||pasting||tipping);
  }
  function resolveLauncherRoot(body,root,restricted,modals,isVisible){
    if(restricted&&!root||modals.some(d=>!root||!d.contains(root)))return null;
    const scope=root||body;
    return isVisible(scope)?scope:null;
  }
  // Synchronous presentation snapshot; never retained across events or used for submission.
  function renderContext(){
    const view=new URLSearchParams(location.search).get('wv');
    const back=[...document.querySelectorAll('button[aria-label="Back to wallet"]')].filter(visible),close=[...document.querySelectorAll(CLOSE)].filter(visible);
    const field=payment(back),w=wallet(field,view,close),form=field?paymentContainer(field,field,back):null,modals=dialogs();
    const restricted=!!field||!!w||view==='single_add_payment_form'||close.length>0||back.length>0;
    const challenge=humanVerification();
    return {field,wallet:w,form,context:field?null:addContext(w,field,view),dialogs:modals,unsaved:unsaved(modals),challenge,root:challenge?null:resolveLauncherRoot(document.body,field?form:w,restricted,modals,visible)};
  }
  function launcherRoot(){return renderContext().root;}
  function launcherCandidates(bounds,vw,vh){
    const right=Math.min(vw-8,bounds.right-8),bottom=Math.min(vh-8,bounds.bottom-8);
    return [0,56,112,168].map(offset=>({left:right-48,right,top:bottom-offset-48,bottom:bottom-offset})).filter(r=>r.left>=Math.max(4,bounds.left+4)&&r.top>=Math.max(4,bounds.top+4));
  }
  function sameLauncherContext(root){return !!root&&host.parentElement===root&&visible(root);}
  function launcherHit(rect){
    const target=document.elementFromPoint((rect.left+rect.right)/2,(rect.top+rect.bottom)/2);
    return target===host||host.contains(target);
  }
  function surfaceBounds(root){return root===document.body?{left:0,top:0,right:innerWidth,bottom:innerHeight}:root.getBoundingClientRect();}
  function panelLimits(bounds,placement,vw,vh){
    return {width:Math.max(0,Math.min(vw,bounds.right,placement.right)-Math.max(0,bounds.left)-8),height:Math.max(0,Math.min(vh,placement.top)-Math.max(0,bounds.top)-16)};
  }
  function layoutLauncher(controls=placementControls(),frame=renderContext()){
    if(disposed)return false;
    const root=frame.root;
    const hide=()=>{closeSettings(false);setChanged(host,'hidden',true);if(!root&&host.isConnected)host.remove();return false;};
    if(!root||frame.unsaved.length)return hide();
    if(!sameLauncherContext(root)){closeSettings(false);mount(host,root);}
    const bounds=surfaceBounds(root),candidates=launcherCandidates(bounds,innerWidth,innerHeight),obstacles=placementObstacles(candidates,controls,[pasteHost,snack]);
    for(const placement of candidates){
      if(!safeRect(placement,obstacles,innerWidth,innerHeight))continue;
      setChanged(host,'hidden',false);
      if(!positionOverlay(host,placement,obstacles)||!launcherHit(placement))continue;
      const limits=panelLimits(bounds,placement,innerWidth,innerHeight);
      setChanged(pane.style,'maxWidth',limits.width+'px');setChanged(pane.style,'maxHeight',limits.height+'px');
      if(!pane.hidden&&!settingsFits(root))closeSettings(false);
      return true;
    }
    return hide();
  }
  function settingsFits(root){
    const r=pane.getBoundingClientRect(),b=surfaceBounds(root);
    if(r.width<160||r.height<80||r.left<Math.max(0,b.left)||r.top<Math.max(0,b.top)||r.right>Math.min(innerWidth,b.right)||r.bottom>Math.min(innerHeight,b.bottom))return false;
    // Native confirmation, navigation and submission controls must remain usable.
    const protectedControls=[...document.querySelectorAll(CLOSE+',button[aria-label="Back to wallet"],'+SAVE+','+CONFIRM+',button[type="submit"],'+nativeSummarySelector)].filter(visible);
    return !protectedControls.some(e=>rectOverlap(r,e.getBoundingClientRect()));
  }
  function layoutHelpers(event){
    if(disposed)return;
    const frame=renderContext(),controls=placementControls();
    if(!event)render(frame);
    placeSnack();layoutLauncher(controls,frame);layoutPaste(controls,frame);
    if(event)updateLauncher(lastSummary());else publishDebug(frame);
  }
  function refreshSettings(){
    refreshUX();$('autoTip').checked=autoTip;$('expose').checked=expose;
    $('maxActive').value=String(maxActive);$('profile').value=profile;updateLauncher(lastSummary());
  }
  function openSettings(){
    if(disposed)return;
    const frame=renderContext(),root=frame.root;
    if(frame.unsaved.length||!layoutLauncher(placementControls(),frame)||!sameLauncherContext(root))return;
    refreshSettings();render(frame);setChanged(pane,'hidden',false);launcher.setAttribute('aria-expanded','true');
    if(!settingsFits(root)){closeSettings(false);return;}
    $('close').focus({preventScroll:true});if(shadow.activeElement!==$('close'))closeSettings(false);
  }
  function closeSettings(restore=false){
    const wasOpen=!pane.hidden;setChanged(pane,'hidden',true);
    if(launcher.getAttribute('aria-expanded')!=='false')launcher.setAttribute('aria-expanded','false');
    if(wasOpen&&restore&&!host.hidden&&sameLauncherContext(launcherRoot())&&visible(host)&&!launcher.disabled)launcher.focus({preventScroll:true});
  }
  launcher.onclick=()=>{if(pane.hidden)openSettings();else closeSettings(true);};
  function settingsOutside(e){if(!pane.hidden&&!e.composedPath().includes(host))closeSettings(false);}
  function settingsEscape(e){if(!humanVerification()&&e.key==='Escape'&&!pane.hidden&&e.composedPath().includes(host)){e.stopPropagation();e.preventDefault();closeSettings(true);}}
  $('maxActive').onchange=e=>{maxActive=normalizeLimit(Number(e.target.value));put('maxActiveGC',maxActive);capacityPermit=null;layoutHelpers();};
  function chooseProfile(name){if(!diagnosticProfiles.has(name))return;profile=name;traceUntil=name==='Trace'?Date.now()+120000:0;put('diagnosticProfile',name);$('profile').value=name;scheduleSnapshot();}
  $('profile').onchange=e=>chooseProfile(e.target.value);
  function refreshUX(){
    $('uxEnabled').checked=ux.enabled;$('uxKey').checked=ux.key;$('uxSilent').checked=ux.silent;
    $('uxOptions').hidden=!ux.enabled;$('uxPolicies').hidden=!ux.silent;
    for(let i=0;i<4;i++)for(const input of shadow.querySelectorAll('input[name="policy'+i+'"]'))input.checked=input.value===ux.policies[i];
  }
  function saveUX(){dismissal.releaseEscape();cancelIntent('UX_POLICY_CHANGED');put('uxEnhancementV1',ux);refreshUX();scheduleSnapshot();}
  $('uxEnabled').onchange=e=>{ux.enabled=e.target.checked;saveUX();};
  $('uxKey').onchange=e=>{ux.key=e.target.checked;saveUX();};
  $('uxSilent').onchange=e=>{
    ux.silent=e.target.checked;saveUX();
  };
  for(let i=0;i<4;i++)for(const input of shadow.querySelectorAll('input[name="policy'+i+'"]'))input.onchange=()=>{if(input.checked){ux.policies[i]=input.value;saveUX();}};

  $('autoTip').onchange=e=>{autoTip=e.target.checked;put('autoTipZero',autoTip);if(autoTip)void tipTick();};
  $('expose').onchange=e=>{expose=e.target.checked;put('exposeDiagnostics',expose);publishDebug();};
  $('close').onclick=()=>closeSettings(true);
  $('export').onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify({events:safeEvents(),timeline,snapshot:snapshotText,profile},null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='checkout-assist-diagnostics.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  $('clearLog').onclick=()=>{diagnosticClearedAt=Date.now();put('diagnosticClearedAt',diagnosticClearedAt);eventBuffer=[];pendingEvents=[];eventDirty=false;put('events',[]);put('lastSummary',null);timeline=[];pendingRows=[];put('diagnosticTimeline',[]);diagnosticDropped=0;diagnosticDirty=false;flushTimeline();scheduleSnapshot();publishDebug();$('clearLog').textContent='Cleared';};
  GM_registerMenuCommand('Checkout Assist settings',openSettings);
  for(const name of diagnosticProfiles)GM_registerMenuCommand('Diagnostics: '+name,()=>chooseProfile(name));
  protectPointer(ps);
  for(const type of ['pointerdown','mousedown','click'])shadow.addEventListener(type,e=>e.stopPropagation());
  GM_registerMenuCommand('Add / Paste and Save GC',()=>{void pasteButton.onclick();});
  GM_registerMenuCommand('Toggle expanded diagnostics',()=>{const expanded=report.style.height==='2px';report.style.width=expanded?'min(95vw,640px)':'2px';report.style.height=expanded?'25vh':'2px';report.style.overflow=expanded?'auto':'hidden';});
  GM_registerMenuCommand('Toggle automatic $0 delivery tip',()=>{autoTip=!autoTip;put('autoTipZero',autoTip);if(autoTip)void tipTick();});
  function queueLayout(){if(disposed||pending)return;pending=true;requestAnimationFrame(()=>{pending=false;if(!disposed){challengeTick();dialogTick();layoutHelpers();void tipTick();}});}
  const listeners=[
    [document,['pointerdown'],settingsOutside,true],[document,['keydown'],settingsEscape,true],
    [document,['click','input','change'],capacityNative,true],[document,['click','input'],tipManual,true],
    [window,['pointerdown'],pointerStart,true],[window,['pointerup','pointercancel'],pointerEnd,true],[window,['pointermove'],pointerMotion,true],[document,['focusin','focusout'],pointerFocus,true],[window,['keyup'],e=>{if(e.key==='Escape')dismissal.releaseEscape();},true],[window,['blur'],()=>{dismissal.releaseEscape();cancelIntent('UX_CONTEXT_LOST');},false],[window,['keydown','click','input','change'],nativeNavigation,true],[document,['visibilitychange'],()=>{dismissal.releaseEscape();cancelIntent('UX_CONTEXT_LOST');},false],[window,['popstate'],historyNavigation,false],
    [document,['focusin'],focusObserved,true],[document,['click','focusin','focusout','input','change'],diagnosticInteraction,true],
    [window,['error','unhandledrejection'],diagnosticError,false],[window,['resize'],queueLayout,false],[window,['scroll'],queueLayout,true]
  ];
  function bindListeners(add){for(const [target,types,handler,capture] of listeners)for(const type of types)target[add?'addEventListener':'removeEventListener'](type,handler,capture);}
  let pending = false;
  const observer = new MutationObserver(records => {
    observerCalls++;observerRecords+=records.length;
    const owned=node=>[report,snack,host,pasteHost].some(e=>e===node||e.contains(node));
    if(disposed||!records.some(r=>!owned(r.target)&&(r.type!=='childList'||[...r.addedNodes,...r.removedNodes].some(n=>!owned(n)))))return;
    observerRelevant++;
    // MutationObserver runs before the next rendering opportunity. Restrict
    // resolution to recognized fresh dialogs and retain native fallback.
    challengeTick();if(dismissal.current)dialogTick();
    if(profile==='Trace'&&Date.now()<traceUntil){for(const change of records.slice(0,20)){const kind=targetKind(change.target);if(kind!=='NONE')record('MUTATION',kind,change.type==='attributes'?'ATTR':change.type==='childList'?'CHILD':'TEXT',change.addedNodes.length+change.removedNodes.length);}}
    scheduleSnapshot();
    queueLayout();
  });
  observer.observe(document.body, {subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['disabled','aria-disabled','aria-hidden','hidden','class','style','aria-pressed','inert','aria-label','data-testid','data-dca-aid','data-qm-mask','type','role']});
  window.addEventListener('pagehide',()=>{
    record('END','NONE','PAGEHIDE');flushTimeline();clearTimeout(snapshotTimer);
    disposed=true;stop=true;dismissal.take();bindListeners(false);observer.disconnect();clearTimeout(timer);clearTimeout(snackTimer);
    capacityPermit=null;epoch++;for(const node of [host,pasteHost,report,snack])node.remove();
  },{once:true});
  bindListeners(true);
  record('START','NONE','BOOT');challengeTick();dialogTick(); layoutHelpers(); void tipTick(); scheduleSnapshot();
})();
