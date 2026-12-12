import { z } from 'zod';
import { EMIRATES } from '../constants.js';
import { parseFils } from '../money.js';
import { parseMilli } from '../vat/quantity.js';

export const TRN_REGEX = /^\d{15}$/;
export const PHONE_REGEX = /^\+971\d{8,9}$/;
export const IBAN_REGEX = /^AE\d{21}$/;
export const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

const TRN_MESSAGE = 'TRN must be exactly 15 digits';

const isBlank = (value) =>
  value === undefined || value === null || (typeof value === 'string' && value.trim() === '');

const dropUndefined = (object) =>
  Object.fromEntries(Object.entries(object).filter(([, value]) => value !== undefined));

/**
 * Wraps an optional field so a blank form input ("" or spaces) counts as "not set".
 * HTML forms send empty strings, and those must not fail format checks like TRN or email.
 */
export const optional = (schema) =>
  z.preprocess((value) => (isBlank(value) ? undefined : value), schema.optional());

/** A strict object (unknown keys rejected) whose output leaves out unset optional fields. */
export const cleanObject = (shape) => z.strictObject(shape).transform(dropUndefined);

export const requiredText = (max, label) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, { error: `${label} is required` })
    .max(max, { error: `${label} must be at most ${max} characters` });

export const optionalText = (max, label = 'This field') =>
  optional(
    z
      .string()
      .trim()
      .max(max, { error: `${label} must be at most ${max} characters` }),
  );

export const trnSchema = z
  .string({ error: TRN_MESSAGE })
  .transform((value) => value.replace(/[\s-]/g, ''))
  .pipe(z.string().regex(TRN_REGEX, { error: TRN_MESSAGE }));

export const emailSchema = z
  .string({ error: 'Email is required' })
  .trim()
  .toLowerCase()
  .pipe(z.email({ error: 'Enter a valid email address' }));

export const phoneSchema = z
  .string()
  .transform((value) => value.replace(/[\s-]/g, ''))
  .pipe(
    z.string().regex(PHONE_REGEX, { error: 'Phone must be in +971 format, e.g. +971501234567' }),
  );

export const ibanSchema = z
  .string()
  .transform((value) => value.replace(/\s/g, '').toUpperCase())
  .pipe(z.string().regex(IBAN_REGEX, { error: 'IBAN must be AE followed by 21 digits' }));

export const emirateSchema = z.enum(EMIRATES, { error: 'Choose one of the 7 emirates' });

export const objectIdSchema = (message) =>
  z.string({ error: message }).regex(OBJECT_ID_REGEX, { error: message });

export const addressSchema = ({ requireLine1AndCity = false } = {}) =>
  cleanObject({
    line1: requireLine1AndCity
      ? requiredText(200, 'Address line 1')
      : optionalText(200, 'Address line 1'),
    line2: optionalText(200, 'Address line 2'),
    city: requireLine1AndCity ? requiredText(100, 'City') : optionalText(100, 'City'),
    emirate: optional(emirateSchema),
    country: z.literal('AE', { error: 'Country must be AE (United Arab Emirates)' }).default('AE'),
  });

const numberOrString = (requiredMessage, invalidMessage) =>
  z.union([z.string(), z.number()], {
    error: (issue) => (issue.input === undefined ? requiredMessage : invalidMessage),
  });

/** A decimal AED amount ("1,250.50", "99.99" or 99.99) converted to whole fils. */
export const moneySchema = (label) => {
  const invalid = `${label} must be 0 or more, with up to 2 decimals`;
  return numberOrString(`${label} is required`, invalid).transform((value, ctx) => {
    const fils = parseFils(value);
    if (fils === null) {
      ctx.addIssue({ code: 'custom', message: invalid, input: value });
      return z.NEVER;
    }
    return fils;
  });
};

/** A quantity above 0 with up to 3 decimals, returned as a plain number (e.g. 1.5). */
export const quantitySchema = () => {
  const invalid = 'Quantity must be more than 0, with up to 3 decimals';
  return numberOrString('Quantity is required', invalid).transform((value, ctx) => {
    const milli = parseMilli(value);
    if (milli === null) {
      ctx.addIssue({ code: 'custom', message: invalid, input: value });
      return z.NEVER;
    }
    return milli / 1000;
  });
};
