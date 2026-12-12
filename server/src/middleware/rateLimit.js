import { MemoryStore, rateLimit } from 'express-rate-limit';
import { AppError } from './errorHandler.js';

// Exported so tests can reset the counters between cases.
export const loginLimiterStore = new MemoryStore();

export const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  // Only failed attempts count, so the owner is never locked out by logging in normally.
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  store: loginLimiterStore,
  handler: (_req, _res, next) => {
    next(
      new AppError(
        429,
        'RATE_LIMITED',
        'Too many login attempts. Please wait 15 minutes and try again.',
      ),
    );
  },
});
