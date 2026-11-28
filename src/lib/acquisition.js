import { isValidWalmartGiftCardNumber, bundledSampleGiftCards, todayString, normalizeCardNumber } from './cards.js';

export function quarantinedAcquisitionIdentity(quarantine, number) {
  return quarantine.some(item => {
    const records = [item.record, ...(Array.isArray(item.cards) ? item.cards : [])];
    const bytes = item.kind === 'legacy-inventory' ? item.raw : item.raw?.cards;
    if (typeof bytes === 'string') {
      try { const parsed = JSON.parse(bytes); if (Array.isArray(parsed)) records.push(...parsed); }
      catch { /* Unreadable originals stay preserved; no identity can be inferred. */ }
    }
    return records.some(record => record && normalizeCardNumber(record.cardNumber) === number);
  });
}

// Deliberately narrower than historical CSV normalization: entry must be exact.
export function acquisitionCard({ cardNumber, pin, balance, notes = '' }) {
  if (typeof cardNumber !== 'string' || !isValidWalmartGiftCardNumber(cardNumber))
    throw new Error('Enter a 16-digit Walmart Canada card number starting with 63.');
  cardNumber = cardNumber.trim();
  if (bundledSampleGiftCards.some(card => card.cardNumber === cardNumber))
    throw new Error('Bundled sample cards cannot be added.');
  if (typeof pin !== 'string' || !/^\d{4}$/.test(pin.trim()))
    throw new Error('Enter a four-digit PIN.');
  if (typeof balance !== 'string' || !/^\d+(?:\.\d{1,2})?$/.test(balance.trim()))
    throw new Error('Enter a nonnegative CAD amount with at most two decimal places.');
  const [whole, fraction = ''] = balance.trim().split('.');
  const cents = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  const amount = Number(cents) / 100;
  if (cents > BigInt(Number.MAX_SAFE_INTEGER) || !Number.isFinite(amount)
      || amount.toFixed(2) !== `${BigInt(whole)}.${fraction.padEnd(2, '0')}`)
    throw new Error('Enter a CAD amount that can be recorded exactly.');
  if (typeof notes !== 'string') throw new Error('Enter text for notes.');
  const date = todayString();
  return { cardNumber, pin: pin.trim(), merchant: 'walmart-ca', merchantInferred: 'walmart-ca',
    startingBalance: amount, currentBalance: amount, dateAdded: date, dateUpdated: date,
    dateUsed: '', used: false, notes };
}
