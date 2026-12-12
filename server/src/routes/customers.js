import { Router } from 'express';
import {
  archiveCustomerSchema,
  customerListQuerySchema,
  customerSchema,
} from '@uae-vat-invoice/shared';
import {
  createCustomer,
  getCustomer,
  listCustomers,
  setCustomerArchived,
  updateCustomer,
} from '../controllers/customerController.js';
import { validate, validateQuery } from '../middleware/validate.js';

const router = Router();

router.get('/', validateQuery(customerListQuerySchema), listCustomers);
router.post('/', validate(customerSchema), createCustomer);
router.get('/:id', getCustomer);
router.put('/:id', validate(customerSchema), updateCustomer);
router.patch('/:id/archive', validate(archiveCustomerSchema), setCustomerArchived);

export default router;
