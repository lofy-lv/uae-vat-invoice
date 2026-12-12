import mongoose from 'mongoose';
import { EMIRATES } from '@uae-vat-invoice/shared';

export const TRN_REGEX = /^\d{15}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_REGEX = /^\+971\d{8,9}$/;
export const IBAN_REGEX = /^AE\d{21}$/;

export const fils = (options = {}) => ({
  type: Number,
  min: 0,
  validate: { validator: Number.isInteger, message: '{PATH} must be a whole number of fils' },
  ...options,
});

export const trimmedString = (options = {}) => ({ type: String, trim: true, ...options });

export const trn = (options = {}) =>
  trimmedString({ match: [TRN_REGEX, '{PATH} must be exactly 15 digits'], ...options });

export const email = (options = {}) =>
  trimmedString({
    lowercase: true,
    match: [EMAIL_REGEX, '{PATH} is not a valid email'],
    ...options,
  });

export const phone = (options = {}) =>
  trimmedString({ match: [PHONE_REGEX, '{PATH} must be in +971 format'], ...options });

export const buildAddressSchema = ({ required = [] } = {}) =>
  new mongoose.Schema(
    {
      line1: trimmedString({ required: required.includes('line1') }),
      line2: trimmedString(),
      city: trimmedString({ required: required.includes('city') }),
      emirate: trimmedString({ enum: EMIRATES, required: required.includes('emirate') }),
      country: { type: String, enum: ['AE'], default: 'AE' },
    },
    { _id: false },
  );
