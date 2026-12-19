import request from 'supertest';
import app from '../src/app.js';
import { BusinessProfile, Invoice, Logo } from '../src/models/index.js';
import { getPrintParties } from '../src/services/invoiceService.js';
import { readImageInfo } from '../src/services/logoService.js';
import { createInvoicePdf, WATERMARKS } from '../src/services/pdfService.js';
import { binaryParser, pdfText, setupInvoicing, streamToBuffer } from './invoiceFixtures.js';
import { makeJpeg, makePng } from './logoFixtures.js';

let agent;
let createDraft;
let createIssued;

beforeEach(async () => {
  ({ agent, createDraft, createIssued } = await setupInvoicing());
});

const upload = (body, type = 'image/png') =>
  agent.put('/api/business/logo').set('Content-Type', type).send(body);

const uploadPng = async (seed = 0) => {
  const res = await upload(makePng(40, 20, seed)).expect(200);
  return res.body.data.logo.id;
};

const hasImage = (pdf) => pdf.toString('latin1').includes('/Subtype /Image');
const titleSize = (pdf) => {
  const source = pdf.toString('latin1');
  // The first font size set on the page is the "Tax Invoice" title.
  return Number(source.match(/\/F\d+ (\d+(?:\.\d+)?) Tf/)[1]);
};

const renderPdf = async (id, options = {}) => {
  const invoice = await Invoice.findById(id);
  const parties = await getPrintParties(invoice);
  const logo = parties.supplier.logoId ? await Logo.findById(parties.supplier.logoId) : null;
  return streamToBuffer(
    createInvoicePdf(invoice, parties, { compress: false, logo: logo?.data, ...options }),
  );
};

const downloadPdf = (id) => agent.get(`/api/invoices/${id}/pdf`).buffer(true).parse(binaryParser);

