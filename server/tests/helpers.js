import bcrypt from 'bcryptjs';
import request from 'supertest';
import app from '../src/app.js';
import { User } from '../src/models/index.js';
import { BCRYPT_ROUNDS } from '../src/services/authService.js';

export const ADMIN = { email: 'owner@example.ae', password: 'correct-horse-battery' };

// Hashing at 12 rounds is slow on purpose, so each test file hashes once and reuses it.
let hashPromise;

/** Creates the admin and returns a Supertest agent that carries its session cookie. */
export async function loginAgent() {
  hashPromise ??= bcrypt.hash(ADMIN.password, BCRYPT_ROUNDS);
  await User.create({ email: ADMIN.email, passwordHash: await hashPromise, name: 'Owner' });

  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').send(ADMIN);
  if (res.status !== 200) throw new Error(`Login failed in test setup: ${res.status}`);
  return agent;
}
