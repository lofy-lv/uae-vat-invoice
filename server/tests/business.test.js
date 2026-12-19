import request from 'supertest';
import app from '../src/app.js';
import { BusinessProfile } from '../src/models/index.js';
import { loginAgent } from './helpers.js';

const completeProfile = {
  legalName: 'Acme Trading LLC',
  tradeName: 'Acme',
  address: { line1: 'Office 101, Bay Square', city: 'Dubai', emirate: 'Dubai' },
  trn: '100 0000 0000 0003',
  email: 'Billing@Acme.ae',
  phone: '+971 50 123 4567',
  iban: 'AE07 0331 2345 6789 0123 456',
  invoicePrefix: 'acme',
  paymentTerms: 'Payment within 30 days',
};

let agent;
beforeEach(async () => {
  agent = await loginAgent();
});

describe('GET /api/business', () => {
  it('requires a session', async () => {
    expect((await request(app).get('/api/business')).status).toBe(401);
  });

  it('returns an empty, incomplete profile on first run', async () => {
    const res = await agent.get('/api/business');

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      profile: { address: { country: 'AE' }, invoicePrefix: 'INV' },
      logo: null,
      isComplete: false,
      missingFields: ['legalName', 'address.line1', 'address.city', 'address.emirate', 'trn'],
    });
  });
});

describe('PUT /api/business', () => {
  it('saves a complete profile, normalised, and reports it complete', async () => {
    const res = await agent.put('/api/business').send(completeProfile);

    expect(res.status).toBe(200);
    expect(res.body.data.isComplete).toBe(true);
    expect(res.body.data.missingFields).toEqual([]);
    expect(res.body.data.profile).toMatchObject({
      legalName: 'Acme Trading LLC',
      trn: '100000000000003',
      email: 'billing@acme.ae',
      phone: '+971501234567',
      iban: 'AE070331234567890123456',
      invoicePrefix: 'ACME',
      address: { line1: 'Office 101, Bay Square', city: 'Dubai', emirate: 'Dubai', country: 'AE' },
    });
    expect(res.body.data.profile).not.toHaveProperty('_id');
    expect(res.body.data.profile).not.toHaveProperty('singleton');

    const reloaded = await agent.get('/api/business');
    expect(reloaded.body.data).toEqual(res.body.data);
  });

  it('keeps exactly one profile document', async () => {
    await agent.put('/api/business').send(completeProfile);
    await agent.put('/api/business').send({ ...completeProfile, legalName: 'Acme Two LLC' });

    expect(await BusinessProfile.countDocuments()).toBe(1);
  });

  it('replaces the whole profile: fields left out are cleared', async () => {
    await agent.put('/api/business').send(completeProfile);
    const res = await agent.put('/api/business').send({ legalName: 'Acme Trading LLC' });

    expect(res.body.data.profile).toEqual({
      legalName: 'Acme Trading LLC',
      invoicePrefix: 'INV',
    });
    expect(res.body.data.isComplete).toBe(false);
  });

  it('accepts what GET returns, so the client can send it straight back', async () => {
    await agent.put('/api/business').send(completeProfile);
    const { profile } = (await agent.get('/api/business')).body.data;

    const res = await agent.put('/api/business').send(profile);
    expect(res.status).toBe(200);
    expect(res.body.data.profile).toEqual(profile);
  });

  it('returns 400 with field details for a 14-digit TRN', async () => {
    const res = await agent
      .put('/api/business')
      .send({ ...completeProfile, trn: '10000000000000' });

    expect(res.status).toBe(400);
    expect(res.body.error).toEqual({
      code: 'VALIDATION_ERROR',
      message: 'Some fields are invalid',
      details: [{ field: 'trn', message: 'TRN must be exactly 15 digits' }],
    });
  });

  it('rejects unknown keys and operators', async () => {
    expect((await agent.put('/api/business').send({ isComplete: true })).status).toBe(400);
    expect((await agent.put('/api/business').send({ legalName: { $gt: '' } })).status).toBe(400);
  });

  it('requires a session', async () => {
    expect((await request(app).put('/api/business').send(completeProfile)).status).toBe(401);
  });
});
