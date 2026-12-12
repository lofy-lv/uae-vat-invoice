import { User } from '../models/index.js';
import { SESSION_COOKIE, verifySessionToken } from '../services/authService.js';
import { AppError } from './errorHandler.js';

const unauthenticated = () => new AppError(401, 'UNAUTHENTICATED', 'Please log in to continue');

// The user is loaded on every request so a deleted account loses access immediately,
// even while its token has not expired yet.
export const requireAuth = async (req, _res, next) => {
  const token = req.cookies?.[SESSION_COOKIE];
  const payload = token ? verifySessionToken(token) : null;
  if (!payload?.sub) return next(unauthenticated());

  const user = await User.findById(payload.sub).catch(() => null);
  if (!user) return next(unauthenticated());

  req.user = user;
  next();
};
