import mongoose from 'mongoose';
import { Counter } from '../src/models/index.js';
import { invoiceCounterId } from '../src/models/Counter.js';

const COUNTER_ID = invoiceCounterId(2026);

const nextSeq = (session) =>
  Counter.findOneAndUpdate(
    { _id: COUNTER_ID },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: 'after', session },
  );

const incrementInTransaction = async () => {
  const session = await mongoose.startSession();
  try {
    let seq;
    await session.withTransaction(async () => {
      seq = (await nextSeq(session)).seq;
    });
    return seq;
  } finally {
    await session.endSession();
  }
};

describe('Counter with transactions', () => {
  it('commits an atomic $inc inside a transaction', async () => {
    expect(await incrementInTransaction()).toBe(1);
    expect(await incrementInTransaction()).toBe(2);

    const counter = await Counter.findById(COUNTER_ID).lean();
    expect(counter).toEqual({ _id: COUNTER_ID, seq: 2 });
  });

  it('rolls the counter back when the transaction aborts', async () => {
    await incrementInTransaction();

    const session = await mongoose.startSession();
    await expect(
      session.withTransaction(async () => {
        const { seq } = await nextSeq(session);
        expect(seq).toBe(2);
        throw new Error('issue failed after taking a number');
      }),
    ).rejects.toThrow('issue failed');
    await session.endSession();

    expect((await Counter.findById(COUNTER_ID)).seq).toBe(1);
    expect(await incrementInTransaction()).toBe(2);
  });

  it('hands out unique, gap-free numbers under concurrency', async () => {
    const seqs = await Promise.all(Array.from({ length: 10 }, incrementInTransaction));

    expect([...seqs].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect((await Counter.findById(COUNTER_ID)).seq).toBe(10);
  });

  it('keeps a separate counter per year', async () => {
    await incrementInTransaction();
    await Counter.findOneAndUpdate(
      { _id: invoiceCounterId(2027) },
      { $inc: { seq: 1 } },
      { upsert: true },
    );

    expect((await Counter.findById(COUNTER_ID)).seq).toBe(1);
    expect((await Counter.findById(invoiceCounterId(2027))).seq).toBe(1);
  });
});
