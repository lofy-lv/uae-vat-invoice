import { calculateInvoice, calculateLine } from './calculateInvoice.js';
import { getRatePercent, RATE_LABELS } from './rates.js';
import { MAX_MONEY_FILS } from '../money.js';

const line = (overrides = {}) => ({
  description: 'Item',
  quantity: 1,
  unitPriceFils: 10000,
  discountFils: 0,
  vatRateCode: 'SR',
  ...overrides,
});

// The worked example from the spec: the fixture every other part of the app is checked against.
const workedExample = [
  line({ description: 'Web design hours', quantity: 3, unitPriceFils: 12000, discountFils: 1000 }),
  line({ description: 'Hosting setup', quantity: 1.5, unitPriceFils: 9999 }),
  line({ description: 'Export service', quantity: 1, unitPriceFils: 50000, vatRateCode: 'ZR' }),
];

describe('rates', () => {
  it('maps SR to 5% and ZR / EX to 0%', () => {
    expect(getRatePercent('SR')).toBe(5);
    expect(getRatePercent('ZR')).toBe(0);
    expect(getRatePercent('EX')).toBe(0);
    expect(RATE_LABELS).toEqual({ SR: 'Standard 5%', ZR: 'Zero 0%', EX: 'Exempt' });
  });

  it('rejects unknown codes', () => {
    expect(() => getRatePercent('XX')).toThrow(RangeError);
    expect(() => getRatePercent('toString')).toThrow(RangeError);
  });
});

describe('calculateInvoice: worked example', () => {
  const result = calculateInvoice({ lineItems: workedExample });

  it('gives grand total 102499 fils and VAT 2500 fils', () => {
    expect(result.totals.grandTotalFils).toBe(102499);
    expect(result.totals.vatFils).toBe(2500);
  });

  it('gives every invoice total', () => {
    expect(result.totals).toEqual({
      subtotalFils: 100999,
      discountFils: 1000,
      taxableFils: 99999,
      vatFils: 2500,
      grandTotalFils: 102499,
    });
  });

  it('calculates each line', () => {
    expect(
      result.lineItems.map(({ grossFils, netFils, vatFils, totalFils, vatRatePercent }) => ({
        grossFils,
        netFils,
        vatFils,
        totalFils,
        vatRatePercent,
      })),
    ).toEqual([
      { grossFils: 36000, netFils: 35000, vatFils: 1750, totalFils: 36750, vatRatePercent: 5 },
      { grossFils: 14999, netFils: 14999, vatFils: 750, totalFils: 15749, vatRatePercent: 5 },
      { grossFils: 50000, netFils: 50000, vatFils: 0, totalFils: 50000, vatRatePercent: 0 },
    ]);
  });

  it('keeps the input fields on each line', () => {
    expect(result.lineItems[0]).toMatchObject({
      description: 'Web design hours',
      quantity: 3,
      unitPriceFils: 12000,
      discountFils: 1000,
      vatRateCode: 'SR',
    });
  });

  it('breaks VAT down by rate', () => {
    expect(result.vatBreakdown).toEqual([
      { rateCode: 'SR', taxableFils: 49999, vatFils: 2500 },
      { rateCode: 'ZR', taxableFils: 50000, vatFils: 0 },
    ]);
  });

  it('does not change its input', () => {
    expect(workedExample[0]).not.toHaveProperty('netFils');
  });
});

describe('calculateLine', () => {
  it('rounds 1.5 x AED 99.99 to 14999 fils and its VAT to 750 fils', () => {
    expect(calculateLine(line({ quantity: 1.5, unitPriceFils: 9999 }))).toMatchObject({
      grossFils: 14999,
      netFils: 14999,
      vatFils: 750,
      totalFils: 15749,
    });
  });

  it('accepts a discount equal to the gross, giving a zero line', () => {
    expect(
      calculateLine(line({ quantity: 2, unitPriceFils: 5000, discountFils: 10000 })),
    ).toMatchObject({ grossFils: 10000, netFils: 0, vatFils: 0, totalFils: 0 });
  });

  it('rejects a discount above the gross', () => {
    expect(() =>
      calculateLine(line({ quantity: 2, unitPriceFils: 5000, discountFils: 10001 })),
    ).toThrow(RangeError);
  });

  it('treats a missing discount as zero', () => {
    const noDiscount = { quantity: 1, unitPriceFils: 10000, vatRateCode: 'SR' };
    expect(calculateLine(noDiscount)).toMatchObject({ discountFils: 0, netFils: 10000 });
  });

  it('handles a zero price', () => {
    expect(calculateLine(line({ unitPriceFils: 0 }))).toMatchObject({ totalFils: 0 });
  });

  it('rejects non-integer money and bad quantities', () => {
    expect(() => calculateLine(line({ unitPriceFils: 99.5 }))).toThrow(RangeError);
    expect(() => calculateLine(line({ discountFils: -1 }))).toThrow(RangeError);
    expect(() => calculateLine(line({ quantity: 0 }))).toThrow(RangeError);
    expect(() => calculateLine(line({ quantity: 1.0005 }))).toThrow(RangeError);
    expect(() => calculateLine(line({ vatRateCode: 'VAT' }))).toThrow(RangeError);
  });

  it('stays exact up to the largest allowed line, and rejects anything larger', () => {
    const largest = calculateLine(line({ quantity: 10_000, unitPriceFils: 1_000_000 }));
    expect(largest.grossFils).toBe(MAX_MONEY_FILS);
    expect(largest.totalFils).toBe(10_500_000_000);

    expect(() => calculateLine(line({ quantity: 10_000, unitPriceFils: 1_000_001 }))).toThrow(
      RangeError,
    );
    expect(() =>
      calculateLine(line({ quantity: 1_000_000, unitPriceFils: MAX_MONEY_FILS })),
    ).toThrow(RangeError);
  });
});

