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
  // The status is checked again in the delete itself, in case the draft was issued meanwhile.
  const { deletedCount } = await Invoice.deleteOne({ _id: invoice._id, status: 'draft' });
  if (deletedCount === 0) throw invalidState('This invoice is no longer a draft. Reload it.');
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
  logoId: profile.logoId,
  logoSize: profile.logoSize,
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

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Issued -> void. The number stays with the invoice and is never reused. The status check is
 * part of the update itself, so two voids (or a void and a re-issue) cannot both succeed.
 */
export async function voidInvoice(id, reason) {
  const invoice = await findInvoiceOr404(id);
  const voided = await Invoice.findOneAndUpdate(
    { _id: invoice._id, status: 'issued' },
    { $set: { status: 'void', voidReason: reason, voidedAt: new Date() } },
    { returnDocument: 'after' },
  );
  if (!voided) {
    throw invalidState(`Only issued invoices can be voided. This invoice is ${invoice.status}.`);
  }
  return voided;
}

/**
 * Copies any invoice into a new draft for the same customer with the same lines, dated today.
 * A due date keeps the same number of days after the issue date as the original.
 */
export async function duplicateInvoice(invoice, userId) {
  const today = todayInUae();
  let dueDate;
  if (invoice.dueDate) {
    const days = Math.round((invoice.dueDate - invoice.issueDate) / DAY_MS);
    dueDate = toDateString(new Date(Date.parse(today) + days * DAY_MS));
  }

  return Invoice.create({
    status: 'draft',
    customerId: invoice.customerId,
    issueDate: today,
    supplyDate: today,
    dueDate,
    reverseCharge: invoice.reverseCharge,
    notes: invoice.notes,
    createdBy: userId,
    ...calculateForStorage(invoice),
  });
}

/**
 * The supplier and customer to print. Issued and void invoices use their frozen snapshots;
 * a draft has none yet, so it shows the current profile and customer record.
 */
export async function getPrintParties(invoice) {
  if (invoice.status !== 'draft') {
    return { supplier: invoice.supplier, customer: invoice.customer };
  }
  const [profile, customer] = await Promise.all([
    BusinessProfile.findOne({ singleton: SINGLETON_KEY }),
    Customer.findById(invoice.customerId),
  ]);
  return {
    supplier: profile ? supplierSnapshot(profile) : {},
    customer: customer ? customerSnapshot(customer) : {},
  };
}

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

const toListItem = (invoice) => ({
  _id: invoice._id,
  invoiceNumber: invoice.invoiceNumber ?? null,
  status: invoice.status,
  issueDate: invoice.issueDate,
  dueDate: invoice.dueDate,
  customerId: invoice.customerId?._id ?? invoice.customerId,
  // Issued and void invoices show the name as printed; drafts show the current record's name.
  customerName: invoice.customer?.name ?? invoice.customerId?.name ?? null,
  grandTotalFils: invoice.totals.grandTotalFils,
  vatFils: invoice.totals.vatFils,
});

/** One page of invoices as list rows, newest issue date first. */
export async function findListItems(filter, { skip = 0, limit }) {
  const invoices = await Invoice.find(filter)
    .sort({ issueDate: -1, _id: -1 })
    .skip(skip)
    .limit(limit)
    .select('invoiceNumber status issueDate dueDate customerId customer.name totals')
    .populate('customerId', 'name')
    .lean();
  return invoices.map(toListItem);
}
