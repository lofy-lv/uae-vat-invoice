import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import healthRouter from './health.js';
import authRouter from './auth.js';
import businessRouter from './business.js';
import customersRouter from './customers.js';
import invoicesRouter from './invoices.js';
import statsRouter from './stats.js';

const router = Router();

router.use('/health', healthRouter);
router.use('/auth', authRouter);
router.use('/business', requireAuth, businessRouter);
router.use('/customers', requireAuth, customersRouter);
router.use('/invoices', requireAuth, invoicesRouter);
router.use('/stats', requireAuth, statsRouter);

export default router;
