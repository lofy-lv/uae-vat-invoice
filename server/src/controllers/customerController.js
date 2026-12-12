import { OBJECT_ID_REGEX, TRN_REGEX } from '@uae-vat-invoice/shared';
import { Customer, Invoice } from '../models/index.js';
import { AppError } from '../middleware/errorHandler.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const findCustomerOr404 = async (id) => {
  const customer = OBJECT_ID_REGEX.test(id) ? await Customer.findById(id) : null;
  if (!customer) throw new AppError(404, 'NOT_FOUND', 'Customer not found');
  return customer;
};

const buildFilter = ({ search, archived }) => {
  const filter = archived ? {} : { isArchived: false };
  if (search) {
    const digits = search.replace(/[\s-]/g, '');
    // A full TRN is matched exactly; anything else searches the name. The text is escaped so
    // characters like "(" or ".*" are matched literally and cannot build a slow regex.
    if (TRN_REGEX.test(digits)) filter.trn = digits;
    else filter.name = { $regex: escapeRegex(search), $options: 'i' };
  }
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
