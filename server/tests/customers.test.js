import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { Customer, Invoice } from '../src/models/index.js';
import { loginAgent } from './helpers.js';

const customer = (overrides = {}) => ({
  name: 'Client FZ LLC',
  address: { line1: 'Unit 4, Block B', city: 'Sharjah', emirate: 'Sharjah' },
  ...overrides,
});

let agent;
beforeEach(async () => {
  agent = await loginAgent();
});

const create = (body) => agent.post('/api/customers').send(body);

const seed = (docs) =>
  Customer.insertMany(
    docs.map((doc) => ({ address: { line1: 'Street 1', city: 'Dubai' }, ...doc })),
  );

describe('POST /api/customers', () => {
  it('creates a customer with defaults', async () => {
    const res = await create(customer({ email: 'Accounts@Client.ae' }));

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      _id: expect.any(String),
      name: 'Client FZ LLC',
      email: 'accounts@client.ae',
      isVatRegistered: false,
      isArchived: false,
      address: { country: 'AE' },
    });
  });

  it('returns 400 for a VAT-registered customer without a TRN', async () => {
    const res = await create(customer({ isVatRegistered: true }));

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details).toEqual([
      { field: 'trn', message: 'TRN is required for a VAT-registered customer' },
    ]);
    expect(await Customer.countDocuments()).toBe(0);
  });

  it('saves a VAT-registered customer with a TRN', async () => {
    const res = await create(customer({ isVatRegistered: true, trn: '100-0000-0000-0004' }));

    expect(res.status).toBe(201);
    expect(res.body.data.trn).toBe('100000000000004');
  });

  it('rejects isArchived, unknown keys and operators', async () => {
    expect((await create(customer({ isArchived: true }))).status).toBe(400);
    expect((await create(customer({ name: { $gt: '' } }))).status).toBe(400);
  });

  it('requires a session', async () => {
    expect((await request(app).post('/api/customers').send(customer())).status).toBe(401);
  });
});

describe('GET /api/customers', () => {
  it('lists active customers by name, hiding archived ones by default', async () => {
    await seed([
      { name: 'zeta trading' },
      { name: 'Alpha LLC' },
      { name: 'Old Client', isArchived: true },
    ]);

    const res = await agent.get('/api/customers');

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ page: 1, limit: 20, total: 2 });
    expect(res.body.data.items.map((c) => c.name)).toEqual(['Alpha LLC', 'zeta trading']);
  });

  it('includes archived customers with ?archived=true', async () => {
    await seed([{ name: 'Alpha LLC' }, { name: 'Old Client', isArchived: true }]);

    const res = await agent.get('/api/customers?archived=true');

    expect(res.body.data.total).toBe(2);
    expect(res.body.data.items.find((c) => c.name === 'Old Client').isArchived).toBe(true);
  });

  it('searches names case-insensitively, treating regex characters literally', async () => {
    await seed([{ name: 'Acme (Dubai) LLC' }, { name: 'ACME Trading' }, { name: 'Beta' }]);

    const byName = await agent.get('/api/customers').query({ search: 'acme' });
    expect(byName.body.data.items.map((c) => c.name)).toEqual(['Acme (Dubai) LLC', 'ACME Trading']);

    const literal = await agent.get('/api/customers').query({ search: '(dubai)' });
    expect(literal.body.data.items.map((c) => c.name)).toEqual(['Acme (Dubai) LLC']);

    const wildcard = await agent.get('/api/customers').query({ search: '.*' });
    expect(wildcard.body.data.total).toBe(0);
  });

  it('finds a customer by exact TRN, with or without spaces', async () => {
    await seed([
      { name: 'Registered', isVatRegistered: true, trn: '100000000000004' },
      { name: 'Other', isVatRegistered: true, trn: '100000000000005' },
    ]);

    const res = await agent.get('/api/customers').query({ search: '100 0000 0000 0004' });
    expect(res.body.data.items.map((c) => c.name)).toEqual(['Registered']);
  });

  it('finds customers by part of a TRN, email or phone number', async () => {
    await seed([
      {
        name: 'Registered',
        isVatRegistered: true,
        trn: '100234567800003',
        email: 'accounts@registered.ae',
      },
      { name: 'Mobile', phone: '+971501565004' },
      { name: 'Other', email: 'hello@other.ae', phone: '+97143334444' },
    ]);
    const names = async (search) =>
      (await agent.get('/api/customers').query({ search })).body.data.items.map((c) => c.name);

    expect(await names('2345-678')).toEqual(['Registered']);
    expect(await names('ACCOUNTS@')).toEqual(['Registered']);
    expect(await names('registered.ae')).toEqual(['Registered']);
    expect(await names('+971 50 156 5004')).toEqual(['Mobile']);
    expect(await names('050 156 5004')).toEqual(['Mobile']);
    expect(await names('00971 4 333')).toEqual(['Other']);
    expect(await names('12')).toEqual([]);
  });

  it('does not treat words that contain digits as a TRN or phone search', async () => {
    await seed([
      { name: '7 Seas Trading' },
      { name: 'Number', isVatRegistered: true, trn: '100777000000003' },
    ]);

    const res = await agent.get('/api/customers').query({ search: '7 Seas' });
    expect(res.body.data.items.map((c) => c.name)).toEqual(['7 Seas Trading']);
  });

  it('paginates', async () => {
    await seed(
      Array.from({ length: 25 }, (_, i) => ({ name: `Customer ${String(i).padStart(2, '0')}` })),
    );

    const page2 = await agent.get('/api/customers').query({ page: 2, limit: 10 });

    expect(page2.body.data).toMatchObject({ page: 2, limit: 10, total: 25 });
    expect(page2.body.data.items.map((c) => c.name)).toEqual(
      Array.from({ length: 10 }, (_, i) => `Customer ${String(i + 10).padStart(2, '0')}`),
    );
  });

  it('counts each customer’s invoices', async () => {
    const [withInvoices] = await seed([{ name: 'Alpha' }, { name: 'Beta' }]);
    const draft = {
      customerId: withInvoices._id,
      createdBy: new mongoose.Types.ObjectId(),
      issueDate: new Date('2026-12-10'),
      supplyDate: new Date('2026-12-10'),
      lineItems: [
        {
          description: 'Item',
          quantity: 1,
          unitPriceFils: 100,
          vatRateCode: 'SR',
          vatRatePercent: 5,
          netFils: 100,
          vatFils: 5,
          totalFils: 105,
        },
      ],
    };
    await Invoice.create([draft, draft]);

    const res = await agent.get('/api/customers');
    expect(res.body.data.items.map((c) => [c.name, c.invoiceCount])).toEqual([
      ['Alpha', 2],
      ['Beta', 0],
    ]);
  });

  it('returns 400 for a bad query', async () => {
    const res = await agent.get('/api/customers').query({ page: 0 });
    expect(res.status).toBe(400);
    expect(res.body.error.details[0].field).toBe('page');

    expect((await agent.get('/api/customers').query({ limit: 500 })).status).toBe(400);
    expect((await agent.get('/api/customers?search[$gt]=')).status).toBe(400);
  });

  it('requires a session', async () => {
    expect((await request(app).get('/api/customers')).status).toBe(401);
  });
});

