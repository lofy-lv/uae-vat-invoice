import { OBJECT_ID_REGEX } from '@uae-vat-invoice/shared';
import { User } from '../models/index.js';
import {
  SESSION_COOKIE,
  sessionTokenSubject,
  verifySessionToken,
} from '../services/authService.js';
import { AppError } from './errorHandler.js';

const unauthenticated = () => new AppError(401, 'UNAUTHENTICATED', 'Please log in to continue');

// The user is loaded on every request so a deleted account loses access immediately, and
// because the token's signing key depends on the user's current password hash.
export const requireAuth = async (req, _res, next) => {
  const token = req.cookies?.[SESSION_COOKIE];
  const userId = token ? sessionTokenSubject(token) : null;
  if (!userId || !OBJECT_ID_REGEX.test(userId)) return next(unauthenticated());

  const user = await User.findById(userId).select('+passwordHash');
  if (!user || !verifySessionToken(token, user)) return next(unauthenticated());

  req.user = user;
  next();
};
