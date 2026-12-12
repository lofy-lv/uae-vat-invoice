import mongoose from 'mongoose';
import {
  calculateInvoice,
  getMissingProfileFields,
  OBJECT_ID_REGEX,
  todayInUae,
  TRN_REGEX,
} from '@uae-vat-invoice/shared';
import { BusinessProfile, Customer, Invoice } from '../models/index.js';
import { SINGLETON_KEY } from '../models/BusinessProfile.js';
import { AppError } from '../middleware/errorHandler.js';
import { nextInvoiceNumber } from './numberingService.js';

const invalidState = (message, details = null) =>
  new AppError(409, 'INVALID_STATE', message, details);

const fieldError = (field, message) =>
  new AppError(400, 'VALIDATION_ERROR', message, [{ field, message }]);

export async function findInvoiceOr404(id, session = null) {
  const invoice = OBJECT_ID_REGEX.test(id) ? await Invoice.findById(id).session(session) : null;
  if (!invoice) throw new AppError(404, 'NOT_FOUND', 'Invoice not found');
  return invoice;
}

const assertDraft = (invoice, action) => {
  if (invoice.status !== 'draft') {
    throw invalidState(`Only draft invoices can be ${action}. This invoice is ${invoice.status}.`);
  }
};

/**
 * Line items and totals exactly as the shared engine calculates them. Only the inputs
 * (quantity, price, discount, rate) are read; any totals passed in are ignored.
 */
export function calculateForStorage({ lineItems, reverseCharge }) {
  const result = calculateInvoice({
    reverseCharge,
    lineItems: lineItems.map(
      ({ description, quantity, unitPriceFils, discountFils, vatRateCode }) => ({
        description,
        quantity,
        unitPriceFils,
        discountFils,
        vatRateCode,
      }),
    ),
  });

  return {
    lineItems: result.lineItems.map((line) => ({
      description: line.description,
      quantity: line.quantity,
      unitPriceFils: line.unitPriceFils,
      discountFils: line.discountFils,
      vatRateCode: line.vatRateCode,
      vatRatePercent: line.vatRatePercent,
      netFils: line.netFils,
      vatFils: line.vatFils,
      totalFils: line.totalFils,
    })),
    totals: result.totals,
    vatBreakdown: result.vatBreakdown,
  };
}

async function assertUsableCustomer(customerId, currentCustomerId) {
  const customer = await Customer.findById(customerId);
  if (!customer) throw fieldError('customerId', 'Customer not found');
  // An archived customer can stay on a draft that already uses it, but cannot be newly chosen.
  if (customer.isArchived && String(customerId) !== String(currentCustomerId)) {
    throw fieldError('customerId', 'This customer is archived. Restore it to use it again.');
  }
}

/**
 * Creates a draft, or updates `existing` (which must be a draft), from a body already parsed by
 * invoiceDraftSchema. Totals are always recalculated here.
 */
export async function saveDraft(input, { existing = null, userId } = {}) {
  if (existing) assertDraft(existing, 'edited');
  await assertUsableCustomer(input.customerId, existing?.customerId);

  const fields = {
    customerId: input.customerId,
    issueDate: input.issueDate,
    supplyDate: input.supplyDate,
    dueDate: input.dueDate,
    reverseCharge: input.reverseCharge ?? false,
    notes: input.notes,
    ...calculateForStorage(input),
  };

  if (!existing) return Invoice.create({ ...fields, status: 'draft', createdBy: userId });

  existing.set(fields);
  await existing.save();
  return existing;
}

export async function deleteDraft(invoice) {
  assertDraft(invoice, 'deleted');
  await invoice.deleteOne();
}

const supplierSnapshot = (profile) => ({
  legalName: profile.legalName,
  tradeName: profile.tradeName,
  address: profile.address,
  trn: profile.trn,
  email: profile.email,
  phone: profile.phone,
  bankName: profile.bankName,
  iban: profile.iban,
});

const customerSnapshot = (customer) => ({
  name: customer.name,
  address: customer.address,
  isVatRegistered: customer.isVatRegistered,
  trn: customer.trn,
  email: customer.email,
  phone: customer.phone,
});

const toDateString = (date) => date.toISOString().slice(0, 10);

/**
 * Turns a draft into an issued tax invoice in one transaction: checks, recalculates, takes the
 * next number and copies the supplier and customer as they are right now. If any step fails,
 * nothing is saved and the number is not used.
 */
export async function issueInvoice(id) {
  const session = await mongoose.startSession();
  try {
    let issued;
    // withTransaction retries on transient errors (e.g. two issues racing for the counter),
    // so everything is re-read inside the callback.
    await session.withTransaction(async () => {
      const invoice = await findInvoiceOr404(id, session);
      assertDraft(invoice, 'issued');

      const profile = await BusinessProfile.findOne({ singleton: SINGLETON_KEY }).session(session);
      const missingFields = getMissingProfileFields(profile?.toObject());
      if (missingFields.length > 0) {
        throw invalidState(
          'Complete your business profile in Settings before issuing invoices.',
          missingFields.map((field) => ({ field, message: 'Required to issue an invoice' })),
        );
      }

      const customer = await Customer.findById(invoice.customerId).session(session);
      if (!customer) throw invalidState('The customer on this invoice no longer exists.');
      if (customer.isVatRegistered && !TRN_REGEX.test(customer.trn ?? '')) {
        throw invalidState('The customer is VAT registered but has no valid TRN.');
      }

      if (toDateString(invoice.issueDate) > todayInUae()) {
        throw invalidState('The issue date is in the future. Change it before issuing.');
      }

      invoice.set({
        ...calculateForStorage(invoice),
        supplier: supplierSnapshot(profile),
        customer: customerSnapshot(customer),
        invoiceNumber: await nextInvoiceNumber(session, { prefix: profile.invoicePrefix }),
        status: 'issued',
        issuedAt: new Date(),
      });
      issued = await invoice.save({ session });
    });
    return issued;
  } finally {
    await session.endSession();
  }
}