describe('calculateInvoice: other cases', () => {
  it('handles an all zero-rated invoice', () => {
    const result = calculateInvoice({
      lineItems: [
        line({ vatRateCode: 'ZR', unitPriceFils: 20000 }),
        line({ vatRateCode: 'ZR', quantity: 2, unitPriceFils: 5000 }),
      ],
    });

    expect(result.totals).toEqual({
      subtotalFils: 30000,
      discountFils: 0,
      taxableFils: 30000,
      vatFils: 0,
      grandTotalFils: 30000,
    });
    expect(result.vatBreakdown).toEqual([{ rateCode: 'ZR', taxableFils: 30000, vatFils: 0 }]);
  });

  it('keeps exempt supplies separate from zero-rated ones', () => {
    const result = calculateInvoice({
      lineItems: [line({ vatRateCode: 'EX' }), line({ vatRateCode: 'ZR' }), line()],
    });

    expect(result.vatBreakdown).toEqual([
      { rateCode: 'SR', taxableFils: 10000, vatFils: 500 },
      { rateCode: 'ZR', taxableFils: 10000, vatFils: 0 },
      { rateCode: 'EX', taxableFils: 10000, vatFils: 0 },
    ]);
  });

  it('sets VAT to 0 on every line under reverse charge, keeping the rate', () => {
    const result = calculateInvoice({ lineItems: workedExample, reverseCharge: true });

    expect(result.lineItems.map((l) => l.vatFils)).toEqual([0, 0, 0]);
    expect(result.lineItems[0].vatRatePercent).toBe(5);
    expect(result.totals).toEqual({
      subtotalFils: 100999,
      discountFils: 1000,
      taxableFils: 99999,
      vatFils: 0,
      grandTotalFils: 99999,
    });
    expect(result.vatBreakdown).toEqual([
      { rateCode: 'SR', taxableFils: 49999, vatFils: 0 },
      { rateCode: 'ZR', taxableFils: 50000, vatFils: 0 },
    ]);
  });

  it('rounds VAT per line, then sums (50 lines of AED 0.10)', () => {
    const result = calculateInvoice({
      lineItems: Array.from({ length: 50 }, () => line({ unitPriceFils: 10 })),
    });

    // 5% of 10 fils is 0.5, which rounds up to 1 fil on each line: 50 fils in all, not 25.
    expect(result.lineItems).toHaveLength(50);
    expect(result.totals.taxableFils).toBe(500);
    expect(result.totals.vatFils).toBe(50);
    expect(result.totals.grandTotalFils).toBe(550);
  });

  it('accepts 50 lines and rejects 0 or 51', () => {
    expect(() =>
      calculateInvoice({ lineItems: Array.from({ length: 50 }, () => line()) }),
    ).not.toThrow();
    expect(() => calculateInvoice({ lineItems: [] })).toThrow(RangeError);
    expect(() => calculateInvoice({ lineItems: Array.from({ length: 51 }, () => line()) })).toThrow(
      RangeError,
    );
  });

  it('ignores totals a caller tries to pass in', () => {
    const result = calculateInvoice({
      lineItems: [line({ netFils: 1, vatFils: 1, totalFils: 1 })],
      totals: { grandTotalFils: 1 },
    });

    expect(result.lineItems[0]).toMatchObject({ netFils: 10000, vatFils: 500, totalFils: 10500 });
    expect(result.totals.grandTotalFils).toBe(10500);
  });
});
