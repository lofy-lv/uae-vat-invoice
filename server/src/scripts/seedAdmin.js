import mongoose from 'mongoose';
import { emailSchema, passwordSchema } from '@uae-vat-invoice/shared';
import { User } from '../models/index.js';
import { hashPassword } from '../services/authService.js';

export class SeedError extends Error {}

const parseOrThrow = (schema, value, name) => {
  const result = schema.safeParse(value);
  if (!result.success) {
    throw new SeedError(`${name} is invalid: ${result.error.issues[0].message}.`);
  }
  return result.data;
};

/**
 * Creates the single admin account. Safe to run any number of times: an existing admin with
 * the same email is left untouched (its password is not reset), and a second admin with a
 * different email is refused because the app has exactly one user.
 */
export async function seedAdmin({ email, password, name = 'Admin' }) {
  if (!email || !password) {
    throw new SeedError('ADMIN_EMAIL and ADMIN_PASSWORD must both be set in .env.');
  }
  const cleanEmail = parseOrThrow(emailSchema, email, 'ADMIN_EMAIL');
  const cleanPassword = parseOrThrow(passwordSchema, password, 'ADMIN_PASSWORD');

  const existing = await User.findOne({ email: cleanEmail });
  if (existing) return { created: false, user: existing };

  if (await User.exists({})) {
    throw new SeedError(
      'An admin with a different email already exists. This app has a single admin account.',
    );
  }

  const user = await User.create({
    email: cleanEmail,
    passwordHash: await hashPassword(cleanPassword),
    name,
    role: 'admin',
  });
  return { created: true, user };
}

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new SeedError('MONGODB_URI is not set. Add it to .env (see .env.example).');

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    const { created, user } = await seedAdmin({
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });
    console.log(
      created
        ? `Admin created: ${user.email}`
        : `Admin ${user.email} already exists. Nothing changed.`,
    );
  } finally {
    await mongoose.disconnect();
  }
}

if (import.meta.main) {
  main().catch((err) => {
    console.error(err instanceof SeedError ? err.message : err);
    process.exitCode = 1;
  });
}
