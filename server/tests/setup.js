import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { inject } from 'vitest';
import * as models from '../src/models/index.js';

// Each test file gets its own database so files can run in parallel safely.
beforeAll(async () => {
  await mongoose.connect(inject('mongoUri'), { dbName: `test-${randomUUID()}` });
  // Build collections and indexes up front: unique indexes must exist before tests rely
  // on them, and creating a collection inside a transaction is best avoided.
  await Promise.all(Object.values(models).map((model) => model.init()));
});

afterEach(async () => {
  await Promise.all(Object.values(models).map((model) => model.deleteMany({})));
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});
