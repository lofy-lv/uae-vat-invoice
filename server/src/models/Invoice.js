import mongoose from 'mongoose';
import {
  CURRENCY,
  INVOICE_STATUSES,
  INVOICE_TYPES,
  MAX_LINE_ITEMS,
  VAT_RATES,
  VAT_RATE_CODES,
} from '@uae-vat-invoice/shared';
import { buildAddressSchema, fils, trimmedString } from './fields.js';

const { Schema } = mongoose;

const QUANTITY_REGEX = /^\d+(\.\d{1,3})?$/;

const isIssuedOrVoid = function () {
  return this.status !== 'draft';
};
const isVoid = function () {
  return this.status === 'void';
};

// Snapshots copy already-validated records, so they keep only types, not format rules.
// A later edit to a stored record must never be able to make an old invoice invalid.
const supplierSnapshotSchema = new Schema(
  {
    legalName: String,
    tradeName: String,
    address: buildAddressSchema(),
    trn: String,
    email: String,
    phone: String,
    bankName: String,
    iban: String,
    logoId: String,
    logoSize: String,
  },
  { _id: false },
);

const customerSnapshotSchema = new Schema(
  {
    name: String,
    address: buildAddressSchema(),
    isVatRegistered: Boolean,
    trn: String,
    email: String,
    phone: String,
  },
  { _id: false },
);

const lineItemSchema = new Schema(
  {
    description: trimmedString({ required: true, minlength: 1, maxlength: 300 }),
    quantity: {
      type: Number,
      required: true,
      validate: {
        validator: (q) => q > 0 && QUANTITY_REGEX.test(String(q)),
        message: 'quantity must be greater than 0 with at most 3 decimals',
      },
    },
    unitPriceFils: fils({ required: true }),
    discountFils: fils({ default: 0 }),
    vatRateCode: { type: String, enum: VAT_RATE_CODES, default: 'SR' },
    vatRatePercent: {
      type: Number,
      required: true,
      validate: {
        validator: function (pct) {
          return VAT_RATES[this.vatRateCode] === pct;
        },
        message: 'vatRatePercent does not match vatRateCode',
      },
    },
    netFils: fils({ required: true }),
    vatFils: fils({ required: true }),
    totalFils: fils({ required: true }),
  },
  { _id: false },
);

const totalsSchema = new Schema(
  {
    subtotalFils: fils({ default: 0 }),
    discountFils: fils({ default: 0 }),
    taxableFils: fils({ default: 0 }),
    vatFils: fils({ default: 0 }),
    grandTotalFils: fils({ default: 0 }),
  },
  { _id: false },
);

const vatBreakdownSchema = new Schema(
  {
    rateCode: { type: String, enum: VAT_RATE_CODES, required: true },
    taxableFils: fils({ required: true }),
    vatFils: fils({ required: true }),
  },
  { _id: false },
);

const invoiceSchema = new Schema(
  {
    // Left unset (not null) on drafts; see the partial unique index below.
    invoiceNumber: trimmedString({ required: isIssuedOrVoid }),
    type: { type: String, enum: INVOICE_TYPES, default: 'full' },
    status: { type: String, enum: INVOICE_STATUSES, default: 'draft' },
    issueDate: { type: Date, required: true },
    supplyDate: { type: Date, required: true },
    dueDate: Date,
    customerId: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
    supplier: { type: supplierSnapshotSchema, required: isIssuedOrVoid },
    customer: { type: customerSnapshotSchema, required: isIssuedOrVoid },
    lineItems: {
      type: [lineItemSchema],
      validate: {
        validator: (items) => items.length >= 1 && items.length <= MAX_LINE_ITEMS,
        message: `An invoice needs 1 to ${MAX_LINE_ITEMS} line items`,
      },
    },
    totals: { type: totalsSchema, default: () => ({}) },
    vatBreakdown: { type: [vatBreakdownSchema], default: [] },
    currency: { type: String, enum: [CURRENCY], default: CURRENCY, immutable: true },
    reverseCharge: { type: Boolean, default: false },
    notes: trimmedString({ maxlength: 1000 }),
    issuedAt: { type: Date, required: isIssuedOrVoid },
    voidedAt: { type: Date, required: isVoid },
    voidReason: trimmedString({ required: [isVoid, 'voidReason is required when voiding'] }),
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  {
    // Every save checks the version it loaded, so a draft edit that races an issue fails
    // instead of overwriting the issued invoice.
    optimisticConcurrency: true,
    toJSON: {
      versionKey: false,
      transform: (_doc, ret) => {
        ret.invoiceNumber ??= null;
        return ret;
      },
    },
  },
);

invoiceSchema.index({ status: 1, issueDate: -1 });
invoiceSchema.index({ customerId: 1 });
// A plain sparse index still indexes explicit nulls, so two drafts saved with
// invoiceNumber: null would collide. Indexing only string values avoids that.
invoiceSchema.index(
  { invoiceNumber: 1 },
  { unique: true, partialFilterExpression: { invoiceNumber: { $type: 'string' } } },
);

export default mongoose.model('Invoice', invoiceSchema);
