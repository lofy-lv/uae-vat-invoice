import mongoose from 'mongoose';
import { buildAddressSchema, email, phone, trimmedString, trn } from './fields.js';

const customerSchema = new mongoose.Schema(
  {
    name: trimmedString({ required: true, minlength: 2, maxlength: 200 }),
    address: { type: buildAddressSchema({ required: ['line1', 'city'] }), required: true },
    isVatRegistered: { type: Boolean, default: false },
    trn: trn({
      required: [
        function () {
          return this.isVatRegistered;
        },
        'trn is required when the customer is VAT registered',
      ],
    }),
    email: email(),
    phone: phone(),
    isArchived: { type: Boolean, default: false },
  },
  { toJSON: { versionKey: false } },
);

customerSchema.index({ name: 'text' });
customerSchema.index({ trn: 1 });

export default mongoose.model('Customer', customerSchema);
