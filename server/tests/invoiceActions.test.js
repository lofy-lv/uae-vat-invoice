import request from 'supertest';
import app from '../src/app.js';
import { Invoice } from '../src/models/index.js';
import {
  deleteDraft,
  findInvoiceOr404,
  getPrintParties,
  saveDraft,
} from '../src/services/invoiceService.js';
import {
  createInvoicePdf,
  REVERSE_CHARGE_STATEMENT,
  WATERMARKS,
} from '../src/services/pdfService.js';
import {
  binaryParser,
  pdfPageCount,
  pdfText,
  setupInvoicing,
  streamToBuffer,
  TODAY,
  YEAR,
} from './invoiceFixtures.js';

let agent;
let customerId;
let createDraft;
let createIssued;

beforeEach(async () => {
  ({ agent, customerId, createDraft, createIssued } = await setupInvoicing());
});

/** Renders an invoice from the database without compression, so its text can be read. */
const renderText = async (id) => {
  const invoice = await Invoice.findById(id);
  const buffer = await streamToBuffer(
    createInvoicePdf(invoice, await getPrintParties(invoice), { compress: false }),
  );
  return { buffer, text: pdfText(buffer) };
};

describe('GET /api/invoices/:id/pdf', () => {
  it('returns application/pdf for an issued invoice, named after its number', async () => {
    const issued = await createIssued();

    const res = await agent.get(`/api/invoices/${issued._id}/pdf`).buffer(true).parse(binaryParser);

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toBe('application/pdf');
    expect(res.headers['content-disposition']).toBe(`attachment; filename="INV-${YEAR}-0001.pdf"`);
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.body.subarray(0, 5).toString()).toBe('%PDF-');
  });

  it('names a draft PDF after its id', async () => {
    const draft = await createDraft();
    const res = await agent.get(`/api/invoices/${draft._id}/pdf`).buffer(true).parse(binaryParser);

    expect(res.status).toBe(200);
    expect(res.headers['content-disposition']).toBe(
      `attachment; filename="draft-${draft._id}.pdf"`,
    );
  });

  it('returns 404 for an unknown invoice and 401 without a session', async () => {
    expect((await agent.get('/api/invoices/675a1c2e9f1b2a0012ab34cd/pdf')).status).toBe(404);
    const issued = await createIssued();
    expect((await request(app).get(`/api/invoices/${issued._id}/pdf`)).status).toBe(401);
  });
});

describe('PDF content (Article 59)', () => {
  it('prints every required field of a full tax invoice', async () => {
    const issued = await createIssued({ dueDate: TODAY, notes: 'Thank you' });
    const { text } = await renderText(issued._id);

    const expected = [
      'Tax Invoice',
      // Supplier name, address and TRN
      'Acme Trading LLC',
      'Office 101, Bay Square',
      'Dubai, Dubai',
      'TRN: 100000000000003',
      // Recipient name, address and TRN
      'Client FZ LLC',
      'Sharjah, Sharjah',
      'TRN: 100000000000004',
      // Number, date of issue, date of supply
      `INV-${YEAR}-0001`,
      'Date of issue',
      'Date of supply',
      // Lines: description, unit price, quantity, discount, VAT rate and amounts in AED
      'All amounts in AED',
      'Web design hours',
      '120.00',
      '1.5',
      '10.00',
      '5%',
      '367.50',
      // VAT by rate, totals and grand total in AED
      'VAT summary',
      'Standard 5%',
      'Zero 0%',
      'AED 1,009.99',
      'AED 999.99',
      'AED 25.00',
      'AED 1,024.99',
      // Notes and bank details
      'Thank you',
      'IBAN: AE070331234567890123456',
    ];
    for (const fragment of expected) expect(text).toContain(fragment);

    expect(text).not.toContain(REVERSE_CHARGE_STATEMENT);
    expect(text).not.toContain(WATERMARKS.draft);
    expect(text).not.toContain(WATERMARKS.void);
  });

  it('prints the reverse-charge statement when it applies', async () => {
    const issued = await createIssued({ reverseCharge: true });
    const { text } = await renderText(issued._id);

    expect(text).toContain(REVERSE_CHARGE_STATEMENT);
    expect(text).toContain('AED 999.99');
  });

  it('watermarks a draft as not a tax invoice', async () => {
    const draft = await createDraft();
    const { text } = await renderText(draft._id);

    expect(text).toContain(WATERMARKS.draft);
    expect(text).toContain('Not issued (draft)');
    expect(text).toContain('Acme Trading LLC');
    expect(text).toContain('Client FZ LLC');
  });

  it('watermarks a void invoice and prints the reason', async () => {
    const issued = await createIssued();
    await agent.post(`/api/invoices/${issued._id}/void`).send({ reason: 'Wrong customer' });
    const { text } = await renderText(issued._id);

    expect(text).toContain(WATERMARKS.void);
    expect(text).toContain('Reason: Wrong customer');
    expect(text).toContain(`INV-${YEAR}-0001`);
  });

  it('flows 40 lines onto more pages and repeats the table header', async () => {
    const lineItems = Array.from({ length: 40 }, (_, i) => ({
      description: `Service item ${i + 1} with a longer description that wraps onto a second line in the table`,
      quantity: 1,
      unitPrice: '100.00',
    }));
    const issued = await createIssued({ lineItems });
    const { buffer, text } = await renderText(issued._id);

    const pages = pdfPageCount(buffer);
    expect(pages).toBeGreaterThanOrEqual(2);
    expect(text.match(/^Description$/gm)).toHaveLength(pages);
    expect(text).toContain(`INV-${YEAR}-0001 (continued)`);
    expect(text).toContain(`Page ${pages} of ${pages}`);
    expect(text).toContain('Service item 40');
  });
});

