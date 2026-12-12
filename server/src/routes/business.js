import { Router } from 'express';
import { businessProfileSchema } from '@uae-vat-invoice/shared';
import { getBusiness, updateBusiness } from '../controllers/businessController.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.get('/', getBusiness);
router.put('/', validate(businessProfileSchema), updateBusiness);

export default router;
