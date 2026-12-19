import { z } from 'zod';
import { INVOICE_STATUSES, MAX_LINE_ITEMS, VAT_RATE_CODES } from '../constants.js';
import { fromFils } from '../money.js';
import { lineGrossFils } from '../vat/calculateInvoice.js';
import {
  cleanObject,
  moneySchema,
  objectIdSchema,
  optional,
  optionalText,
  quantitySchema,
  requiredText,
} from './common.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const UAE_OFFSET_MS = 4 * 60 * 60 * 1000;
export const LATE_ISSUE_DAYS = 14;

/** Today's date in the UAE as "YYYY-MM-DD". The UAE is UTC+4 all year (no daylight saving). */
export const todayInUae = () => new Date(Date.now() + UAE_OFFSET_MS).toISOString().slice(0, 10);

const isCalendarDate = (value) => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const dateSchema = (label) =>
  z
    .string({ error: `${label} is required` })
    .regex(/^\d{4}-\d{2}-\d{2}$/, { error: `${label} must be a valid date` })
    .refine(isCalendarDate, { error: `${label} must be a valid date` });

/** True when the invoice is issued more than 14 days after the supply: a warning, not an error. */
export function isLateIssue(issueDate, supplyDate) {
  if (!issueDate || !supplyDate) return false;
  const days = (Date.parse(issueDate) - Date.parse(supplyDate)) / DAY_MS;
  return days > LATE_ISSUE_DAYS;
}

export const lineItemInputSchema = cleanObject({
  description: requiredText(300, 'Description'),
  quantity: quantitySchema(),
  unitPrice: moneySchema('Unit price'),
  discount: optional(moneySchema('Discount')),
  vatRateCode: z.enum(VAT_RATE_CODES, { error: 'Choose a VAT rate' }).default('SR'),
})
  .superRefine((line, ctx) => {
    let grossFils;
    try {
      grossFils = lineGrossFils(line.quantity, line.unitPrice);
    } catch {
      ctx.addIssue({ code: 'custom', path: ['unitPrice'], message: 'Line amount is too large' });
      return;
    }
    if ((line.discount ?? 0) > grossFils) {
      ctx.addIssue({
        code: 'custom',
        path: ['discount'],
        message: `Discount cannot be more than the line amount (AED ${fromFils(grossFils)})`,
      });
    }
  })
  .transform(({ unitPrice, discount, ...line }) => ({
    description: line.description,
    quantity: line.quantity,
    unitPriceFils: unitPrice,
    discountFils: discount ?? 0,
    vatRateCode: line.vatRateCode,
  }));

/**
 * The body for creating or updating a draft. Prices arrive as decimal strings and leave as
 * whole fils. Totals are deliberately not accepted: the server always recalculates them.
 */
export const invoiceDraftSchema = cleanObject({
  customerId: objectIdSchema('Choose a customer'),
  issueDate: dateSchema('Issue date').refine((date) => date <= todayInUae(), {
    error: 'Issue date cannot be in the future',
  }),
  supplyDate: dateSchema('Date of supply'),
  dueDate: optional(dateSchema('Due date')),
  lineItems: z
    .array(lineItemInputSchema, { error: 'Add at least one line item' })
    .min(1, { error: 'Add at least one line item' })
    .max(MAX_LINE_ITEMS, { error: `An invoice can have at most ${MAX_LINE_ITEMS} line items` }),
  reverseCharge: z.boolean().default(false),
  notes: optionalText(1000, 'Notes'),
}).superRefine((invoice, ctx) => {
  if (invoice.dueDate && invoice.dueDate < invoice.issueDate) {
    ctx.addIssue({
      code: 'custom',
      path: ['dueDate'],
      message: 'Due date must be on or after the issue date',
    });
  }
});

export const INVOICE_PAGE_SIZE = 20;

const pageNumber = (label, max, fallback) =>
  z.coerce
    .number({ error: `${label} must be a whole number from 1 to ${max}` })
    .int({ error: `${label} must be a whole number from 1 to ${max}` })
    .min(1, { error: `${label} must be a whole number from 1 to ${max}` })
    .max(max, { error: `${label} must be a whole number from 1 to ${max}` })
    .default(fallback);

/** Query string of GET /api/invoices. `from` and `to` filter the issue date, both inclusive. */
export const invoiceListQuerySchema = cleanObject({
  search: optionalText(100, 'Search'),
  status: optional(z.enum(INVOICE_STATUSES, { error: 'Status must be draft, issued or void' })),
  from: optional(dateSchema('From date')),
  to: optional(dateSchema('To date')),
  page: pageNumber('page', 10_000, 1),
  limit: pageNumber('limit', 100, INVOICE_PAGE_SIZE),
}).superRefine((query, ctx) => {
  if (query.from && query.to && query.to < query.from) {
    ctx.addIssue({
      code: 'custom',
      path: ['to'],
      message: 'To date must be on or after From date',
    });
  }
});

/** Query string of GET /api/stats/summary. Without a month, the current UAE month is used. */
export const statsSummaryQuerySchema = cleanObject({
  month: z
    .string({ error: 'month must be in YYYY-MM format' })
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, { error: 'month must be in YYYY-MM format' })
    .default(() => todayInUae().slice(0, 7)),
});

export const VOID_REASON_MIN = 5;
export const VOID_REASON_MAX = 300;

export const voidInvoiceSchema = z.strictObject({
  reason: z
    .string({ error: 'Give a reason for voiding' })
    .trim()
    // A blank box (the form always sends a string) asks for a reason, not for more characters.
    .min(1, { error: 'Give a reason for voiding', abort: true })
    .min(VOID_REASON_MIN, { error: `Reason must be at least ${VOID_REASON_MIN} characters` })
    .max(VOID_REASON_MAX, { error: `Reason must be at most ${VOID_REASON_MAX} characters` }),
});
