import request from 'supertest';
import { todayInUae } from '@uae-vat-invoice/shared';
import app from '../src/app.js';
import { Counter, Customer, Invoice } from '../src/models/index.js';
import { invoiceCounterId } from '../src/models/Counter.js';
import { saveDraft } from '../src/services/invoiceService.js';
import { loginAgent } from './helpers.js';

const TODAY = todayInUae();
const YEAR = TODAY.slice(0, 4);

const PROFILE = {
  legalName: 'Acme Trading LLC',
  address: { line1: 'Office 101, Bay Square', city: 'Dubai', emirate: 'Dubai' },
  trn: '100000000000003',
};

// The spec's worked example: grand total AED 1,024.99, VAT AED 25.00.
const WORKED_EXAMPLE_LINES = [
  {
    description: 'Web design hours',
    quantity: 3,
    unitPrice: '120.00',
    discount: '10.00',
    vatRateCode: 'SR',
  },
  { description: 'Hosting setup', quantity: 1.5, unitPrice: '99.99', vatRateCode: 'SR' },
  { description: 'Export service', quantity: 1, unitPrice: '500.00', vatRateCode: 'ZR' },
];

let agent;
let customerId;

const draftBody = (overrides = {}) => ({
  customerId,
  issueDate: TODAY,
  supplyDate: TODAY,
  lineItems: WORKED_EXAMPLE_LINES,
  notes: 'Payment within 30 days',
  ...overrides,
});

const createDraft = async (overrides) => {
  const res = await agent.post('/api/invoices').send(draftBody(overrides));
  expect(res.status).toBe(201);
  return res.body.data;
};

const issue = (id) => agent.post(`/api/invoices/${id}/issue`);

beforeEach(async () => {
  agent = await loginAgent();
  await agent.put('/api/business').send(PROFILE).expect(200);
  const res = await agent
    .post('/api/customers')
    .send({
      name: 'Client FZ LLC',
      address: { line1: 'Unit 4', city: 'Sharjah', emirate: 'Sharjah' },
      isVatRegistered: true,
      trn: '100000000000004',
    })
    .expect(201);
  customerId = res.body.data._id;
});

describe('POST /api/invoices (create draft)', () => {
  it('stores totals that match the worked example', async () => {
    const draft = await createDraft();

    expect(draft).toMatchObject({ status: 'draft', invoiceNumber: null, currency: 'AED' });
    expect(draft.totals).toEqual({
      subtotalFils: 100999,
      discountFils: 1000,
      taxableFils: 99999,
      vatFils: 2500,
      grandTotalFils: 102499,
    });
    expect(draft.vatBreakdown).toEqual([
      { rateCode: 'SR', taxableFils: 49999, vatFils: 2500 },
      { rateCode: 'ZR', taxableFils: 50000, vatFils: 0 },
    ]);
    expect(draft.lineItems[1]).toMatchObject({
      quantity: 1.5,
      unitPriceFils: 9999,
      discountFils: 0,
      vatRatePercent: 5,
      netFils: 14999,
      vatFils: 750,
      totalFils: 15749,
    });

    const stored = await Invoice.findById(draft._id).lean();
    expect(stored.totals.grandTotalFils).toBe(102499);
    expect(stored.createdBy).toBeDefined();
  });

  it('rejects client-sent totals in the body', async () => {
    const res = await agent
      .post('/api/invoices')
      .send(draftBody({ totals: { grandTotalFils: 1 } }));

    expect(res.status).toBe(400);
    expect(await Invoice.countDocuments()).toBe(0);
  });

  it('ignores a tampered grandTotalFils that reaches the service', async () => {
    const user = (await agent.get('/api/auth/me')).body.data;
    const draft = await saveDraft(
      {
        customerId,
        issueDate: TODAY,
        supplyDate: TODAY,
        reverseCharge: false,
        totals: { grandTotalFils: 1 },
        lineItems: [
          {
            description: 'Item',
            quantity: 1,
            unitPriceFils: 10000,
            discountFils: 0,
            vatRateCode: 'SR',
            netFils: 1,
            vatFils: 1,
            totalFils: 1,
          },
        ],
      },
      { userId: user._id },
    );

    expect(draft.totals.grandTotalFils).toBe(10500);
    expect(draft.lineItems[0].totalFils).toBe(10500);
  });

  it('sets VAT to 0 with reverse charge', async () => {
    const draft = await createDraft({ reverseCharge: true });
    expect(draft.totals).toMatchObject({ vatFils: 0, grandTotalFils: 99999 });
  });

  it('validates the body', async () => {
    const res = await agent.post('/api/invoices').send(draftBody({ lineItems: [] }));
    expect(res.status).toBe(400);
    expect(res.body.error.details).toEqual([
      { field: 'lineItems', message: 'Add at least one line item' },
    ]);

    expect(
      (await agent.post('/api/invoices').send(draftBody({ customerId: { $gt: '' } }))).status,
    ).toBe(400);
  });

  it('rejects an unknown or archived customer', async () => {
    const unknown = await agent
      .post('/api/invoices')
      .send(draftBody({ customerId: '675a1c2e9f1b2a0012ab34cd' }));
    expect(unknown.status).toBe(400);
    expect(unknown.body.error.details[0].field).toBe('customerId');

    await agent.patch(`/api/customers/${customerId}/archive`).send({ isArchived: true });
    const archived = await agent.post('/api/invoices').send(draftBody());
    expect(archived.status).toBe(400);
    expect(archived.body.error.details[0].message).toMatch(/archived/);
  });

  it('requires a session', async () => {
    expect((await request(app).post('/api/invoices').send(draftBody())).status).toBe(401);
  });
});

