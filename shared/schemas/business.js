import { z } from 'zod';
import { EMIRATES } from '../constants.js';
import {
  addressSchema,
  cleanObject,
  emailSchema,
  ibanSchema,
  optional,
  optionalText,
  phoneSchema,
  TRN_REGEX,
  trnSchema,
} from './common.js';

export const DEFAULT_INVOICE_PREFIX = 'INV';

// Every field is optional so the owner can save a half-finished profile. Issuing an invoice
// is what demands the Article 59 fields (see getMissingProfileFields).
const businessDetailsShape = {
  legalName: optionalText(200, 'Legal name'),
  tradeName: optionalText(200, 'Trade name'),
  address: addressSchema().optional(),
  trn: optional(trnSchema),
  email: optional(emailSchema),
  phone: optional(phoneSchema),
  bankName: optionalText(100, 'Bank name'),
  iban: optional(ibanSchema),
};

const invoiceSettingsShape = {
  invoicePrefix: optional(
    z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{2,6}$/, { error: 'Invoice prefix must be 2 to 6 letters' }),
  ).transform((value) => value ?? DEFAULT_INVOICE_PREFIX),
  defaultNotes: optionalText(1000, 'Default notes'),
  paymentTerms: optionalText(200, 'Payment terms'),
};

/** The whole profile: the body of PUT /api/business, which replaces every field. */
export const businessProfileSchema = cleanObject({
  ...businessDetailsShape,
  ...invoiceSettingsShape,
});

/** The two Settings sections. Each form validates its own fields, then sends the full profile. */
export const businessDetailsSchema = cleanObject(businessDetailsShape);
export const invoiceSettingsSchema = cleanObject(invoiceSettingsShape);

export const BUSINESS_DETAILS_FIELDS = Object.keys(businessDetailsShape);
export const INVOICE_SETTINGS_FIELDS = Object.keys(invoiceSettingsShape);
export const BUSINESS_PROFILE_FIELDS = [...BUSINESS_DETAILS_FIELDS, ...INVOICE_SETTINGS_FIELDS];

const hasText = (value) => typeof value === 'string' && value.trim() !== '';

const REQUIRED_TO_ISSUE = [
  ['legalName', (p) => hasText(p.legalName)],
  ['address.line1', (p) => hasText(p.address?.line1)],
  ['address.city', (p) => hasText(p.address?.city)],
  ['address.emirate', (p) => EMIRATES.includes(p.address?.emirate)],
  ['trn', (p) => TRN_REGEX.test(p.trn ?? '')],
];

/** The Article 59 supplier fields still missing before an invoice can be issued. */
export const getMissingProfileFields = (profile) =>
  REQUIRED_TO_ISSUE.filter(([, isPresent]) => !isPresent(profile ?? {})).map(([field]) => field);

export const isProfileComplete = (profile) => getMissingProfileFields(profile).length === 0;
