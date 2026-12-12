import { Customer, Invoice } from '../models/index.js';
import {
  deleteDraft,
  duplicateInvoice,
  findInvoiceOr404,
  getPrintParties,
  issueInvoice,
  saveDraft,
  voidInvoice,
} from '../services/invoiceService.js';
import { createInvoicePdf, pdfFileName } from '../services/pdfService.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const DAY_MS = 24 * 60 * 60 * 1000;

async function buildFilter({ search, status, from, to }) {
  const filter = {};
  if (status) filter.status = status;
  if (from || to) {
    filter.issueDate = {};
    if (from) filter.issueDate.$gte = new Date(from);
    // `to` is inclusive: anything before the start of the next day.
    if (to) filter.issueDate.$lt = new Date(new Date(to).getTime() + DAY_MS);
  }
  if (search) {
    const pattern = { $regex: escapeRegex(search), $options: 'i' };
    // Drafts have no customer snapshot yet, so names are also looked up in the address book.
    const customerIds = await Customer.find({ name: pattern }).distinct('_id');
    filter.$or = [
      { invoiceNumber: pattern },
      { 'customer.name': pattern },
      { customerId: { $in: customerIds } },
    ];
  }
  return filter;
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

export const listInvoices = async (req, res) => {
  const { page, limit, ...query } = req.validatedQuery;
  const filter = await buildFilter(query);

  const [invoices, total] = await Promise.all([
    Invoice.find(filter)
      .sort({ issueDate: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .select('invoiceNumber status issueDate dueDate customerId customer.name totals')
      .populate('customerId', 'name')
      .lean(),
    Invoice.countDocuments(filter),
  ]);

  res.json({ data: { items: invoices.map(toListItem), page, limit, total } });
};

export const createInvoice = async (req, res) => {
  const invoice = await saveDraft(req.body, { userId: req.user._id });
  res.status(201).json({ data: invoice });
};

export const getInvoice = async (req, res) => {
  res.json({ data: await findInvoiceOr404(req.params.id) });
};

export const updateInvoice = async (req, res) => {
  const existing = await findInvoiceOr404(req.params.id);
  res.json({ data: await saveDraft(req.body, { existing, userId: req.user._id }) });
};

export const removeInvoice = async (req, res) => {
  await deleteDraft(await findInvoiceOr404(req.params.id));
  res.status(204).end();
};

export const issue = async (req, res) => {
  res.json({ data: await issueInvoice(req.params.id) });
};

export const voidOne = async (req, res) => {
  res.json({ data: await voidInvoice(req.params.id, req.body.reason) });
};

export const duplicate = async (req, res) => {
  const source = await findInvoiceOr404(req.params.id);
  res.status(201).json({ data: await duplicateInvoice(source, req.user._id) });
};

export const downloadPdf = async (req, res) => {
  const invoice = await findInvoiceOr404(req.params.id);
  const parties = await getPrintParties(invoice);

  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': `attachment; filename="${pdfFileName(invoice)}"`,
    // Invoices hold customer data; do not let browsers or proxies keep a copy.
    'Cache-Control': 'no-store',
  });
  createInvoicePdf(invoice, parties).pipe(res);
};
