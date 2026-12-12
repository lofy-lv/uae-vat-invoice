import { MongoMemoryReplSet } from 'mongodb-memory-server';

// Transactions need a replica set; a single-node set is enough and starts fast.
export default async function setup({ provide }) {
  const replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, storageEngine: 'wiredTiger' },
  });
  provide('mongoUri', replSet.getUri());

  return async () => {
    await replSet.stop();
  };
}