describe('POST /api/invoices/:id/void', () => {
  it('voids an issued invoice, keeping its number', async () => {
    const issued = await createIssued();

    const res = await agent
      .post(`/api/invoices/${issued._id}/void`)
      .send({ reason: '  Wrong customer  ' });

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      status: 'void',
      invoiceNumber: `INV-${YEAR}-0001`,
      voidReason: 'Wrong customer',
      voidedAt: expect.any(String),
    });
  });

  it('returns 409 for a draft', async () => {
    const draft = await createDraft();

    const res = await agent.post(`/api/invoices/${draft._id}/void`).send({ reason: 'Mistake' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INVALID_STATE');
  });

  it('returns 400 without a reason, or with one under 5 characters', async () => {
    const issued = await createIssued();
    const url = `/api/invoices/${issued._id}/void`;

    const missing = await agent.post(url).send({});
    expect(missing.status).toBe(400);
    expect(missing.body.error.details[0].field).toBe('reason');

    expect((await agent.post(url).send({ reason: 'oops' })).status).toBe(400);
    expect((await agent.get(`/api/invoices/${issued._id}`)).body.data.status).toBe('issued');
  });

  it('returns 409 when voiding twice, and void invoices cannot be edited or deleted', async () => {
    const issued = await createIssued();
    const url = `/api/invoices/${issued._id}`;
    await agent.post(`${url}/void`).send({ reason: 'Wrong customer' }).expect(200);

    expect((await agent.post(`${url}/void`).send({ reason: 'Again please' })).status).toBe(409);
    expect((await agent.post(`${url}/issue`)).status).toBe(409);
    expect((await agent.delete(url)).status).toBe(409);
  });

  it('issuing after a void takes the next number; the void number is never reused', async () => {
    const first = await createIssued();
    await agent.post(`/api/invoices/${first._id}/void`).send({ reason: 'Wrong customer' });

    const second = await createIssued();
    expect(second.invoiceNumber).toBe(`INV-${YEAR}-0002`);
  });
});

describe('POST /api/invoices/:id/duplicate', () => {
  it('copies an issued invoice into a new draft dated today, with no number', async () => {
    const issued = await createIssued({
      issueDate: TODAY,
      reverseCharge: false,
      notes: 'Monthly retainer',
    });

    const res = await agent.post(`/api/invoices/${issued._id}/duplicate`);

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      status: 'draft',
      invoiceNumber: null,
      customerId,
      issueDate: `${TODAY}T00:00:00.000Z`,
      supplyDate: `${TODAY}T00:00:00.000Z`,
      notes: 'Monthly retainer',
      totals: issued.totals,
    });
    expect(res.body.data._id).not.toBe(issued._id);
    expect(res.body.data.lineItems).toEqual(issued.lineItems);
    expect(res.body.data).not.toHaveProperty('supplier');
    expect(res.body.data).not.toHaveProperty('issuedAt');
  });

  it('keeps the gap between issue and due date', async () => {
    const issueDate = new Date(`${TODAY}T00:00:00Z`);
    issueDate.setUTCDate(issueDate.getUTCDate() - 10);
    const dueDate = new Date(issueDate);
    dueDate.setUTCDate(dueDate.getUTCDate() + 30);
    const iso = (d) => d.toISOString().slice(0, 10);
    const source = await createDraft({
      issueDate: iso(issueDate),
      supplyDate: iso(issueDate),
      dueDate: iso(dueDate),
    });

    const { body } = await agent.post(`/api/invoices/${source._id}/duplicate`);

    const expectedDue = new Date(`${TODAY}T00:00:00Z`);
    expectedDue.setUTCDate(expectedDue.getUTCDate() + 30);
    expect(body.data.dueDate).toBe(expectedDue.toISOString());
  });

  it('duplicates void invoices too, and the copy can be issued with the next number', async () => {
    const issued = await createIssued();
    await agent.post(`/api/invoices/${issued._id}/void`).send({ reason: 'Wrong quantity' });

    const { body } = await agent.post(`/api/invoices/${issued._id}/duplicate`).expect(201);
    const reissued = await agent.post(`/api/invoices/${body.data._id}/issue`);

    expect(reissued.body.data.invoiceNumber).toBe(`INV-${YEAR}-0002`);
  });

  it('returns 404 for an unknown invoice', async () => {
    expect((await agent.post('/api/invoices/675a1c2e9f1b2a0012ab34cd/duplicate')).status).toBe(404);
  });
});

describe('a draft issued while another request is editing or deleting it', () => {
  it('rejects the stale edit and keeps the issued invoice unchanged', async () => {
    const draft = await createDraft();
    const stale = await findInvoiceOr404(draft._id);
    await agent.post(`/api/invoices/${draft._id}/issue`).expect(200);

    const edit = {
      customerId,
      issueDate: TODAY,
      supplyDate: TODAY,
      notes: 'changed',
      lineItems: stale.lineItems.map((line) => line.toObject()),
    };
    await expect(saveDraft(edit, { existing: stale })).rejects.toMatchObject({
      name: 'VersionError',
    });

    const stored = await Invoice.findById(draft._id);
    expect(stored.status).toBe('issued');
    expect(stored.notes).toBeUndefined();
    expect(stored.totals.grandTotalFils).toBe(102499);
  });

  it('rejects the stale delete with 409 and keeps the number', async () => {
    const draft = await createDraft();
    const stale = await findInvoiceOr404(draft._id);
    await agent.post(`/api/invoices/${draft._id}/issue`).expect(200);

    await expect(deleteDraft(stale)).rejects.toMatchObject({ status: 409, code: 'INVALID_STATE' });
    expect(await Invoice.findById(draft._id)).toMatchObject({ invoiceNumber: `INV-${YEAR}-0001` });
  });
});
