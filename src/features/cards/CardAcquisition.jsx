import React, { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus } from 'lucide-react';
import { Button } from '../../components/primitives/Button';
import { Dialog } from '../../components/primitives/Dialog';
import { TextField } from '../../components/primitives/TextField';
import { TextArea } from '../../components/primitives/TextArea';
import { acquisitionCard } from '../../lib/acquisition';

const emptyDraft = () => ({ cardNumber: '', pin: '', balance: '', notes: '' });

// Mounted under a context/generation key. Drafts and async UI ownership cannot
// survive a compartment change, including switching away and back.
export function CardAcquisition({ loaded, addCard }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const owner = useRef(null);
  const mounted = useRef(false);
  const panel = useRef(null);
  const trigger = useRef(null);
  useLayoutEffect(() => { mounted.current = true; return () => { mounted.current = false; owner.current = null; }; }, []);
  useLayoutEffect(() => {
    // Disabling a submitting form can move browser focus to body. Re-enter the
    // dialog on failure so Escape and keyboard containment remain available.
    if (open) {
      if (busy) panel.current?.focus();
      else (panel.current?.querySelector('[role="alert"]')
        ?? panel.current?.querySelector('input'))?.focus();
    }
  }, [open, busy]);

  function close() {
    if (owner.current) return;
    setOpen(false); setDraft(emptyDraft()); setError('');
    trigger.current?.focus();
  }
  function trapFocus(event) {
    if (event.key === 'Escape') { event.preventDefault(); close(); }
    if (event.key !== 'Tab') return;
    const controls = [...panel.current.querySelectorAll('input,textarea,button')].filter(node => !node.matches(':disabled'));
    if (!controls.length) { event.preventDefault(); return; }
    const first = controls[0], last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
  async function submit(event) {
    event.preventDefault();
    if (owner.current) return;
    try { acquisitionCard(draft); } catch (failure) { setError(failure.message); return; }
    const action = {}; owner.current = action; setBusy(true); setError('');
    const current = () => mounted.current && owner.current === action;
    try {
      const saved = await addCard(draft, current);
      if (!current() || !saved) return;
      setDraft(emptyDraft()); setOpen(false); setSuccess('Card added. Saved on this device.');
      trigger.current?.focus();
    } catch (failure) {
      if (current()) setError(failure.message);
    } finally {
      if (current()) { owner.current = null; setBusy(false); }
    }
  }
  const field = name => ({ value: draft[name], onChange: event => {
    setDraft(previous => ({ ...previous, [name]: event.target.value })); setError('');
  } });
  return <>
    <Button id="add-card" ref={trigger} disabled={!loaded} onClick={() => { setOpen(true); setSuccess(''); }}>
      <Plus size={20} aria-hidden="true" />Add card
    </Button>
    {success && <p role="status" className="text-sm text-m3-on-surface">{success}</p>}
    {open && createPortal(<Dialog titleId="add-card-title" ref={panel} tabIndex={-1} onKeyDown={trapFocus}
      className="max-w-md max-h-[90dvh] overflow-y-auto rounded-[28px] p-6">
      <h3 id="add-card-title" className="text-xl font-semibold">Add Walmart card</h3>
      <form onSubmit={submit} className="flex flex-col gap-4" aria-busy={busy}>
        <fieldset disabled={busy} className="flex min-w-0 flex-col gap-4">
          <label className="text-sm flex flex-col gap-2">Card number
            <TextField autoComplete="off" inputMode="numeric" {...field('cardNumber')} />
          </label>
          <label className="text-sm flex flex-col gap-2">PIN
            <TextField autoComplete="off" inputMode="numeric" {...field('pin')} />
          </label>
          <label className="text-sm flex flex-col gap-2">Recorded balance (CAD)
            <TextField autoComplete="off" inputMode="decimal" {...field('balance')} />
          </label>
          <label className="text-sm flex flex-col gap-2">Notes (optional)
            <TextArea {...field('notes')} />
          </label>
        </fieldset>
        <p className="text-xs text-m3-on-surface-variant">Record the amount you have. Adding a card does not check its balance.</p>
        {error && <p role="alert" tabIndex={-1} className="text-sm text-m3-error">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="text" onClick={close} disabled={busy}>Cancel</Button>
          <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save card'}</Button>
        </div>
      </form>
    </Dialog>, document.body)}
  </>;
}
