import mongoose from 'mongoose';
import { email, trimmedString } from './fields.js';

const userSchema = new mongoose.Schema(
  {
    email: email({ required: true, unique: true }),
    passwordHash: { type: String, required: true, select: false },
    name: trimmedString({ required: true }),
    role: { type: String, enum: ['admin'], default: 'admin' },
    lastLoginAt: Date,
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (_doc, ret) => {
        delete ret.passwordHash;
        return ret;
      },
    },
  },
);

export default mongoose.model('User', userSchema);
