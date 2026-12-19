import mongoose from 'mongoose';
import { LOGO_TYPES } from '@uae-vat-invoice/shared';

// The id is the SHA-256 of the image, so the same file is stored once. Issued invoices point
// to a logo by this id, which is why logos are never changed or deleted.
const logoSchema = new mongoose.Schema(
  {
    _id: { type: String, match: /^[a-f\d]{64}$/ },
    contentType: { type: String, enum: LOGO_TYPES, required: true },
    data: { type: Buffer, required: true },
    width: { type: Number, required: true },
    height: { type: Number, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);

export default mongoose.model('Logo', logoSchema);
