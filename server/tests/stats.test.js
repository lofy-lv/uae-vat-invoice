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
    expect(await getSummary(agent, '2025-03')).toEqual({
      month: '2025-03',
      issuedCount: 0,
      totalBilledFils: 0,
      vatChargedFils: 0,
      draftCount: 0,
      recentInvoices: [],
    });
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
