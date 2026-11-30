// Exact field and result selectors retained from the established Walmart helper.
// Local DOM operations only; no submission, retry or network call.
export function createMerchantFields(doc, win) {
  const form=()=>doc.querySelector('#check-gift-card-balance-form');
  const fields=()=>{const f=form();return [f?.querySelector('input[name="gc-number"]'),f?.querySelector('input[name="securitycode"]')];};
  const visible=e=>!!e&&e.getClientRects().length>0&&win.getComputedStyle(e).visibility!=='hidden';
  const dialogs=()=>[...doc.querySelectorAll('[role="dialog"]')].filter(visible);
  const resultDialog=()=>dialogs().find(d=>d.querySelector('.cardnumber')&&d.querySelector('.balance')&&[...d.querySelectorAll('h2')].some(h=>h.textContent.trim()==='Gift card balance'));
  const matches=(number,pin)=>{const [n,p]=fields();return !!n&&!!p&&n.value.replace(/\D/g,'')===number&&p.value===pin;};
  // Native inline markup has not been captured. Limit inspection to explicit
  // live-message semantics inside the established balance form; never scan body.
  const messages=()=>[...(form()?.querySelectorAll('[role="alert"], [aria-live="assertive"], [aria-live="polite"]')??[])];
  const normalized=text=>text.replace(/\s+/g,' ').trim();
  function messageVisible(e){if(!visible(e))return false;for(let n=e;n;n=n.parentElement){const s=win.getComputedStyle(n);if(s.opacity==='0'||s.visibility==='collapse'||n.getAttribute('aria-hidden')==='true')return false;}return true;}
  function messageText(e){return normalized([...e.childNodes].map(n=>n.nodeType===3?n.textContent:n.nodeType===1&&messageVisible(n)?messageText(n):'').join(' '));}
  // Hidden prior content is evidence of possible reuse, never a rejection itself.
  const responseSnapshot=(visibility='all')=>[...doc.querySelectorAll('[role="dialog"]'),...messages()].filter(e=>visibility==='all'||messageVisible(e)===(visibility==='visible')).map(e=>normalized(e.textContent)).filter(Boolean);
  const rejected=e=>/^(?:the )?gift card number and pin (?:you )?entered (?:do not|don't) match[.!]?(?: Please try again\.)?$/i.test(messageText(e));
  const responsePresent=()=>dialogs().length>0||messages().some(e=>messageVisible(e)&&messageText(e));
  const native=(e,v)=>{Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype,'value').set.call(e,v);e.dispatchEvent(new win.Event('input',{bubbles:true}));};
  let fillReason='none';
  function fill(number,pin){
    fillReason='none';
    if(!/^[0-9]{16}$/.test(number)||!/^\d{4}$/.test(pin)){fillReason='invalid-input';return false;}
    if(dialogs().length){fillReason='existing-dialog';return false;}
    if(doc.hidden){fillReason='hidden';return false;}
    const [n,p]=fields();if(!n||!p){fillReason=form()?'missing-field':'missing-form';return false;}
    if(!visible(n)||!visible(p)||n.disabled||p.disabled||n.readOnly||p.readOnly){fillReason='field-unavailable';return false;}
    native(n,number.replace(/(.{4})(?=.)/g,'$1 '));native(p,pin);const matched=matches(number,pin);if(!matched)fillReason='credential-mismatch';return matched;
  }
  function read(number,pin){
    if(!matches(number,pin))return {state:'mismatch',reason:'credential-mismatch'};
    const ds=dialogs(),d=resultDialog(),ms=messages().filter(e=>messageVisible(e)&&messageText(e));
    if(ms.length){
      if(ds.length)return {state:'ambiguous',reason:'dialog-conflict'};
      if(ms.every(rejected))return {state:'rejected',reason:'merchant-rejection'};
      if(ms.some(e=>/access denied|verify you are human|captcha|unusual activity/i.test(messageText(e))))return {state:'blocked',reason:'merchant-denial'};
      return {state:'ambiguous',reason:'response-ambiguous'};
    }
    if(!ds.length)return {state:'waiting'};
    if(!d||ds.length!==1)return {state:'blocked',reason:'dialog-conflict'};
    const tail=d.querySelector('.cardnumber').textContent.trim().match(/^Ending in\s+(\d{4})$/i);
    const amount=d.querySelector('.balance').textContent.trim().match(/^Balance:\s*\$\s*((?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?)$/i);
    if(!tail||tail[1]!==number.slice(-4)||!amount||!matches(number,pin))return {state:'mismatch',reason:'response-mismatch'};
    const value=Number(amount[1].replace(/,/g,''));if(!Number.isFinite(value)||value<0||!Number.isSafeInteger(Math.round(value*100)))return {state:'mismatch',reason:'response-mismatch'};
    return {state:'observed',balance:value.toFixed(2)};
  }
  function dismissSaved(number,pin,balance,expected){
    const ds=dialogs();
    if(!ds.length)return true;
    if(ds.length!==1||ds[0]!==expected)return false;
    const result=read(number,pin);
    if(result.state!=='observed'||result.balance!==balance)return false;
    const buttons=[...expected.querySelectorAll('button')].filter(b=>b.textContent.trim()==='Check another card balance'&&visible(b)&&!b.disabled&&b.getAttribute('aria-disabled')!=='true');
    if(buttons.length!==1||doc.hidden)return false;
    buttons[0].click();return true;
  }
  return {form,fields,visible,dialogs,resultDialog,matches,fill,fillReason:()=>fillReason,read,dismissSaved,responsePresent,responseSnapshot};
}
