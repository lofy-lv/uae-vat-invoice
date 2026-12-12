import { z } from 'zod';
import {
  addressSchema,
  cleanObject,
  emailSchema,
  optional,
  phoneSchema,
  trnSchema,
} from './common.js';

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