describe('GET, PUT and DELETE /api/invoices/:id', () => {
  it('gets a draft, and 404s for unknown or malformed ids', async () => {
    const draft = await createDraft();

    expect((await agent.get(`/api/invoices/${draft._id}`)).body.data._id).toBe(draft._id);
    expect((await agent.get('/api/invoices/675a1c2e9f1b2a0012ab34cd')).status).toBe(404);
    expect((await agent.get('/api/invoices/nope')).status).toBe(404);
  });

  it('updates a draft and recalculates its totals', async () => {
    const draft = await createDraft();

    const res = await agent.put(`/api/invoices/${draft._id}`).send(
      draftBody({
        lineItems: [{ description: 'Consulting', quantity: '2', unitPrice: '1,000' }],
        notes: '',
      }),
    );

    expect(res.status).toBe(200);
    expect(res.body.data.totals.grandTotalFils).toBe(210000);
    expect(res.body.data.lineItems).toHaveLength(1);
    expect(res.body.data).not.toHaveProperty('notes');
  });

  it('deletes a draft', async () => {
    const draft = await createDraft();

    expect((await agent.delete(`/api/invoices/${draft._id}`)).status).toBe(204);
    expect((await agent.get(`/api/invoices/${draft._id}`)).status).toBe(404);
  });

  it('returns 409 when editing or deleting an issued invoice', async () => {
    const draft = await createDraft();
    await issue(draft._id).expect(200);

    const edit = await agent.put(`/api/invoices/${draft._id}`).send(draftBody());
    expect(edit.status).toBe(409);
    expect(edit.body.error.code).toBe('INVALID_STATE');

    const del = await agent.delete(`/api/invoices/${draft._id}`);
    expect(del.status).toBe(409);
    expect(await Invoice.countDocuments()).toBe(1);
  });
});

describe('POST /api/invoices/:id/issue', () => {
  it(`numbers the first two issues INV-${YEAR}-0001 and INV-${YEAR}-0002`, async () => {
    const first = await createDraft();
    const second = await createDraft();

    const a = await issue(first._id);
    const b = await issue(second._id);

    expect(a.status).toBe(200);
    expect(a.body.data).toMatchObject({
      invoiceNumber: `INV-${YEAR}-0001`,
      status: 'issued',
      issuedAt: expect.any(String),
    });
    expect(b.body.data.invoiceNumber).toBe(`INV-${YEAR}-0002`);
  });

  it('copies supplier and customer snapshots and keeps the recalculated totals', async () => {
    const { body } = await issue((await createDraft())._id);

    expect(body.data.supplier).toMatchObject({
      legalName: 'Acme Trading LLC',
      trn: '100000000000003',
      address: { line1: 'Office 101, Bay Square', city: 'Dubai', emirate: 'Dubai' },
    });
    expect(body.data.customer).toMatchObject({
      name: 'Client FZ LLC',
      isVatRegistered: true,
      trn: '100000000000004',
    });
    expect(body.data.totals.grandTotalFils).toBe(102499);
  });

  it('uses the prefix from the business profile', async () => {
    await agent.put('/api/business').send({ ...PROFILE, invoicePrefix: 'ACME' });
    const { body } = await issue((await createDraft())._id);

    expect(body.data.invoiceNumber).toBe(`ACME-${YEAR}-0001`);
  });

  it('returns 409 when issuing twice, without using another number', async () => {
    const draft = await createDraft();
    await issue(draft._id).expect(200);

    const again = await issue(draft._id);
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('INVALID_STATE');
    expect((await Counter.findById(invoiceCounterId(YEAR))).seq).toBe(1);
  });

  it('returns 409 for an incomplete profile, and the failed issue uses no number', async () => {
    await agent.put('/api/business').send({ legalName: 'Acme Trading LLC' });
    const draft = await createDraft();

    const res = await issue(draft._id);
    expect(res.status).toBe(409);
    expect(res.body.error.details.map((d) => d.field)).toEqual([
      'address.line1',
      'address.city',
      'address.emirate',
      'trn',
    ]);
    expect((await agent.get(`/api/invoices/${draft._id}`)).body.data.status).toBe('draft');

    await agent.put('/api/business').send(PROFILE);
    expect((await issue(draft._id)).body.data.invoiceNumber).toBe(`INV-${YEAR}-0001`);
  });

  it('returns 409 for a VAT-registered customer without a valid TRN', async () => {
    const draft = await createDraft();
    // Bypass the API (which would refuse this) to simulate bad data already in the database.
    await Customer.collection.updateOne({}, { $unset: { trn: '' } });

    const res = await issue(draft._id);
    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/TRN/);
  });

  it('keeps the snapshot when the profile or customer is edited after issue', async () => {
    const { body } = await issue((await createDraft())._id);

    await agent.put('/api/business').send({ ...PROFILE, legalName: 'Renamed Holdings LLC' });
    await agent.put(`/api/customers/${customerId}`).send({
      name: 'Client Renamed',
      address: { line1: 'Elsewhere', city: 'Ajman' },
    });

    const reloaded = (await agent.get(`/api/invoices/${body.data._id}`)).body.data;
    expect(reloaded.supplier.legalName).toBe('Acme Trading LLC');
    expect(reloaded.customer).toMatchObject({ name: 'Client FZ LLC', trn: '100000000000004' });
  });

  it('gives 5 parallel issues 5 unique, gap-free numbers', async () => {
    const drafts = [];
    for (let i = 0; i < 5; i += 1) drafts.push(await createDraft());

    const results = await Promise.all(drafts.map((d) => issue(d._id)));

    expect(results.map((r) => r.status)).toEqual([200, 200, 200, 200, 200]);
    expect(results.map((r) => r.body.data.invoiceNumber).sort()).toEqual(
      [1, 2, 3, 4, 5].map((n) => `INV-${YEAR}-000${n}`),
    );
  });

  it('issues the same draft only once when two requests race', async () => {
    const draft = await createDraft();

    const results = await Promise.all([issue(draft._id), issue(draft._id)]);

    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect((await Counter.findById(invoiceCounterId(YEAR))).seq).toBe(1);
  });

  it('returns 404 for an unknown invoice', async () => {
    expect((await issue('675a1c2e9f1b2a0012ab34cd')).status).toBe(404);
  });
});

