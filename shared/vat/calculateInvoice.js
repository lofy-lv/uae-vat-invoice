import { MAX_LINE_ITEMS, VAT_RATE_CODES } from '../constants.js';
import { divRound, MAX_MONEY_FILS } from '../money.js';
import { toMilli } from './quantity.js';
import { getRatePercent } from './rates.js';

const assertFils = (value, name) => {
  if (!Number.isSafeInteger(value) || value < 0 || value > MAX_MONEY_FILS) {
    throw new RangeError(`${name} must be a whole number of fils from 0 to ${MAX_MONEY_FILS}`);
  }
};

/** round(qty x unit price), in fils. Throws RangeError if the inputs or result are out of range. */
export function lineGrossFils(quantity, unitPriceFils) {
  assertFils(unitPriceFils, 'unitPriceFils');
  // BigInt because qtyMilli x price can pass 2^53 before the division brings it back down.
  const grossFils = divRound(BigInt(toMilli(quantity)) * BigInt(unitPriceFils), 1000n);
  if (grossFils > MAX_MONEY_FILS) throw new RangeError('Line amount is too large');
  return grossFils;
}

export function calculateLine(line, { reverseCharge = false } = {}) {
  const { quantity, unitPriceFils, discountFils = 0, vatRateCode = 'SR' } = line;

  const vatRatePercent = getRatePercent(vatRateCode);
  const grossFils = lineGrossFils(quantity, unitPriceFils);
  assertFils(discountFils, 'discountFils');
  if (discountFils > grossFils) throw new RangeError('Discount is more than the line amount');

  const netFils = grossFils - discountFils;
  // Reverse charge: the customer accounts for the VAT, so none is charged on the invoice.
  const vatFils = reverseCharge ? 0 : divRound(netFils * vatRatePercent, 100);

  return {
    ...line,
    discountFils,
    vatRateCode,
    vatRatePercent,
    grossFils,
    netFils,
    vatFils,
    totalFils: netFils + vatFils,
  };
}

/**
 * The one VAT engine, used by the browser for live totals and by the server on every save.
 * VAT is rounded per line (half up), then summed. Any totals in the input are ignored.
 */
export function calculateInvoice({ lineItems, reverseCharge = false }) {
  if (!Array.isArray(lineItems) || lineItems.length < 1 || lineItems.length > MAX_LINE_ITEMS) {
    throw new RangeError(`An invoice needs 1 to ${MAX_LINE_ITEMS} line items`);
  }

  const lines = lineItems.map((line) => calculateLine(line, { reverseCharge }));

  const totals = {
    subtotalFils: 0,
    discountFils: 0,
    taxableFils: 0,
    vatFils: 0,
    grandTotalFils: 0,
  };
  const byRate = new Map();
  for (const line of lines) {
    totals.subtotalFils += line.grossFils;
    totals.discountFils += line.discountFils;
    totals.taxableFils += line.netFils;
    totals.vatFils += line.vatFils;

    const rate = byRate.get(line.vatRateCode) ?? { taxableFils: 0, vatFils: 0 };
    rate.taxableFils += line.netFils;
    rate.vatFils += line.vatFils;
    byRate.set(line.vatRateCode, rate);
  }
  totals.grandTotalFils = totals.taxableFils + totals.vatFils;

  const vatBreakdown = VAT_RATE_CODES.filter((code) => byRate.has(code)).map((rateCode) => ({
    rateCode,
    ...byRate.get(rateCode),
  }));

  return { lineItems: lines, totals, vatBreakdown };
}
