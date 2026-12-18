import request from 'supertest';
import app from '../src/app.js';
import { setupInvoicing, TODAY } from './invoiceFixtures.js';

const line = (unitPrice, vatRateCode = 'SR') => [
  { description: 'Consulting', quantity: 1, unitPrice, vatRateCode },
];

const on = (date, unitPrice, vatRateCode) => ({
  issueDate: date,
  supplyDate: date,
  lineItems: line(unitPrice, vatRateCode),
});

const getSummary = async (agent, month) => {
  const res = await agent.get('/api/stats/summary').query(month ? { month } : {});
  expect(res.status).toBe(200);
  return res.body.data;
};

describe('GET /api/stats/summary', () => {
  it('requires a session', async () => {
    const res = await request(app).get('/api/stats/summary');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns zeros when there are no invoices', async () => {
    const { agent } = await setupInvoicing();
    const empty = { issuedCount: 0, taxableFils: 0, vatFils: 0, totalBilledFils: 0 };
    expect(await getSummary(agent, '2025-03')).toEqual({
      month: '2025-03',
      issuedCount: 0,
      totalBilledFils: 0,
      vatChargedFils: 0,
      draftCount: 0,
      voidCount: 0,
      previous: { month: '2025-02', issuedCount: 0, totalBilledFils: 0, vatChargedFils: 0 },
      trend: ['2024-10', '2024-11', '2024-12', '2025-01', '2025-02', '2025-03'].map((month) => ({
        month,
        ...empty,
      })),
      statusCounts: { draft: 0, issued: 0, void: 0 },
      vatByCategory: ['SR', 'ZR', 'EX', 'RC'].map((category) => ({
        category,
        taxableFils: 0,
        vatFils: 0,
      })),
      topCustomers: [],
      recentInvoices: [],
    });
  });

  it('gives six months of issued totals ending with the month, and last month for comparison', async () => {
    const { agent, createDraft, createIssued } = await setupInvoicing();
    await createIssued(on('2024-09-30', '1000.00'));
    await createIssued(on('2024-10-01', '100.00'));
    await createIssued(on('2025-02-10', '200.00'));
    await createIssued(on('2025-02-20', '300.00', 'ZR'));
    await createIssued(on('2025-03-05', '400.00'));
    await createIssued(on('2025-04-01', '9000.00'));
    await createDraft(on('2025-03-06', '5000.00'));
    const wrong = await createIssued(on('2025-01-15', '700.00'));
    await agent.post(`/api/invoices/${wrong._id}/void`).send({ reason: 'Wrong price' }).expect(200);

    const summary = await getSummary(agent, '2025-03');
    expect(summary.trend).toEqual([
      {
        month: '2024-10',
        issuedCount: 1,
        taxableFils: 10000,
        vatFils: 500,
        totalBilledFils: 10500,
      },
      { month: '2024-11', issuedCount: 0, taxableFils: 0, vatFils: 0, totalBilledFils: 0 },
      { month: '2024-12', issuedCount: 0, taxableFils: 0, vatFils: 0, totalBilledFils: 0 },
      { month: '2025-01', issuedCount: 0, taxableFils: 0, vatFils: 0, totalBilledFils: 0 },
      {
        month: '2025-02',
        issuedCount: 2,
        taxableFils: 50000,
        vatFils: 1000,
        totalBilledFils: 51000,
      },
      {
        month: '2025-03',
        issuedCount: 1,
        taxableFils: 40000,
        vatFils: 2000,
        totalBilledFils: 42000,
      },
    ]);
    expect(summary.previous).toEqual({
      month: '2025-02',
      issuedCount: 2,
      totalBilledFils: 51000,
      vatChargedFils: 1000,
    });
    expect(summary.statusCounts).toEqual({ draft: 1, issued: 6, void: 1 });
    expect(summary.voidCount).toBe(0);
    expect((await getSummary(agent, '2025-01')).voidCount).toBe(1);
  });

  it('splits the month by VAT rate, with reverse-charge invoices on their own', async () => {
    const { agent, createIssued } = await setupInvoicing();
    await createIssued(on('2025-03-02', '100.00'));
    await createIssued({
      ...on('2025-03-03', '50.00'),
      lineItems: [
        { description: 'Export', quantity: 1, unitPrice: '50.00', vatRateCode: 'ZR' },
        { description: 'Training', quantity: 1, unitPrice: '20.00', vatRateCode: 'EX' },
        { description: 'Design', quantity: 1, unitPrice: '10.00', vatRateCode: 'SR' },
      ],
    });
    await createIssued({ ...on('2025-03-04', '300.00'), reverseCharge: true });
    await createIssued(on('2025-02-28', '900.00'));

    expect((await getSummary(agent, '2025-03')).vatByCategory).toEqual([
      { category: 'SR', taxableFils: 11000, vatFils: 550 },
      { category: 'ZR', taxableFils: 5000, vatFils: 0 },
      { category: 'EX', taxableFils: 2000, vatFils: 0 },
      { category: 'RC', taxableFils: 30000, vatFils: 0 },
    ]);
  });

  it('ranks the top customers by amount billed over the six months', async () => {
    const { agent, customerId, createIssued } = await setupInvoicing();
    const { body } = await agent
      .post('/api/customers')
      .send({ name: 'Second Client LLC', address: { line1: 'Street 1', city: 'Dubai' } })
      .expect(201);
    const other = body.data._id;
    await createIssued(on('2025-01-10', '100.00'));
    await createIssued(on('2025-03-12', '150.00'));
    await createIssued({ ...on('2025-02-01', '400.00'), customerId: other });
    await createIssued({ ...on('2024-09-01', '9000.00'), customerId: other });

    expect((await getSummary(agent, '2025-03')).topCustomers).toEqual([
      {
        customerId: other,
        name: 'Second Client LLC',
        billedFils: 42000,
        invoiceCount: 1,
        lastIssueDate: '2025-02-01T00:00:00.000Z',
      },
      {
        customerId,
        name: 'Client FZ LLC',
        billedFils: 26250,
        invoiceCount: 2,
        lastIssueDate: '2025-03-12T00:00:00.000Z',
      },
    ]);
  });

  it('sums only issued invoices whose issue date is in the month', async () => {
    const { agent, createDraft, createIssued } = await setupInvoicing();
    await createIssued(on('2025-03-01', '100.00'));
    await createIssued(on('2025-03-31', '99.99'));
    await createIssued(on('2025-03-15', '500.00', 'ZR'));
    await createIssued(on('2025-02-28', '1000.00'));
    await createIssued(on('2025-04-01', '2000.00'));
    await createDraft(on('2025-03-10', '3000.00'));
    const wrong = await createIssued(on('2025-03-20', '4000.00'));
    await agent.post(`/api/invoices/${wrong._id}/void`).send({ reason: 'Wrong price' }).expect(200);

    // 105.00 + 104.99 + 500.00 billed; 5.00 + 5.00 + 0.00 VAT.
    expect(await getSummary(agent, '2025-03')).toMatchObject({
      issuedCount: 3,
      totalBilledFils: 70999,
      vatChargedFils: 1000,
      draftCount: 1,
    });
  });

  it('rolls over to January at the end of December', async () => {
    const { agent, createIssued } = await setupInvoicing();
    await createIssued(on('2024-12-31', '100.00'));
    await createIssued(on('2025-01-01', '200.00'));

    expect(await getSummary(agent, '2024-12')).toMatchObject({
      issuedCount: 1,
      totalBilledFils: 10500,
    });
  });

  it('uses the current UAE month by default and matches the worked example', async () => {
    const { agent, createIssued } = await setupInvoicing();
    await createIssued();

    expect(await getSummary(agent)).toMatchObject({
      month: TODAY.slice(0, 7),
      issuedCount: 1,
      totalBilledFils: 102499,
      vatChargedFils: 2500,
    });
  });

  it('lists the latest 5 invoices of any month and status, newest first', async () => {
    const { agent, createDraft, createIssued } = await setupInvoicing();
    for (const day of ['03', '01', '06', '02', '05']) {
      await createDraft(on(`2025-03-${day}`, '10.00'));
    }
    const issued = await createIssued(on('2025-03-04', '10.00'));

    const { recentInvoices } = await getSummary(agent);
    expect(recentInvoices.map((invoice) => invoice.issueDate.slice(0, 10))).toEqual([
      '2025-03-06',
      '2025-03-05',
      '2025-03-04',
      '2025-03-03',
      '2025-03-02',
    ]);
    expect(recentInvoices[2]).toMatchObject({
      invoiceNumber: issued.invoiceNumber,
      status: 'issued',
      customerName: 'Client FZ LLC',
      grandTotalFils: 1050,
      vatFils: 50,
    });
    expect(recentInvoices[0]).toMatchObject({ invoiceNumber: null, status: 'draft' });
  });

  it.each([{ month: '2025-13' }, { month: '2025-3' }, { month: 'March' }, { year: '2025' }])(
    'rejects the query %o',
    async (query) => {
      const { agent } = await setupInvoicing();
      const res = await agent.get('/api/stats/summary').query(query);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    },
  );
});
