import { archiveCustomerSchema, customerListQuerySchema, customerSchema } from './customer.js';

const errorsByField = (result) =>
  Object.fromEntries(result.error.issues.map((i) => [i.path.join('.'), i.message]));

const base = { name: 'Client FZ LLC', address: { line1: 'Unit 4, Block B', city: 'Sharjah' } };

describe('customerSchema', () => {
  it('accepts a minimal customer and fills defaults', () => {
    expect(customerSchema.parse(base)).toEqual({
      ...base,
      address: { ...base.address, country: 'AE' },
      isVatRegistered: false,
    });
  });

  it('requires name (2-200 characters), address line 1 and city', () => {
    const result = customerSchema.safeParse({ name: 'A', address: { line1: ' ', city: '' } });
    expect(Object.keys(errorsByField(result)).sort()).toEqual([
      'address.city',
      'address.line1',
      'name',
    ]);
    expect(customerSchema.safeParse({ ...base, name: 'x'.repeat(201) }).success).toBe(false);
    expect(customerSchema.safeParse({ name: 'Client' }).success).toBe(false);
  });

  it('requires a TRN when the customer is VAT registered', () => {
    const result = customerSchema.safeParse({ ...base, isVatRegistered: true });
    expect(errorsByField(result)).toEqual({
      trn: 'TRN is required for a VAT-registered customer',
    });

    expect(customerSchema.safeParse({ ...base, isVatRegistered: true, trn: '' }).success).toBe(
      false,
    );
    expect(customerSchema.safeParse({ ...base, isVatRegistered: true, trn: '1234' }).success).toBe(
      false,
    );
    expect(
      customerSchema.parse({ ...base, isVatRegistered: true, trn: '100 0000 0000 0004' }).trn,
    ).toBe('100000000000004');
  });

  it('allows no TRN when not VAT registered, but checks one if given', () => {
    expect(customerSchema.parse({ ...base, trn: '' })).not.toHaveProperty('trn');
    expect(customerSchema.safeParse({ ...base, trn: '12' }).success).toBe(false);
  });

  it('checks optional email, phone and emirate', () => {
    const result = customerSchema.safeParse({
      ...base,
      email: 'nope',
      phone: '12345',
      address: { ...base.address, emirate: 'Doha' },
    });
    expect(Object.keys(errorsByField(result)).sort()).toEqual([
      'address.emirate',
      'email',
      'phone',
    ]);
  });

  it('rejects unknown keys, including isArchived (set by its own endpoint)', () => {
    expect(customerSchema.safeParse({ ...base, isArchived: true }).success).toBe(false);
    expect(customerSchema.safeParse({ ...base, _id: 'abc' }).success).toBe(false);
  });

  it('rejects MongoDB operators', () => {
    const result = customerSchema.safeParse({ ...base, name: { $gt: '' }, trn: { $ne: null } });
    expect(Object.keys(errorsByField(result)).sort()).toEqual(['name', 'trn']);
  });
});

describe('customerListQuerySchema', () => {
  it('fills defaults: active customers, page 1, 20 per page', () => {
    expect(customerListQuerySchema.parse({})).toEqual({ archived: false, page: 1, limit: 20 });
  });

  it('parses query-string values', () => {
    expect(
      customerListQuerySchema.parse({ search: ' acme ', archived: 'true', page: '3', limit: '50' }),
    ).toEqual({ search: 'acme', archived: true, page: 3, limit: 50 });
    expect(customerListQuerySchema.parse({ search: '' })).not.toHaveProperty('search');
  });

  it.each([
    [{ page: '0' }],
    [{ page: '1.5' }],
    [{ page: 'abc' }],
    [{ limit: '101' }],
    [{ archived: 'yes' }],
    [{ search: { $gt: '' } }],
    [{ sort: 'name' }],
  ])('rejects %j', (query) => {
    expect(customerListQuerySchema.safeParse(query).success).toBe(false);
  });
});

describe('archiveCustomerSchema', () => {
  it('accepts only a boolean isArchived', () => {
    expect(archiveCustomerSchema.parse({ isArchived: true })).toEqual({ isArchived: true });
    expect(archiveCustomerSchema.safeParse({ isArchived: 'true' }).success).toBe(false);
    expect(archiveCustomerSchema.safeParse({}).success).toBe(false);
    expect(archiveCustomerSchema.safeParse({ isArchived: false, name: 'x' }).success).toBe(false);
  });
});
