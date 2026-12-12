import { todayInUae } from '@uae-vat-invoice/shared';
import { loginAgent } from './helpers.js';

export const TODAY = todayInUae();
export const YEAR = TODAY.slice(0, 4);

export const PROFILE = {
  legalName: 'Acme Trading LLC',
  address: { line1: 'Office 101, Bay Square', city: 'Dubai', emirate: 'Dubai' },
  trn: '100000000000003',
  bankName: 'Emirates NBD',
  iban: 'AE070331234567890123456',
};

export const CUSTOMER = {
  name: 'Client FZ LLC',
  address: { line1: 'Unit 4', city: 'Sharjah', emirate: 'Sharjah' },
  isVatRegistered: true,
  trn: '100000000000004',
};

// The spec's worked example: grand total AED 1,024.99, VAT AED 25.00.
export const WORKED_EXAMPLE_LINES = [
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

/** Logs in, saves a complete profile and one VAT-registered customer. */
export async function setupInvoicing() {
  const agent = await loginAgent();
  await agent.put('/api/business').send(PROFILE).expect(200);
  const { body } = await agent.post('/api/customers').send(CUSTOMER).expect(201);
  const customerId = body.data._id;

  const createDraft = async (overrides = {}) => {
    const res = await agent.post('/api/invoices').send({
      customerId,
      issueDate: TODAY,
      supplyDate: TODAY,
      lineItems: WORKED_EXAMPLE_LINES,
      ...overrides,
    });
    if (res.status !== 201) throw new Error(`Draft not created: ${JSON.stringify(res.body)}`);
    return res.body.data;
  };

  const createIssued = async (overrides) => {
    const draft = await createDraft(overrides);
    const res = await agent.post(`/api/invoices/${draft._id}/issue`);
    if (res.status !== 200) throw new Error(`Not issued: ${JSON.stringify(res.body)}`);
    return res.body.data;
  };

  return { agent, customerId, createDraft, createIssued };
}

/** Supertest parser that keeps a binary body (such as a PDF) as a Buffer. */
export const binaryParser = (res, callback) => {
  const chunks = [];
  res.on('data', (chunk) => chunks.push(chunk));
  res.on('end', () => callback(null, Buffer.concat(chunks)));
};

export const streamToBuffer = (stream) =>
  new Promise((resolve, reject) => {
    const chunks = [];
    stream.on('data', (chunk) => chunks.push(chunk));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
  });

/**
 * The text drawn in an uncompressed PDFKit file. PDFKit writes each text run as hex strings in
 * a TJ array (split for kerning), so each array is decoded and joined back into one string.
 */
export function pdfText(buffer) {
  const source = buffer.toString('latin1');
  return [...source.matchAll(/\[(.*?)\] TJ/g)]
    .map(([, run]) =>
      [...run.matchAll(/<([0-9a-f]*)>/g)]
        .map(([, hex]) => Buffer.from(hex, 'hex').toString('latin1'))
        .join(''),
    )
    .join('\n')
    .replaceAll(' ', ' ');
}

export const pdfPageCount = (buffer) =>
  buffer.toString('latin1').match(/\/Type \/Page\b(?!s)/g)?.length ?? 0;