describe('GET /api/invoices', () => {
  const day = (offset) => {
    const date = new Date(`${TODAY}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - offset);
    return date.toISOString().slice(0, 10);
  };

  it('lists newest first with summary fields', async () => {
    const older = await createDraft({ issueDate: day(3), supplyDate: day(3) });
    const newer = await createDraft();
    await issue(newer._id);

    const res = await agent.get('/api/invoices');

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ page: 1, limit: 20, total: 2 });
    expect(res.body.data.items[0]).toEqual({
      _id: newer._id,
      invoiceNumber: `INV-${YEAR}-0001`,
      status: 'issued',
      issueDate: `${TODAY}T00:00:00.000Z`,
      customerId,
      customerName: 'Client FZ LLC',
      grandTotalFils: 102499,
      vatFils: 2500,
    });
    expect(res.body.data.items[1]).toMatchObject({
      _id: older._id,
      invoiceNumber: null,
      status: 'draft',
      customerName: 'Client FZ LLC',
    });
  });

  it('filters by status and by issue date range (both ends inclusive)', async () => {
    await createDraft({ issueDate: day(10), supplyDate: day(10) });
    await createDraft({ issueDate: day(5), supplyDate: day(5) });
    const today = await createDraft();
    await issue(today._id);

    const issued = await agent.get('/api/invoices').query({ status: 'issued' });
    expect(issued.body.data.items.map((i) => i._id)).toEqual([today._id]);

    const range = await agent.get('/api/invoices').query({ from: day(5), to: TODAY });
    expect(range.body.data.total).toBe(2);

    const single = await agent.get('/api/invoices').query({ from: day(5), to: day(5) });
    expect(single.body.data.total).toBe(1);
  });

  it('searches by invoice number or customer name', async () => {
    const other = await agent
      .post('/api/customers')
      .send({ name: 'Beta Stores', address: { line1: 'Shop 2', city: 'Ajman' } });
    const issued = await createDraft();
    await issue(issued._id);
    await createDraft({ customerId: other.body.data._id });

    const byNumber = await agent.get('/api/invoices').query({ search: `${YEAR}-0001` });
    expect(byNumber.body.data.items.map((i) => i._id)).toEqual([issued._id]);

    const byName = await agent.get('/api/invoices').query({ search: 'beta' });
    expect(byName.body.data.items.map((i) => i.customerName)).toEqual(['Beta Stores']);

    const literal = await agent.get('/api/invoices').query({ search: '.*' });
    expect(literal.body.data.total).toBe(0);
  });

  it('paginates', async () => {
    for (let i = 0; i < 3; i += 1) await createDraft();

    const res = await agent.get('/api/invoices').query({ page: 2, limit: 2 });
    expect(res.body.data).toMatchObject({ page: 2, limit: 2, total: 3 });
    expect(res.body.data.items).toHaveLength(1);
  });

  it('validates the query', async () => {
    expect((await agent.get('/api/invoices').query({ status: 'paid' })).status).toBe(400);
    expect((await agent.get('/api/invoices?search[$gt]=')).status).toBe(400);
  });

  it('requires a session', async () => {
    expect((await request(app).get('/api/invoices')).status).toBe(401);
  });
});
