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

// The key includes the user's password hash, so changing the password invalidates every
// token signed before it without storing a session list or a token version.
const signingKey = (user) => `${requireSecret()}.${user.passwordHash}`;

export const signSessionToken = (user) =>
  jwt.sign({ sub: String(user._id) }, signingKey(user), {
    algorithm: JWT_ALGORITHM,
    expiresIn: `${SESSION_DAYS}d`,
  });

/** The user id a token claims, before its signature is checked. */
export const sessionTokenSubject = (token) => {
  const sub = jwt.decode(token)?.sub;
  return typeof sub === 'string' ? sub : null;
};

/** `user` must be loaded with its passwordHash. */
export const verifySessionToken = (token, user) => {
  try {
    return jwt.verify(token, signingKey(user), { algorithms: [JWT_ALGORITHM] });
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

export const setSessionCookie = (res, user) => {
  res.cookie(SESSION_COOKIE, signSessionToken(user), {
    ...baseCookieOptions(),
    maxAge: SESSION_MS,
  });
};

export const clearSessionCookie = (res) => {
  res.clearCookie(SESSION_COOKIE, baseCookieOptions());
};
