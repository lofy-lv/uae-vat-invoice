import {
  invoiceDraftSchema,
  invoiceListQuerySchema,
  isLateIssue,
  statsSummaryQuerySchema,
  todayInUae,
  voidInvoiceSchema,
} from './invoice.js';

const errorsByField = (result) =>
  Object.fromEntries(result.error.issues.map((i) => [i.path.join('.'), i.message]));

const line = (overrides = {}) => ({
  description: 'Web design hours',
  quantity: 3,
  unitPrice: '120.00',
  discount: '10.00',
  vatRateCode: 'SR',
  ...overrides,
});

// The request body from the spec's "create draft" example.
const body = (overrides = {}) => ({
  customerId: '675a1c2e9f1b2a0012ab34cd',
  issueDate: '2026-12-16',
  supplyDate: '2026-12-15',
  lineItems: [line()],
  reverseCharge: false,
  notes: 'Payment within 30 days',
  ...overrides,
});

beforeEach(() => {
  vi.useFakeTimers();
  // 2 pm in Dubai on 16 Dec 2026.
  vi.setSystemTime(new Date('2026-12-16T10:00:00Z'));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('invoiceDraftSchema', () => {
  it('parses the spec example and converts money to fils', () => {
    expect(invoiceDraftSchema.parse(body())).toEqual({
      customerId: '675a1c2e9f1b2a0012ab34cd',
      issueDate: '2026-12-16',
      supplyDate: '2026-12-15',
      lineItems: [
        {
          description: 'Web design hours',
          quantity: 3,
          unitPriceFils: 12000,
          discountFils: 1000,
          vatRateCode: 'SR',
        },
      ],
      reverseCharge: false,
      notes: 'Payment within 30 days',
    });
  });

  it('accepts form-style strings and fills defaults', () => {
    const parsed = invoiceDraftSchema.parse(
      body({
        dueDate: '',
        notes: '',
        reverseCharge: undefined,
        lineItems: [
          {
            description: '  Hosting setup ',
            quantity: '1.5',
            unitPrice: '1,250.5',
            discount: '',
          },
        ],
      }),
    );

    expect(parsed.lineItems[0]).toEqual({
      description: 'Hosting setup',
      quantity: 1.5,
      unitPriceFils: 125050,
      discountFils: 0,
      vatRateCode: 'SR',
    });
    expect(parsed.reverseCharge).toBe(false);
    expect(parsed).not.toHaveProperty('dueDate');
    expect(parsed).not.toHaveProperty('notes');
  });

  it('accepts 1 to 50 lines', () => {
    expect(
      invoiceDraftSchema.safeParse(body({ lineItems: Array.from({ length: 50 }, () => line()) }))
        .success,
    ).toBe(true);

    expect(errorsByField(invoiceDraftSchema.safeParse(body({ lineItems: [] })))).toEqual({
      lineItems: 'Add at least one line item',
    });
    expect(
      errorsByField(
        invoiceDraftSchema.safeParse(body({ lineItems: Array.from({ length: 51 }, () => line()) })),
      ),
    ).toEqual({ lineItems: 'An invoice can have at most 50 line items' });
  });

  it('checks quantity, price, description and rate on each line', () => {
    const result = invoiceDraftSchema.safeParse(
      body({
        lineItems: [
          line({ quantity: 0 }),
          line({ quantity: '1.2345' }),
          line({ unitPrice: '-1.00' }),
          line({ unitPrice: '1.234' }),
          line({ description: '   ' }),
          line({ description: 'x'.repeat(301) }),
          line({ vatRateCode: 'VAT' }),
        ],
      }),
    );

    expect(Object.keys(errorsByField(result)).sort()).toEqual(
      [
        'lineItems.0.quantity',
        'lineItems.1.quantity',
        'lineItems.2.unitPrice',
        'lineItems.3.unitPrice',
        'lineItems.4.description',
        'lineItems.5.description',
        'lineItems.6.vatRateCode',
      ].sort(),
    );
  });

  it('allows a discount equal to the line gross, but not above it', () => {
    expect(
      invoiceDraftSchema.safeParse(
        body({ lineItems: [line({ quantity: 2, unitPrice: '50.00', discount: '100.00' })] }),
      ).success,
    ).toBe(true);

    expect(
      errorsByField(
        invoiceDraftSchema.safeParse(
          body({ lineItems: [line({ quantity: 1.5, unitPrice: '99.99', discount: '150.00' })] }),
        ),
      ),
    ).toEqual({
      'lineItems.0.discount': 'Discount cannot be more than the line amount (AED 149.99)',
    });
  });

  it('rejects an issue date in the future (UAE time)', () => {
    expect(errorsByField(invoiceDraftSchema.safeParse(body({ issueDate: '2026-12-17' })))).toEqual({
      issueDate: 'Issue date cannot be in the future',
    });

    // 1 am on 17 Dec in Dubai is still 16 Dec in UTC.
    vi.setSystemTime(new Date('2026-12-16T21:00:00Z'));
    expect(
      invoiceDraftSchema.safeParse(body({ issueDate: '2026-12-17', supplyDate: '2026-12-17' }))
        .success,
    ).toBe(true);
  });

  it('requires the due date to be on or after the issue date', () => {
    expect(invoiceDraftSchema.safeParse(body({ dueDate: '2026-12-16' })).success).toBe(true);
    expect(errorsByField(invoiceDraftSchema.safeParse(body({ dueDate: '2026-12-15' })))).toEqual({
      dueDate: 'Due date must be on or after the issue date',
    });
  });

  it('requires real calendar dates', () => {
    const result = invoiceDraftSchema.safeParse(
      body({ issueDate: '2026-02-30', supplyDate: '16/12/2026' }),
    );
    expect(Object.keys(errorsByField(result)).sort()).toEqual(['issueDate', 'supplyDate']);
  });

  it('requires a valid customer id', () => {
    expect(
      Object.keys(errorsByField(invoiceDraftSchema.safeParse(body({ customerId: 'abc' })))),
    ).toEqual(['customerId']);
  });

  it('rejects a body containing {"$gt": ""}', () => {
    const result = invoiceDraftSchema.safeParse(
      body({ customerId: { $gt: '' }, notes: { $gt: '' } }),
    );
    expect(Object.keys(errorsByField(result)).sort()).toEqual(['customerId', 'notes']);
  });

  it('rejects unknown keys, so client totals and status are never accepted', () => {
    expect(invoiceDraftSchema.safeParse(body({ totals: { grandTotalFils: 1 } })).success).toBe(
      false,
    );
    expect(invoiceDraftSchema.safeParse(body({ status: 'issued' })).success).toBe(false);
    expect(invoiceDraftSchema.safeParse(body({ lineItems: [line({ netFils: 1 })] })).success).toBe(
      false,
    );
  });

  it('caps notes at 1000 characters', () => {
    expect(invoiceDraftSchema.safeParse(body({ notes: 'x'.repeat(1001) })).success).toBe(false);
  });
});

describe('isLateIssue (14-day rule)', () => {
  it('warns when the issue date is more than 14 days after supply', () => {
    expect(isLateIssue('2026-12-15', '2026-12-01')).toBe(false);
    expect(isLateIssue('2026-12-16', '2026-12-01')).toBe(true);
    expect(isLateIssue('2026-12-01', '2026-12-10')).toBe(false);
  });

  it('works across month and year ends', () => {
    expect(isLateIssue('2027-01-14', '2026-12-31')).toBe(false);
    expect(isLateIssue('2027-01-15', '2026-12-31')).toBe(true);
  });

  it('returns false for missing dates', () => {
    expect(isLateIssue('', '2026-12-01')).toBe(false);
  });
});

describe('todayInUae', () => {
  it('uses the Dubai calendar date', () => {
    vi.setSystemTime(new Date('2026-12-31T20:30:00Z'));
    expect(todayInUae()).toBe('2027-01-01');
  });
});

describe('invoiceListQuerySchema', () => {
  it('fills defaults', () => {
    expect(invoiceListQuerySchema.parse({})).toEqual({ page: 1, limit: 20 });
  });

  it('parses every filter', () => {
    expect(
      invoiceListQuerySchema.parse({
        search: ' INV-2026 ',
        status: 'issued',
        from: '2026-12-01',
        to: '2026-12-31',
        page: '2',
        limit: '10',
      }),
    ).toEqual({
      search: 'INV-2026',
      status: 'issued',
      from: '2026-12-01',
      to: '2026-12-31',
      page: 2,
      limit: 10,
    });
    expect(invoiceListQuerySchema.parse({ status: '', from: '', search: '' })).toEqual({
      page: 1,
      limit: 20,
    });
  });

  it('rejects a To date before the From date', () => {
    expect(
      errorsByField(invoiceListQuerySchema.safeParse({ from: '2026-12-10', to: '2026-12-01' })),
    ).toEqual({ to: 'To date must be on or after From date' });
  });

  it.each([
    [{ status: 'paid' }],
    [{ from: '2026-13-01' }],
    [{ page: '0' }],
    [{ limit: '1000' }],
    [{ search: { $regex: '.*' } }],
    [{ sort: 'total' }],
  ])('rejects %j', (query) => {
    expect(invoiceListQuerySchema.safeParse(query).success).toBe(false);
  });
});

describe('voidInvoiceSchema', () => {
  it('accepts a trimmed reason of 5 to 300 characters', () => {
    expect(voidInvoiceSchema.parse({ reason: '  Wrong customer  ' })).toEqual({
      reason: 'Wrong customer',
    });
    expect(voidInvoiceSchema.safeParse({ reason: 'x'.repeat(300) }).success).toBe(true);
  });

  it.each([[{}], [{ reason: '' }], [{ reason: '   abc  ' }], [{ reason: 'x'.repeat(301) }]])(
    'rejects %j',
    (body) => {
      expect(voidInvoiceSchema.safeParse(body).success).toBe(false);
    },
  );

  it.each([[{}], [{ reason: '' }], [{ reason: '   ' }]])('asks for a reason for %j', (body) => {
    const { error } = voidInvoiceSchema.safeParse(body);
    expect(error.issues.map((issue) => issue.message)).toEqual(['Give a reason for voiding']);
  });

  it('asks for more characters when the reason is too short', () => {
    const { error } = voidInvoiceSchema.safeParse({ reason: 'abc' });
    expect(error.issues[0].message).toBe('Reason must be at least 5 characters');
  });

  it('rejects unknown keys and operators', () => {
    expect(voidInvoiceSchema.safeParse({ reason: 'Duplicate', status: 'draft' }).success).toBe(
      false,
    );
    expect(voidInvoiceSchema.safeParse({ reason: { $gt: '' } }).success).toBe(false);
  });
});

describe('statsSummaryQuerySchema', () => {
  it('accepts a YYYY-MM month and defaults to the current UAE month', () => {
    expect(statsSummaryQuerySchema.parse({ month: '2026-12' })).toEqual({ month: '2026-12' });
    expect(statsSummaryQuerySchema.parse({})).toEqual({ month: todayInUae().slice(0, 7) });
  });

  it.each([
    [{ month: '2026-13' }],
    [{ month: '2026-00' }],
    [{ month: '2026-1' }],
    [{ month: '' }],
    [{ month: { $gt: '' } }],
    [{ month: '2026-12', extra: '1' }],
  ])('rejects %j', (query) => {
    expect(statsSummaryQuerySchema.safeParse(query).success).toBe(false);
  });
});
