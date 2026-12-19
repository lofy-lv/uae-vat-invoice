import express, { Router } from 'express';
import { businessProfileSchema, LOGO_MAX_BYTES, LOGO_TYPES } from '@uae-vat-invoice/shared';
import {
  getBusiness,
  getLogo,
  removeLogo,
  updateBusiness,
  uploadLogo,
} from '../controllers/businessController.js';
import { AppError } from '../middleware/errorHandler.js';
import { validate } from '../middleware/validate.js';

const router = Router();

const rawImage = express.raw({ type: LOGO_TYPES, limit: LOGO_MAX_BYTES });

// The upload is the image itself, not JSON, so it has its own body parser and size limit.
const readImageBody = (req, res, next) =>
  rawImage(req, res, (err) => {
    if (err?.type === 'entity.too.large') {
      return next(new AppError(413, 'PAYLOAD_TOO_LARGE', 'The image must be 300 KB or smaller'));
    }
    next(err);
  });

router.get('/', getBusiness);
router.put('/', validate(businessProfileSchema), updateBusiness);
router.put('/logo', readImageBody, uploadLogo);
router.delete('/logo', removeLogo);
router.get('/logos/:id', getLogo);

export default router;
