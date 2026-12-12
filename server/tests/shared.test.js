import {
  calculateInvoice,
  customerSchema,
  invoiceDraftSchema,
  isProfileComplete,
} from '@uae-vat-invoice/shared';
import { Customer, Invoice } from '../src/models/index.js';
import mongoose from 'mongoose';

// The server must accept exactly what the shared engine and schemas produce.
describe('shared package on the server', () => {
  it('produces a calculated invoice the Invoice model accepts', async () => {
    const draft = invoiceDraftSchema.parse({
      customerId: '675a1c2e9f1b2a0012ab34cd',
      issueDate: '2026-12-10',
      supplyDate: '2026-12-09',
      lineItems: [
        { description: 'Web design hours', quantity: 3, unitPrice: '120.00', discount: '10.00' },
        { description: 'Hosting setup', quantity: '1.5', unitPrice: '99.99' },
        { description: 'Export service', quantity: 1, unitPrice: '500', vatRateCode: 'ZR' },
      ],
    });
    const { lineItems, totals, vatBreakdown } = calculateInvoice(draft);

    const invoice = new Invoice({
      ...draft,
      lineItems,
      totals,
      vatBreakdown,
      createdBy: new mongoose.Types.ObjectId(),
    });
    await invoice.validate();

    expect(invoice.totals.grandTotalFils).toBe(102499);
    expect(invoice.lineItems[1].quantity).toBe(1.5);
  });

  it('produces a customer the Customer model accepts', async () => {
    const body = customerSchema.parse({
      name: 'Client FZ LLC',
      address: { line1: 'Unit 4', city: 'Sharjah', emirate: 'Sharjah' },
      isVatRegistered: true,
      trn: '100 0000 0000 0004',
      phone: '+971 50 123 4567',
    });
    await expect(new Customer(body).validate()).resolves.toBeUndefined();
  });

  it('exposes isProfileComplete', () => {
    expect(isProfileComplete({})).toBe(false);
  });
});
