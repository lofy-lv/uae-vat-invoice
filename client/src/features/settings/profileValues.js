import { logoSizeOf } from '@uae-vat-invoice/shared';

const text = (value) => value ?? '';

export const pick = (object, fields) =>
  Object.fromEntries(fields.filter((f) => object?.[f] !== undefined).map((f) => [f, object[f]]));

/** Saved profile -> form values. Inputs need '' rather than undefined to stay controlled. */
export const toDetailsValues = (profile = {}) => ({
  legalName: text(profile.legalName),
  tradeName: text(profile.tradeName),
  address: {
    line1: text(profile.address?.line1),
    line2: text(profile.address?.line2),
    city: text(profile.address?.city),
    emirate: text(profile.address?.emirate),
  },
  trn: text(profile.trn),
  email: text(profile.email),
  phone: text(profile.phone),
  bankName: text(profile.bankName),
  iban: text(profile.iban),
});

export const toInvoiceSettingsValues = (profile = {}) => ({
  invoicePrefix: text(profile.invoicePrefix),
  paymentTerms: text(profile.paymentTerms),
  defaultNotes: text(profile.defaultNotes),
  logoSize: logoSizeOf(profile.logoSize),
});
