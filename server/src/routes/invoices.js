import { Router } from 'express';
import { invoiceDraftSchema, invoiceListQuerySchema } from '@uae-vat-invoice/shared';
import {
  createInvoice,
  getInvoice,
  issue,
  listInvoices,
  removeInvoice,
  updateInvoice,
} from '../controllers/invoiceController.js';
import { validate, validateQuery } from '../middleware/validate.js';

const router = Router();

router.get('/', validateQuery(invoiceListQuerySchema), listInvoices);
router.post('/', validate(invoiceDraftSchema), createInvoice);
router.get('/:id', getInvoice);
router.put('/:id', validate(invoiceDraftSchema), updateInvoice);
router.delete('/:id', removeInvoice);
router.post('/:id/issue', issue);

export default router;
