import mongoose from 'mongoose';
import { BusinessProfile, Customer, Invoice, User } from '../src/models/index.js';

const errorsOf = async (doc) => {
  const err = await doc.validate().catch((e) => e);
  return err?.errors ?? {};
};

const userId = new mongoose.Types.ObjectId();
const customerId = new mongoose.Types.ObjectId();

const line = (overrides = {}) => ({
  description: 'Web design hours',
  quantity: 3,
  unitPriceFils: 12000,
  discountFils: 1000,
  vatRateCode: 'SR',
  vatRatePercent: 5,
  netFils: 35000,
  vatFils: 1750,
  totalFils: 36750,
  ...overrides,
});

const draft = (overrides = {}) => ({
  issueDate: new Date('2026-12-16'),
  supplyDate: new Date('2026-12-15'),
  customerId,
  createdBy: userId,
  lineItems: [line()],
  ...overrides,
});

const issuedFields = (number) => ({
  status: 'issued',
  invoiceNumber: number,
  issuedAt: new Date(),
  supplier: { legalName: 'Acme LLC', trn: '100000000000003' },
  customer: { name: 'Client FZ', trn: '100000000000004' },
});

describe('User', () => {
  it('lowercases email, enforces uniqueness and hides passwordHash', async () => {
    await User.create({ email: 'Admin@Example.com', passwordHash: 'hash', name: 'Admin' });

    const found = await User.findOne({ email: 'admin@example.com' });
    expect(found.role).toBe('admin');
    expect(found.passwordHash).toBeUndefined();
    expect(found.createdAt).toBeInstanceOf(Date);

    const withHash = await User.findById(found._id).select('+passwordHash');
    expect(withHash.passwordHash).toBe('hash');
    expect(withHash.toJSON()).not.toHaveProperty('passwordHash');

    await expect(
      User.create({ email: 'admin@example.com', passwordHash: 'x', name: 'Dup' }),
    ).rejects.toMatchObject({ code: 11000 });
  });

  it('rejects roles other than admin', async () => {
    const errors = await errorsOf(
      new User({ email: 'a@b.co', passwordHash: 'h', name: 'A', role: 'staff' }),
    );
    expect(errors.role).toBeDefined();
  });
});

describe('BusinessProfile', () => {
  it('getSingleton creates one profile with defaults and returns the same one after', async () => {
    const first = await BusinessProfile.getSingleton();
    const second = await BusinessProfile.getSingleton();

    expect(first._id.equals(second._id)).toBe(true);
    expect(first.invoicePrefix).toBe('INV');
    expect(first.address.country).toBe('AE');
    expect(await BusinessProfile.countDocuments()).toBe(1);
  });

  it('refuses a second profile document', async () => {
    await BusinessProfile.create({});
    await expect(BusinessProfile.create({})).rejects.toMatchObject({ code: 11000 });
  });

  it('validates TRN, IBAN, phone, emirate and prefix formats', async () => {
    const errors = await errorsOf(
      new BusinessProfile({
        trn: '12345',
        iban: 'GB0012345678901234567890',
        phone: '0501234567',
        email: 'not-an-email',
        invoicePrefix: 'inv1',
        address: { line1: 'Street', city: 'Dubai', emirate: 'Muscat', country: 'OM' },
      }),
    );

    expect(Object.keys(errors).sort()).toEqual(
      [
        'address.country',
        'address.emirate',
        'email',
        'iban',
        'invoicePrefix',
        'phone',
        'trn',
      ].sort(),
    );
  });

  it('accepts a complete, valid profile', async () => {
    const errors = await errorsOf(
      new BusinessProfile({
        legalName: 'Acme Trading LLC',
        trn: '100000000000003',
        iban: 'ae070331234567890123456',
        phone: '+971501234567',
        email: 'Billing@Acme.ae',
        address: { line1: 'Office 1', city: 'Dubai', emirate: 'Dubai' },
      }),
    );
    expect(errors).toEqual({});
  });
});

describe('Customer', () => {
  it('requires name, address line1 and city', async () => {
    const errors = await errorsOf(new Customer({ name: 'A', address: {} }));
    expect(errors.name).toBeDefined();
    expect(errors['address.line1']).toBeDefined();
    expect(errors['address.city']).toBeDefined();
  });

  it('requires a 15-digit TRN only when VAT registered', async () => {
    const base = { name: 'Client FZ', address: { line1: 'Unit 4', city: 'Sharjah' } };

    expect(await errorsOf(new Customer(base))).toEqual({});
    expect((await errorsOf(new Customer({ ...base, isVatRegistered: true }))).trn).toBeDefined();
    expect(
      (await errorsOf(new Customer({ ...base, isVatRegistered: true, trn: '1234' }))).trn,
    ).toBeDefined();
    expect(
      await errorsOf(new Customer({ ...base, isVatRegistered: true, trn: '100000000000004' })),
    ).toEqual({});
  });

  it('has a text index on name and an index on trn', async () => {
    const indexes = await Customer.collection.indexes();
    expect(indexes.some((i) => i.key._fts === 'text' && i.weights?.name)).toBe(true);
    expect(indexes.some((i) => i.key.trn === 1)).toBe(true);
  });
});

