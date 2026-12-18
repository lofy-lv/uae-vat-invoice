import { User } from '../models/index.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  clearSessionCookie,
  hashPassword,
  setSessionCookie,
  verifyPassword,
} from '../services/authService.js';

export const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordOk = await verifyPassword(password, user?.passwordHash);

  if (!user || !passwordOk) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Email or password is incorrect');
  }

  user.lastLoginAt = new Date();
  await user.save();

  setSessionCookie(res, user);
  res.json({ data: user });
};

export const logout = (_req, res) => {
  clearSessionCookie(res);
  res.status(204).end();
};

export const me = (req, res) => {
  res.json({ data: req.user });
};

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+passwordHash');

  // 400, not 401: a 401 would make the client treat this as an expired session and log out.
  if (!(await verifyPassword(currentPassword, user.passwordHash))) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Current password is incorrect', [
      { field: 'currentPassword', message: 'Current password is incorrect' },
    ]);
  }

  user.passwordHash = await hashPassword(newPassword);
  await user.save();
  // Every older session is now invalid (see signingKey), so this one gets a fresh cookie.
  setSessionCookie(res, user);
  res.status(204).end();
};
