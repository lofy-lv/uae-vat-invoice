import { Router } from 'express';
import { changePasswordSchema, loginSchema } from '@uae-vat-invoice/shared';
import { changePassword, login, logout, me } from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { loginRateLimit } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.post('/login', loginRateLimit, validate(loginSchema), login);
router.post('/logout', requireAuth, logout);
router.get('/me', requireAuth, me);
router.patch('/password', requireAuth, validate(changePasswordSchema), changePassword);

export default router;