describe('Invoice', () => {
  it('saves a draft with defaults and no invoice number', async () => {
    const invoice = await Invoice.create(draft());

    expect(invoice.status).toBe('draft');
    expect(invoice.type).toBe('full');
    expect(invoice.currency).toBe('AED');
    expect(invoice.reverseCharge).toBe(false);
    expect(invoice.invoiceNumber).toBeUndefined();
    expect(invoice.toJSON().invoiceNumber).toBeNull();
  });

  it('allows many drafts but never a duplicate invoice number', async () => {
    await Invoice.create(draft());
    await Invoice.create(draft());
    await Invoice.create(draft(issuedFields('INV-2026-0001')));

    await expect(Invoice.create(draft(issuedFields('INV-2026-0001')))).rejects.toMatchObject({
      code: 11000,
    });
    expect(await Invoice.countDocuments()).toBe(3);
  });

  it('requires number, issuedAt and snapshots once issued', async () => {
    const errors = await errorsOf(new Invoice(draft({ status: 'issued' })));
    expect(Object.keys(errors)).toEqual(
      expect.arrayContaining(['invoiceNumber', 'issuedAt', 'supplier', 'customer']),
    );
  });

  it('requires voidReason and voidedAt when void', async () => {
    const errors = await errorsOf(
      new Invoice(draft({ ...issuedFields('INV-2026-0001'), status: 'void' })),
    );
    expect(errors.voidReason).toBeDefined();
    expect(errors.voidedAt).toBeDefined();
  });

  it('rejects unknown statuses, types and currencies', async () => {
    const errors = await errorsOf(
      new Invoice(draft({ status: 'paid', type: 'proforma', currency: 'USD' })),
    );
    expect(errors.status).toBeDefined();
    expect(errors.type).toBeDefined();
    expect(errors.currency).toBeDefined();
  });

  it('needs 1 to 50 line items', async () => {
    expect((await errorsOf(new Invoice(draft({ lineItems: [] })))).lineItems).toBeDefined();
    expect(
      (await errorsOf(new Invoice(draft({ lineItems: Array.from({ length: 51 }, () => line()) }))))
        .lineItems,
    ).toBeDefined();
    expect(
      await errorsOf(new Invoice(draft({ lineItems: Array.from({ length: 50 }, () => line()) }))),
    ).toEqual({});
  });

  it('keeps money as whole fils and checks line rules', async () => {
    const errors = await errorsOf(
      new Invoice(
        draft({
          lineItems: [
            line({ unitPriceFils: 120.5, quantity: 1.2345 }),
            line({ quantity: 0, vatRateCode: 'ZR', vatRatePercent: 5, description: '' }),
            line({ netFils: -1 }),
          ],
        }),
      ),
    );

    expect(Object.keys(errors).sort()).toEqual(
      [
        'lineItems.0.unitPriceFils',
        'lineItems.0.quantity',
        'lineItems.1.quantity',
        'lineItems.1.vatRatePercent',
        'lineItems.1.description',
        'lineItems.2.netFils',
      ].sort(),
    );
  });

  it('accepts quantities with up to 3 decimals', async () => {
    expect(await errorsOf(new Invoice(draft({ lineItems: [line({ quantity: 1.5 })] })))).toEqual(
      {},
    );
    expect(await errorsOf(new Invoice(draft({ lineItems: [line({ quantity: 0.125 })] })))).toEqual(
      {},
    );
  });

  it('caps notes at 1000 characters', async () => {
    const errors = await errorsOf(new Invoice(draft({ notes: 'x'.repeat(1001) })));
    expect(errors.notes).toBeDefined();
  });

  it('has the status + issueDate, customerId and unique invoiceNumber indexes', async () => {
    const indexes = await Invoice.collection.indexes();
    const byKey = (key) => indexes.find((i) => JSON.stringify(i.key) === JSON.stringify(key));

    expect(byKey({ status: 1, issueDate: -1 })).toBeDefined();
    expect(byKey({ customerId: 1 })).toBeDefined();
    expect(byKey({ invoiceNumber: 1 })).toMatchObject({ unique: true });
  });
});
