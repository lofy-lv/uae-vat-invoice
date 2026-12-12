import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const BCRYPT_ROUNDS = 12;
export const SESSION_COOKIE = 'session';
const SESSION_DAYS = 7;
const SESSION_MS = SESSION_DAYS * 24 * 60 * 60 * 1000;
const JWT_ALGORITHM = 'HS256';

// Compared against when the email is unknown, so a wrong email takes as long as a wrong
// password and response timing does not reveal which accounts exist.
const DUMMY_HASH = bcrypt.hashSync('timing-equaliser', BCRYPT_ROUNDS);

export const hashPassword = (password) => bcrypt.hash(password, BCRYPT_ROUNDS);

export const verifyPassword = (password, hash) => bcrypt.compare(password, hash ?? DUMMY_HASH);

const requireSecret = () => {
  if (!env.jwtSecret) throw new Error('JWT_SECRET is not set. Add it to .env (see .env.example).');
  return env.jwtSecret;
};

export const signSessionToken = (userId) =>
  jwt.sign({ sub: String(userId) }, requireSecret(), {
    algorithm: JWT_ALGORITHM,
    expiresIn: `${SESSION_DAYS}d`,
  });

export const verifySessionToken = (token) => {
  try {
    return jwt.verify(token, requireSecret(), { algorithms: [JWT_ALGORITHM] });
  } catch {
    return null;
  }
};

const baseCookieOptions = () => ({
  httpOnly: true,
  sameSite: 'strict',
  secure: env.isProduction,
  path: '/',
});

export const setSessionCookie = (res, userId) => {
  res.cookie(SESSION_COOKIE, signSessionToken(userId), {
    ...baseCookieOptions(),
    maxAge: SESSION_MS,
  });
};

export const clearSessionCookie = (res) => {
  res.clearCookie(SESSION_COOKIE, baseCookieOptions());
};
