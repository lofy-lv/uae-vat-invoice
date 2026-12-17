import { Router } from 'express';
import { statsSummaryQuerySchema } from '@uae-vat-invoice/shared';
import { getSummary } from '../controllers/statsController.js';
import { validateQuery } from '../middleware/validate.js';

const router = Router();

router.get('/summary', validateQuery(statsSummaryQuerySchema), getSummary);

export default router;
