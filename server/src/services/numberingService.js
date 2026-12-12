import { todayInUae } from '@uae-vat-invoice/shared';
import { Counter } from '../models/index.js';
import { invoiceCounterId } from '../models/Counter.js';

export const formatInvoiceNumber = (prefix, year, seq) =>
  `${prefix}-${year}-${String(seq).padStart(4, '0')}`;

/**
 * Takes the next invoice number for the current UAE year, e.g. INV-2026-0001.
 * Must run inside the issuing transaction: `$inc` is atomic, so two issues never get the same
 * number, and if the transaction aborts the increment is rolled back, so no number is skipped.
 */
export async function nextInvoiceNumber(session, { prefix }) {
  if (!session) throw new Error('nextInvoiceNumber must run inside a transaction');

  const year = Number(todayInUae().slice(0, 4));
  const { seq } = await Counter.findOneAndUpdate(
    { _id: invoiceCounterId(year) },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after', session },
  );
  return formatInvoiceNumber(prefix, year, seq);
}