describe('readImageInfo', () => {
  it('reads the type and size of a PNG and a JPEG', () => {
    expect(readImageInfo(makePng(640, 200))).toEqual({
      contentType: 'image/png',
      width: 640,
      height: 200,
    });
    expect(readImageInfo(makeJpeg(300, 120))).toEqual({
      contentType: 'image/jpeg',
      width: 300,
      height: 120,
    });
  });

  it('returns null for anything else', () => {
    expect(readImageInfo(Buffer.from('GIF89a\x01\x00\x01\x00'))).toBeNull();
    expect(readImageInfo(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'))).toBeNull();
    expect(readImageInfo(Buffer.from([0xff, 0xd8, 0x00, 0x00]))).toBeNull();
    expect(readImageInfo(Buffer.alloc(0))).toBeNull();
  });
});

describe('PUT /api/business/logo', () => {
  it('stores a PNG, sets it on the profile and serves it', async () => {
    const png = makePng(40, 20);
    const res = await upload(png);

    expect(res.status).toBe(200);
    expect(res.body.data.logo.id).toMatch(/^[a-f\d]{64}$/);
    expect(res.body.data.profile).not.toHaveProperty('logoId');

    const image = await agent
      .get(`/api/business/logos/${res.body.data.logo.id}`)
      .buffer(true)
      .parse(binaryParser);
    expect(image.status).toBe(200);
    expect(image.headers['content-type']).toBe('image/png');
    expect(image.headers['cache-control']).toBe('private, max-age=31536000, immutable');
    expect(image.body.equals(png)).toBe(true);
  });

  it('accepts a JPEG', async () => {
    const res = await upload(makeJpeg(300, 120), 'image/jpeg');
    expect(res.status).toBe(200);
    expect((await Logo.findById(res.body.data.logo.id)).contentType).toBe('image/jpeg');
  });

  it('rejects other file types, even when labelled as PNG', async () => {
    const svg = await upload('<svg xmlns="http://www.w3.org/2000/svg"/>', 'image/svg+xml');
    expect(svg.status).toBe(415);
    expect(svg.body.error).toMatchObject({
      code: 'UNSUPPORTED_MEDIA_TYPE',
      message: 'Use a PNG or JPEG image',
    });

    expect((await upload(Buffer.from('GIF89a\x01\x00\x01\x00'))).status).toBe(415);
    expect((await upload(Buffer.from('just some text'))).status).toBe(415);
    expect((await agent.put('/api/business/logo').send({ logo: 'x' })).status).toBe(415);
    expect(await Logo.countDocuments()).toBe(0);
  });

  it('rejects files over 300 KB', async () => {
    const big = Buffer.concat([makePng(1, 1), Buffer.alloc(300 * 1024)]);
    const res = await upload(big);
    expect(res.status).toBe(413);
    expect(res.body.error).toMatchObject({
      code: 'PAYLOAD_TOO_LARGE',
      message: 'The image must be 300 KB or smaller',
    });
  });

  it('rejects images over 2000 pixels on a side', async () => {
    const res = await upload(makePng(2001, 1));
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe('The image must be at most 2000 pixels on each side');
  });

  it('rejects a PNG that PDFKit cannot draw', async () => {
    const broken = makePng(4, 4);
    broken.fill(7, 41, 50); // corrupt the compressed pixel data
    const res = await upload(broken);
    expect(res.status).toBe(400);
    expect(res.body.error.message).toMatch(/can't be used/);
  });

  it('stores the same image once', async () => {
    const first = await uploadPng();
    const second = await uploadPng();
    expect(second).toBe(first);
    expect(await Logo.countDocuments()).toBe(1);
  });

  it('requires a session', async () => {
    const res = await request(app)
      .put('/api/business/logo')
      .set('Content-Type', 'image/png')
      .send(makePng(4, 4));
    expect(res.status).toBe(401);
  });
});

describe('keeping and removing the logo', () => {
  it('keeps the logo when the profile is saved', async () => {
    const id = await uploadPng();
    const res = await agent
      .put('/api/business')
      .send({ legalName: 'Renamed LLC', logoSize: 'large' })
      .expect(200);

    expect(res.body.data.logo).toEqual({ id });
    expect(res.body.data.profile.logoSize).toBe('large');
  });

  it('does not let the profile save set a logo', async () => {
    const res = await agent.put('/api/business').send({ logoId: 'a'.repeat(64) });
    expect(res.status).toBe(400);
  });

  it('removes the logo from the profile but keeps the stored image', async () => {
    const id = await uploadPng();
    const res = await agent.delete('/api/business/logo').expect(200);

    expect(res.body.data.logo).toBeNull();
    expect((await BusinessProfile.findOne()).logoId).toBeUndefined();
    expect(await Logo.findById(id)).not.toBeNull();
    expect((await agent.get(`/api/business/logos/${id}`)).status).toBe(200);
  });
});

describe('GET /api/business/logos/:id', () => {
  it('returns 404 for an unknown or malformed id', async () => {
    expect((await agent.get(`/api/business/logos/${'a'.repeat(64)}`)).status).toBe(404);
    expect((await agent.get('/api/business/logos/not-an-id')).status).toBe(404);
  });

  it('requires a session', async () => {
    const id = await uploadPng();
    expect((await request(app).get(`/api/business/logos/${id}`)).status).toBe(401);
  });
});

describe('logo on invoices', () => {
  it('freezes the logo and size on issue; drafts follow the current logo', async () => {
    const first = await uploadPng(1);
    await agent.put('/api/business').send({ ...(await currentProfile()), logoSize: 'small' });
    const issued = await createIssued();
    const draft = await createDraft();
    expect(issued.supplier).toMatchObject({ logoId: first, logoSize: 'small' });

    const second = await uploadPng(2);
    await agent.put('/api/business').send({ ...(await currentProfile()), logoSize: 'large' });

    const reloaded = await Invoice.findById(issued._id);
    expect(reloaded.supplier).toMatchObject({ logoId: first, logoSize: 'small' });
    const draftParties = await getPrintParties(await Invoice.findById(draft._id));
    expect(draftParties.supplier).toMatchObject({ logoId: second, logoSize: 'large' });

    await agent.delete('/api/business/logo').expect(200);
    expect((await Invoice.findById(issued._id)).supplier.logoId).toBe(first);
    const afterRemove = await getPrintParties(await Invoice.findById(draft._id));
    expect(afterRemove.supplier.logoId).toBeUndefined();
  });

  it('never adds a logo to an invoice issued before one existed', async () => {
    const issued = await createIssued();
    await uploadPng();

    expect((await Invoice.findById(issued._id)).supplier.logoId).toBeUndefined();
    const res = await downloadPdf(issued._id);
    expect(res.status).toBe(200);
    expect(hasImage(res.body)).toBe(false);
  });
});

describe('logo in the PDF', () => {
  it('keeps the header unchanged when there is no logo', async () => {
    const issued = await createIssued();
    const pdf = await renderPdf(issued._id);

    expect(hasImage(pdf)).toBe(false);
    expect(titleSize(pdf)).toBe(26);
    expect(pdfText(pdf)).toContain('Tax Invoice');
  });

  it.each([
    ['PNG', () => makePng(300, 100), 'image/png'],
    ['JPEG', () => makeJpeg(300, 100), 'image/jpeg'],
  ])('draws a %s logo above a smaller title', async (_name, make, type) => {
    await upload(make(), type).expect(200);
    const issued = await createIssued();

    const res = await downloadPdf(issued._id);
    expect(res.status).toBe(200);
    expect(hasImage(res.body)).toBe(true);
    expect(titleSize(await renderPdf(issued._id))).toBe(22);
  });

  it('still stamps a void invoice that has a logo', async () => {
    await uploadPng();
    const issued = await createIssued();
    await agent
      .post(`/api/invoices/${issued._id}/void`)
      .send({ reason: 'Raised in error' })
      .expect(200);

    const pdf = await renderPdf(issued._id);
    expect(hasImage(pdf)).toBe(true);
    expect(pdfText(pdf)).toContain(WATERMARKS.void);
  });

  it('prints without the logo when its stored image is missing', async () => {
    const id = await uploadPng();
    const issued = await createIssued();
    await Logo.deleteOne({ _id: id });

    const res = await downloadPdf(issued._id);
    expect(res.status).toBe(200);
    expect(res.body.subarray(0, 5).toString()).toBe('%PDF-');
    expect(hasImage(res.body)).toBe(false);
  });

  it('prints without the logo when the image cannot be opened', async () => {
    const issued = await createIssued();
    const onLogoError = vi.fn();

    const pdf = await renderPdf(issued._id, { logo: Buffer.from('not an image'), onLogoError });
    expect(onLogoError).toHaveBeenCalledOnce();
    expect(hasImage(pdf)).toBe(false);
    expect(titleSize(pdf)).toBe(26);
  });
});

async function currentProfile() {
  const { body } = await agent.get('/api/business');
  return body.data.profile;
}
