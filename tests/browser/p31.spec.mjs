import { test, expect } from '@playwright/test';
import { syntheticRemote, cardA, cardB } from '../syncFixtures.mjs';
import { setup, start, snapshot, active, settings, cards, syncPoll } from './walletFixture.mjs';

const number = '6300000000030123';
async function entry(page, balance = '12.34', cardNumber = number, pin = '0007') {
  await page.locator('#add-card').click();
  await expect(page.getByLabel('Card number', { exact: true })).toBeFocused();
  await page.getByLabel('Card number', { exact: true }).fill(cardNumber);
  await page.getByLabel('PIN', { exact: true }).fill(pin);
  await page.getByLabel('Recorded balance (CAD)').fill(balance);
}
const save = page => page.getByRole('button', { name: 'Save card', exact: true }).click();

test('P3.1 first and subsequent offline acquisition, exact validation, zero evidence, abort/retry and mobile keyboard', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 412, height: 923 } });
  const qa = await setup(context, await syntheticRemote(), []); qa.mock.offline = true;
  const page = await context.newPage(); await page.goto('/');
  await expect(page.getByText('No gift cards yet', { exact: true })).toBeVisible();
  await entry(page, '1.234'); await save(page);
  await expect(page.getByRole('alert')).toContainText('two decimal');
  await page.getByLabel('Recorded balance (CAD)').fill('0.00');
  await page.getByLabel('Notes (optional)').fill('Synthetic recorded zero');
  const bounds = await page.getByRole('dialog').boundingBox();
  expect(bounds.y).toBeGreaterThanOrEqual(0); expect(bounds.y + bounds.height).toBeLessThanOrEqual(923);
  await expect(page.getByRole('heading', { name: 'Add Walmart card' })).toBeInViewport();
  await page.screenshot({ path: test.info().outputPath('acquisition-mobile.png'), fullPage: true });
  await page.getByRole('button', { name: 'Cancel', exact: true }).focus();
  await page.keyboard.press('Shift+Tab'); await expect(page.getByLabel('Notes (optional)')).toBeFocused();
  await page.getByRole('button', { name: 'Save card', exact: true }).focus(); await page.keyboard.press('Tab');
  await expect(page.getByLabel('Card number', { exact: true })).toBeFocused();
  await page.evaluate(() => sessionStorage.setItem('qa-fail', 'yes')); await save(page);
  await expect(page.getByRole('alert')).toHaveText('QA transaction failure');
  await expect(page.getByRole('alert')).toBeFocused();
  await expect(page.getByLabel('PIN', { exact: true })).toHaveValue('0007');
  expect(active(await snapshot(page)).cards).toHaveLength(0);
  await save(page); await expect(page.locator('#add-card')).toBeFocused();
  await expect(page.getByText('Card added. Saved on this device.', { exact: true })).toBeVisible();
  const p = active(await snapshot(page));
  expect(p.cards[0]).toMatchObject({ pin: '0007', currentBalance: 0, startingBalance: 0, used: false });
  expect(p.cards[0].lastBalanceChecked).toBeUndefined(); expect(p.recoveryEvidence.cards[number]?.zeroObservation).toBeUndefined();
  expect(p.pending[0]).toMatchObject({ kind: 'csv-recovery', before: null });
  await page.reload(); await expect(page.locator('#add-card')).toBeEnabled();
  expect(active(await snapshot(page)).cards[0].pin).toBe('0007');
  for (const pin of ['0007', '9999']) {
    await entry(page, '20', number, pin); await save(page);
    await expect(page.getByRole('alert')).toContainText(pin === '0007' ? 'already saved' : 'different saved credentials');
    await page.keyboard.press('Escape'); await expect(page.locator('#add-card')).toBeFocused();
  }
  await entry(page, '15.25', '6300000000040123'); await save(page);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(active(await snapshot(page)).cards).toHaveLength(2);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  expect(qa.errors).toEqual([]); await context.close();
});

