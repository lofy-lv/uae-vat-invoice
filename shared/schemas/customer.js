import { z } from 'zod';
import {
  addressSchema,
  cleanObject,
  emailSchema,
  optional,
  optionalText,
  phoneSchema,
  trnSchema,
} from './common.js';

export const CUSTOMER_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

/** Query string of GET /api/customers. Every value arrives as a string. */
export const customerListQuerySchema = cleanObject({
  search: optionalText(100, 'Search'),
  archived: z
    .enum(['true', 'false'], { error: 'archived must be true or false' })
    .transform((value) => value === 'true')
    .default(false),
  page: z.coerce
    .number({ error: 'page must be a whole number from 1' })
    .int({ error: 'page must be a whole number from 1' })
    .min(1, { error: 'page must be a whole number from 1' })
    .max(10_000, { error: 'page is too large' })
    .default(1),
  limit: z.coerce
    .number({ error: `limit must be a whole number from 1 to ${MAX_PAGE_SIZE}` })
    .int({ error: `limit must be a whole number from 1 to ${MAX_PAGE_SIZE}` })
    .min(1, { error: `limit must be a whole number from 1 to ${MAX_PAGE_SIZE}` })
    .max(MAX_PAGE_SIZE, { error: `limit must be a whole number from 1 to ${MAX_PAGE_SIZE}` })
    .default(CUSTOMER_PAGE_SIZE),
});

export const archiveCustomerSchema = z.strictObject({
  isArchived: z.boolean({ error: 'isArchived must be true or false' }),
});

export const customerSchema = cleanObject({
  name: z
    .string({ error: 'Name is required' })
    .trim()
    .min(2, { error: 'Name must be at least 2 characters' })
    .max(200, { error: 'Name must be at most 200 characters' }),
  address: addressSchema({ requireLine1AndCity: true }),
  isVatRegistered: z.boolean().default(false),
  trn: optional(trnSchema),
  email: optional(emailSchema),
  phone: optional(phoneSchema),
}).superRefine((customer, ctx) => {
  if (customer.isVatRegistered && !customer.trn) {
    ctx.addIssue({
      code: 'custom',
      path: ['trn'],
      message: 'TRN is required for a VAT-registered customer',
    });
  }
});
