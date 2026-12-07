// ==UserScript==
// @name         Walmart Checkout Assist
// @namespace    https://github.com/dotsthewarlock/Walmart-GC
// @version      0.1.0
// @description  User-initiated gift card cleanup in the checkout wallet.
// @match        https://www.walmart.ca/checkout/*
// @grant        none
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
  const wallet = () => {
    const close = [...document.querySelectorAll(CLOSE)].filter(visible);
    if (close.length !== 1) return null;
    for (let p = close[0].parentElement; p && p !== document.body; p = p.parentElement) {
      if ([...p.querySelectorAll('h1,h2,h3,h4,[role="heading"],div,span')].some(e => e.childElementCount === 0 && e.textContent.trim() === 'Gift cards')) return p;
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
  async function waitFor(fn, ms = 6000) {
    const end = performance.now() + ms;
    do { const result = fn(); if (result) return result; await delay(80); } while (performance.now() < end);
    throw Error('Timed out; inspect wallet before retrying.');
  }
  let zero = true, expanded = true, busy = false, stop = false, seen = false, status = '', timer;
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
  function render() {
    const root = wallet(), count = scan(root, zero).length, all = scan(root, false).length;
    if (!root) { host.hidden = true; if (busy) stop = true; seen = false; return; }
    if (!seen && all) { expanded = count > 0; seen = true; }
    if (!busy && !count && !status && all === 0) expanded = false;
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
  $('fab').onclick = () => { expanded = true; render(); };
  $('min').onclick = () => { expanded = false; render(); };
  $('filter').onchange = () => { zero = $('filter').checked; status = ''; render(); };
  $('stop').onclick = () => { stop = true; status = 'Stopping after current action…'; render(); };
  $('run').onclick = async () => {
    if (busy) return;
    const root = wallet(), batch = scan(root, zero).map(label), mode = zero;
    if (!batch.length) return;
    if (batch.length > 5 && !window.confirm('Remove ' + batch.length + ' gift cards' + (mode ? ' with $0 balances' : ', including cards that may have funds') + '?')) return;
    busy = true; stop = false; let done = 0;
    try {
      for (const id of batch) {
        if (stop) break;
        const current = wallet();
        if (!current) throw Error('Wallet closed.');
        const b = scan(current, mode).find(e => label(e) === id);
        if (!b) throw Error('Card eligibility changed; stopped.');
        const prior = new Set(dialogs());
        if ([...document.querySelectorAll(CONFIRM)].some(visible)) throw Error('A confirmation is already open.');
        status = 'Removing ' + (done + 1) + '/' + batch.length; render();
        b.click();
        const c = await waitFor(() => {
          const fresh = dialogs().filter(d => !prior.has(d));
          if (fresh.length > 1) throw Error('Unexpected dialogs.');
          if (fresh.length !== 1) return null;
          const d = fresh[0], candidates = [...d.querySelectorAll(CONFIRM)].filter(e => actionable(e) && e.textContent.trim() === 'Confirm');
          if (candidates.length !== 1) return null;
          if (!/remov/i.test(d.textContent) || !/gift\s*card/i.test(d.textContent)) throw Error('Unexpected confirmation text.');
          const mentioned = [...d.textContent.matchAll(/ending in\s*(\d{4})/gi)].map(m => m[1]);
          if (mentioned.some(x => x !== id.slice(-4))) throw Error('Confirmation card mismatch.');
          return candidates[0];
        });
        if (stop || !wallet()) throw Error('Stopped before confirmation; inspect open dialog.');
        c.click();
        await waitFor(() => {
          const w = wallet();
          if (!w) throw Error('Wallet closed before verification.');
          return ![...w.querySelectorAll(REMOVE)].some(e => label(e) === id) && !visible(c);
        });
        done++; await delay(250);
      }
      status = 'Removed ' + done + '/' + batch.length + ' cards.' + (stop ? ' Stopped.' : '');
      if (!stop) { clearTimeout(timer); timer = setTimeout(() => { if (!busy) { status = ''; expanded = false; render(); } }, 2200); }
    } catch (e) { status = 'Removed ' + done + '. ' + e.message; expanded = true; }
    finally { busy = false; render(); }
  };
  document.body.append(host);
  let pending = false;
  const observer = new MutationObserver(() => {
    if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; render(); }); }
  });
  observer.observe(document.body, {subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['disabled','aria-disabled','aria-hidden','hidden','class','style']});
  window.addEventListener('pagehide', () => { stop = true; observer.disconnect(); clearTimeout(timer); host.remove(); }, {once:true});
  render();
})();