test('P3.1 populated/filtered Cards retain selection, preferences and unrelated Manual/Batch work; online confirmation', async ({ browser }) => {
  const remote = await syntheticRemote([cardA, cardB]), context = await browser.newContext();
  const qa = await setup(context, remote, []), page = await context.newPage(); await start(page); qa.mock.offline = true;
  await page.getByText(/0042/).first().click(); await cards(page);
  await page.locator('#nav-review').click(); await page.getByRole('button', { name: /^Select cards \(/ }).click();
  await page.getByLabel('Verified balance (CAD)').fill('33.33');
  await page.getByRole('button', { name: 'Companion / Batch', exact: true }).click();
  await page.getByRole('button', { name: 'Prepare selected cards', exact: true }).click();
  await page.getByRole('textbox', { name: 'Paste results', exact: true }).fill('Retained synthetic draft');
  const before = active(await snapshot(page)); await cards(page);
  await entry(page); await save(page); await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(active(await snapshot(page)).ledger).toEqual(before.ledger);
  await page.locator('#nav-detail').click(); await expect(page.locator('#card-detail')).toContainText('0042');
  await page.locator('#nav-review').click();
  await expect(page.getByRole('textbox', { name: 'Paste results', exact: true })).toHaveValue('Retained synthetic draft');
  await page.getByRole('button', { name: 'Manual', exact: true }).click();
  await expect(page.getByLabel('Verified balance (CAD)')).toHaveValue('33.33');
  await settings(page); await page.getByLabel('Sort gift cards').selectOption('balance-desc');
  await page.getByText('Hide $0 Cards', { exact: true }).click();
  await cards(page); await entry(page, '0', '6300000000040123'); await save(page);
  await expect(page.getByRole('dialog')).toHaveCount(0);
  qa.mock.offline = false; await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await syncPoll(async () => active(await snapshot(page)).pending.length).toBe(0);
  expect((await remote.read()).cards).toHaveLength(4);
  await expect(page.getByText('Synced', { exact: true })).toBeVisible();
  await settings(page); await expect(page.getByLabel('Sort gift cards')).toHaveValue('balance-desc');
  expect(qa.errors).toEqual([]); await context.close();
});

test('P3.1 repeated submissions wait for completion and old context completion cannot replace a new draft', async ({ browser }) => {
  const context = await browser.newContext(), qa = await setup(context, await syntheticRemote([cardA]), []);
  const page = await context.newPage(); await start(page); qa.mock.offline = true;
  await entry(page);
  await page.evaluate(() => sessionStorage.setItem('qa-hold-selection', 'yes'));
  await save(page); await expect(page.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  await page.keyboard.press('Tab'); await expect(page.getByRole('dialog')).toBeFocused();
  await expect.poll(() => page.evaluate(() => typeof window.qaCompleteSelection)).toBe('function');
  await page.evaluate(() => sessionStorage.removeItem('qa-hold-selection'));
  await page.getByRole('dialog').locator('form').dispatchEvent('submit');
  expect(active(await snapshot(page)).cards.filter(card => card.cardNumber === number)).toHaveLength(1);
  const other = await context.newPage(); await other.goto('/');
  await other.evaluate(async () => {
    const { openInventory, inventoryContext, operationId } = await import('/src/lib/inventory.js');
    const channel = new BroadcastChannel('walmartGc.inventory');
    const store = openInventory({ notify: () => channel.postMessage('committed') });
    const state = await store.read(); await store.commit({ id: operationId(), ...inventoryContext(state), kind: 'begin-context' });
    await store.close(); channel.close();
  });
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await entry(page, '99', '6300000000040123');
  await page.evaluate(() => window.qaCompleteSelection());
  await expect(page.getByLabel('Recorded balance (CAD)')).toHaveValue('99');
  await expect(page.getByText('Card added. Saved on this device.', { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Save card', exact: true })).toBeEnabled();
  expect(qa.errors).toEqual([]); await context.close();
});

test('P3.1 filtered Cards offers acquisition without resetting hidden-zero/used preferences', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const qa = await setup(context, await syntheticRemote([{ ...cardA, used: true }]), []);
  const page = await context.newPage(); await start(page); qa.mock.offline = true;
  await settings(page); await page.getByText('Hide $0 Cards', { exact: true }).click(); await cards(page);
  await expect(page.getByText('All registered cards are filtered out', { exact: true })).toBeVisible();
  await entry(page, '0'); await page.screenshot({ path: test.info().outputPath('acquisition-desktop.png'), fullPage: true });
  await expect(page.getByRole('heading', { name: 'Add Walmart card' })).toBeInViewport();
  await expect(page.getByRole('button', { name: 'Save card', exact: true })).toBeInViewport();
  await save(page); await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('All registered cards are filtered out', { exact: true })).toBeVisible();
  expect(active(await snapshot(page)).cards).toHaveLength(2);
  await settings(page); await expect(page.getByLabel('Hide $0 Cards')).toBeChecked();
  await expect(page.getByLabel('Hide Used Cards')).toBeChecked();
  expect(qa.errors).toEqual([]); await context.close();
});
