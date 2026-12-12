import { Router } from 'express';
import {
  invoiceDraftSchema,
  invoiceListQuerySchema,
  voidInvoiceSchema,
} from '@uae-vat-invoice/shared';
import {
  createInvoice,
  downloadPdf,
  duplicate,
  getInvoice,
  issue,
  listInvoices,
  removeInvoice,
  updateInvoice,
  voidOne,
} from '../controllers/invoiceController.js';
import { validate, validateQuery } from '../middleware/validate.js';

const router = Router();

router.get('/', validateQuery(invoiceListQuerySchema), listInvoices);
router.post('/', validate(invoiceDraftSchema), createInvoice);
router.get('/:id', getInvoice);
router.put('/:id', validate(invoiceDraftSchema), updateInvoice);
router.delete('/:id', removeInvoice);
router.post('/:id/issue', issue);
router.post('/:id/void', validate(voidInvoiceSchema), voidOne);
router.post('/:id/duplicate', duplicate);
router.get('/:id/pdf', downloadPdf);

export default router;
