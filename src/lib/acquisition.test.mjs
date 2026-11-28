import assert from 'node:assert/strict';
import { test } from 'node:test';
import { acquisitionCard } from './acquisition.js';
import { migrateLegacy, reduceInventory, inventoryContext, openInventory, profileOf } from './inventory.js';
import { syntheticIndexedDB } from '../../tests/syntheticIndexedDB.mjs';
import { syntheticRemote, commitRequest } from '../../tests/syncFixtures.mjs';
import { credentialAmbiguous } from './inventoryRecovery.js';

const draft = { cardNumber: '6300000000030123', pin: '0007', balance: '12.34', notes: 'Synthetic acquisition' };
const fresh = () => migrateLegacy({ cards: null, ledger: null, sheets: null, sync: null });
const add = (state, id = 'acquire', values = draft) => ({ id, ...inventoryContext(state), kind: 'add-card', draft: values });

test('acquisition validates exact input, leading zeros, UTC dates and recorded zero without proof', () => {
  for (const balance of ['', '-1', '1.234', '1e2', '$1', 'NaN', 'Infinity', '9007199254740992', '1,000'])
    assert.throws(() => acquisitionCard({ ...draft, balance }));
  for (const pin of ['123', '12345', 'ABCD', 7]) assert.throws(() => acquisitionCard({ ...draft, pin }));
  for (const cardNumber of ['6400000000030123', '630000000003012', '6351234567890123', '63a00000000030123'])
    assert.throws(() => acquisitionCard({ ...draft, cardNumber }));
  const state = reduceInventory(fresh(), add(fresh(), 'zero', { ...draft, balance: '0.00' }));
  const p = profileOf(state), card = p.cards[0];
  assert.equal(card.pin, '0007'); assert.equal(card.currentBalance, 0); assert.equal(card.startingBalance, 0);
  assert.equal(card.used, false); assert.equal(card.dateAdded, new Date().toISOString().slice(0, 10));
  assert.equal(card.dateUpdated, card.dateAdded); assert.equal(card.merchant, 'walmart-ca');
  assert.equal(card.lastBalanceChecked, undefined); assert.equal(card.lastBalanceCheckedAt, undefined);
  assert.equal(p.recoveryEvidence.cards[card.cardNumber]?.zeroObservation, undefined);
  assert.equal(p.pending[0].kind, 'csv-recovery'); assert.equal(p.pending[0].before, null);
});

test('add-only reducer rejects existing/conflicting, tombstoned, quarantined and stale-context identities intact', () => {
  const state = reduceInventory(fresh(), add(fresh()));
  assert.deepEqual(reduceInventory(state, add(fresh())), state);
  for (const pin of ['0007', '9999']) assert.throws(() => reduceInventory(state, add(state, 'again', { ...draft, pin })), /already|credentials/);
  for (const kind of ['tombstone', 'conflict', 'legacy', 'raw', 'sheet']) {
    const blocked = fresh();
    if (kind === 'tombstone') profileOf(blocked).recoveryEvidence.tombstones[draft.cardNumber] = { id: 'deleted' };
    if (kind === 'conflict') profileOf(blocked).recoveryEvidence.cards[draft.cardNumber] = { money: 0, conflicts: [{ kind: 'credentials' }] };
    if (kind === 'legacy') blocked.quarantine.push({ kind: 'legacy-card', record: { ...draft, cardNumber: ` ${draft.cardNumber} ` } });
    if (kind === 'raw') blocked.quarantine.push({ kind: 'legacy-after-migration', raw: { cards: JSON.stringify([draft]) } });
    if (kind === 'sheet') blocked.quarantine.push({ kind: 'sheet-read-conflict', cards: [draft] });
    const before = structuredClone(blocked);
    assert.throws(() => reduceInventory(blocked, add(blocked)), /recovery/); assert.deepEqual(blocked, before);
  }
  assert.throws(() => reduceInventory({ ...state, contextGeneration: 2 }, add(state, 'late')), /context/);
});

test('transaction abort/retry, concurrent same-identity commands and offline reopen retain one durable addition', async () => {
  const indexedDB = syntheticIndexedDB(), storage = { getItem: () => null };
  const a = openInventory({ indexedDB, storage }), b = openInventory({ indexedDB, storage });
  const state = await a.initialize(), command = add(state);
  indexedDB.failNextWrite = true;
  await assert.rejects(a.commit(command), /storage failure/); assert.deepEqual(await a.read(), state);
  const results = await Promise.allSettled([a.commit(command), b.commit(add(state, 'second'))]);
  assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
  assert.equal(profileOf(await b.read()).pending.length, 1);
  await a.close(); await b.close();
  const reopened = openInventory({ indexedDB, storage });
  assert.equal(profileOf(await reopened.initialize()).cards[0].pin, '0007'); await reopened.close();
});

test('unchanged protected protocol accepts additions and conservatively reconciles concurrent remote acquisition', async () => {
  for (const variant of ['different', 'balance', 'credentials']) {
    const remote = await syntheticRemote(), base = await remote.read();
    const local = profileOf(reduceInventory(fresh(), add(fresh())));
    const other = profileOf(reduceInventory(fresh(), add(fresh(), 'other', { ...draft,
      ...(variant === 'different' ? { cardNumber: '6300000000040123' } : variant === 'balance' ? { balance: '99.00' } : { pin: '9999' }) })));
    await remote.coordinator.run(await commitRequest(remote, other.cards, other.pending, 'remote-add', base));
    const request = await commitRequest(remote, local.cards, local.pending, 'local-add', base);
    await remote.coordinator.run(request);
    const saved = await remote.read();
    if (variant === 'different') assert.equal(saved.cards.length, 2);
    else {
      assert.equal(saved.cards.length, 1);
      if (variant === 'balance') assert.equal(saved.cards[0].pendingReconciliation, true);
      else assert.equal(credentialAmbiguous(saved.evidence, draft.cardNumber), true);
      assert.ok(saved.evidence.cards[draft.cardNumber].conflicts.length);
    }
    const writes = remote.writes; await remote.coordinator.run(request); assert.equal(remote.writes, writes);
  }
});
