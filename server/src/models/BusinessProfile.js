import mongoose from 'mongoose';
import { LOGO_SIZES } from '@uae-vat-invoice/shared';
import { buildAddressSchema, email, IBAN_REGEX, phone, trimmedString, trn } from './fields.js';

export const SINGLETON_KEY = 'default';

// Fields needed for Article 59 are not `required` here: the owner may save a partial
// profile, and issuing is what checks completeness.
const businessProfileSchema = new mongoose.Schema(
  {
    // A unique constant key guarantees there is only ever one profile document.
    singleton: {
      type: String,
      enum: [SINGLETON_KEY],
      default: SINGLETON_KEY,
      unique: true,
      immutable: true,
    },
    legalName: trimmedString(),
    tradeName: trimmedString(),
    address: { type: buildAddressSchema(), default: () => ({}) },
    trn: trn(),
    email: email(),
    phone: phone(),
    bankName: trimmedString(),
    iban: trimmedString({
      uppercase: true,
      match: [IBAN_REGEX, 'iban must start with AE and be 23 characters'],
    }),
    invoicePrefix: trimmedString({
      default: 'INV',
      match: [/^[A-Z]{2,6}$/, 'invoicePrefix must be 2 to 6 capital letters'],
    }),
    defaultNotes: trimmedString(),
    paymentTerms: trimmedString(),
    logoSize: { type: String, enum: LOGO_SIZES },
    // Set only by the logo routes, never by the profile form (see businessController).
    logoId: { type: String, match: /^[a-f\d]{64}$/ },
  },
  { toJSON: { versionKey: false } },
);

businessProfileSchema.statics.getSingleton = function () {
  return this.findOneAndUpdate(
    { singleton: SINGLETON_KEY },
    { $setOnInsert: { singleton: SINGLETON_KEY } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  );
};

export default mongoose.model('BusinessProfile', businessProfileSchema);