describe('GET /api/customers/:id', () => {
  it('returns the customer', async () => {
    const { body } = await create(customer());
    const res = await agent.get(`/api/customers/${body.data._id}`);

    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Client FZ LLC');
  });

  it('returns 404 for unknown or malformed ids', async () => {
    for (const id of ['675a1c2e9f1b2a0012ab34cd', 'not-an-id', 'abcdefghijkl']) {
      const res = await agent.get(`/api/customers/${id}`);
      expect(res.status).toBe(404);
      expect(res.body.error.code).toBe('NOT_FOUND');
    }
  });
});

describe('PUT /api/customers/:id', () => {
  it('replaces the customer’s details', async () => {
    const { body } = await create(customer({ email: 'old@client.ae', phone: '+971501234567' }));

    const res = await agent
      .put(`/api/customers/${body.data._id}`)
      .send(customer({ name: 'Client Renamed', isVatRegistered: true, trn: '100000000000004' }));

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ name: 'Client Renamed', trn: '100000000000004' });
    expect(res.body.data).not.toHaveProperty('email');
    expect(res.body.data).not.toHaveProperty('phone');
  });

  it('keeps the archived flag', async () => {
    const { body } = await create(customer());
    await agent.patch(`/api/customers/${body.data._id}/archive`).send({ isArchived: true });

    const res = await agent.put(`/api/customers/${body.data._id}`).send(customer());
    expect(res.body.data.isArchived).toBe(true);
  });

  it('validates the body and the id', async () => {
    const { body } = await create(customer());

    expect(
      (await agent.put(`/api/customers/${body.data._id}`).send(customer({ isVatRegistered: true })))
        .status,
    ).toBe(400);
    expect(
      (await agent.put('/api/customers/675a1c2e9f1b2a0012ab34cd').send(customer())).status,
    ).toBe(404);
  });
});

describe('PATCH /api/customers/:id/archive', () => {
  it('archives and restores', async () => {
    const { body } = await create(customer());
    const url = `/api/customers/${body.data._id}/archive`;

    const archived = await agent.patch(url).send({ isArchived: true });
    expect(archived.status).toBe(200);
    expect(archived.body.data.isArchived).toBe(true);
    expect((await agent.get('/api/customers')).body.data.total).toBe(0);

    const restored = await agent.patch(url).send({ isArchived: false });
    expect(restored.body.data.isArchived).toBe(false);
    expect((await agent.get('/api/customers')).body.data.total).toBe(1);
  });

  it('accepts only { isArchived: boolean }', async () => {
    const { body } = await create(customer());
    const url = `/api/customers/${body.data._id}/archive`;

    expect((await agent.patch(url).send({ isArchived: 'yes' })).status).toBe(400);
    expect((await agent.patch(url).send({ isArchived: true, name: 'x' })).status).toBe(400);
  });
});
