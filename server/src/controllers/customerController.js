import { OBJECT_ID_REGEX } from '@uae-vat-invoice/shared';
import { Customer, Invoice } from '../models/index.js';
import { AppError } from '../middleware/errorHandler.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const findCustomerOr404 = async (id) => {
  const customer = OBJECT_ID_REGEX.test(id) ? await Customer.findById(id) : null;
  if (!customer) throw new AppError(404, 'NOT_FOUND', 'Customer not found');
  return customer;
};

const NUMBER_LIKE = /^[\d\s()+-]+$/;
const MIN_DIGITS = 3;

const buildFilter = ({ search, archived }) => {
  const filter = archived ? {} : { isArchived: false };
  if (!search) return filter;

  // The text is escaped so characters like "(" or ".*" match literally and cannot build a slow
  // regex. Emails are stored in lower case, but "i" also covers names.
  const text = { $regex: escapeRegex(search), $options: 'i' };
  const or = [{ name: text }, { email: text }];

  // TRNs and phones are stored as bare digits ("+971…" for phones), so a number typed with
  // spaces or dashes is reduced to its digits. Dropping leading zeros lets a local "050…" or
  // an international "00971…" find "+97150…".
  if (NUMBER_LIKE.test(search)) {
    const digits = search.replace(/\D/g, '');
    const national = digits.replace(/^0+/, '');
    if (digits.length >= MIN_DIGITS) or.push({ trn: { $regex: digits } });
    if (national.length >= MIN_DIGITS) or.push({ phone: { $regex: national } });
  }
  filter.$or = or;
  return filter;
};

const countInvoices = async (customerIds) => {
  const rows = await Invoice.aggregate([
    { $match: { customerId: { $in: customerIds } } },
    { $group: { _id: '$customerId', count: { $sum: 1 } } },
  ]);
  return new Map(rows.map((row) => [String(row._id), row.count]));
};

export const listCustomers = async (req, res) => {
  const { page, limit, ...query } = req.validatedQuery;
  const filter = buildFilter(query);

  const [customers, total] = await Promise.all([
    Customer.find(filter)
      .collation({ locale: 'en', strength: 2 })
      .sort({ name: 1, _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Customer.countDocuments(filter),
  ]);
  const counts = await countInvoices(customers.map((c) => c._id));

  const items = customers.map((customer) => ({
    ...customer.toJSON(),
    invoiceCount: counts.get(String(customer._id)) ?? 0,
  }));
  res.json({ data: { items, page, limit, total } });
};

export const createCustomer = async (req, res) => {
  const customer = await Customer.create(req.body);
  res.status(201).json({ data: customer });
};

export const getCustomer = async (req, res) => {
  res.json({ data: await findCustomerOr404(req.params.id) });
};

// PUT replaces the editable fields; archiving has its own endpoint, so it is kept as it was.
export const updateCustomer = async (req, res) => {
  const customer = await findCustomerOr404(req.params.id);
  customer.overwrite({ ...req.body, isArchived: customer.isArchived });
  await customer.save();
  res.json({ data: customer });
};

export const setCustomerArchived = async (req, res) => {
  const customer = await findCustomerOr404(req.params.id);
  customer.isArchived = req.body.isArchived;
  await customer.save();
  res.json({ data: customer });
};
