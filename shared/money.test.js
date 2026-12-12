import {
  divRound,
  formatAED,
  formatAmount,
  fromFils,
  isValidMoney,
  MAX_MONEY_FILS,
  toFils,
} from './money.js';

const plain = (text) => text.replace(/\s/g, ' ');

describe('divRound', () => {
  it('rounds half up', () => {
    expect(divRound(149985, 10)).toBe(14999);
    expect(divRound(74995, 100)).toBe(750);
    expect(divRound(74994, 100)).toBe(750);
    expect(divRound(74949, 100)).toBe(749);
    expect(divRound(5, 10)).toBe(1);
    expect(divRound(4, 10)).toBe(0);
  });

  it('handles exact division and zero', () => {
    expect(divRound(1000, 10)).toBe(100);
    expect(divRound(0, 7)).toBe(0);
  });

  it('stays exact for large values where floating point would drift', () => {
    expect(divRound(9_007_199_254_740_991, 2)).toBe(4_503_599_627_370_496);
  });

  it('accepts BigInt inputs and returns a number', () => {
    expect(divRound(10_000_000_000_000_000n, 1000n)).toBe(10_000_000_000_000);
  });

  it('refuses results too large to be an exact number', () => {
    expect(() => divRound(10n ** 30n, 1n)).toThrow(RangeError);
  });

  it('rejects negatives, fractions and a zero divisor', () => {
    expect(() => divRound(-1, 2)).toThrow(RangeError);
    expect(() => divRound(1.5, 2)).toThrow(RangeError);
    expect(() => divRound(1, 0)).toThrow(RangeError);
  });
});

describe('toFils', () => {
  it.each([
    ['120.00', 12000],
    ['120', 12000],
    ['99.99', 9999],
    ['1,250.5', 125050],
    ['1,250,000.05', 125000005],
    ['0', 0],
    ['0.5', 50],
    ['.5', 50],
    ['  42.10 ', 4210],
    ['007', 700],
    [99.99, 9999],
    [120, 12000],
    [0.1, 10],
  ])('converts %j to %i fils', (input, expected) => {
    expect(toFils(input)).toBe(expected);
  });

  it.each([
    ['-1'],
    [-5],
    ['1.234'],
    ['12abc'],
    ['abc'],
    ['1e3'],
    [''],
    ['  '],
    ['.'],
    ['1,25.00'],
    ['12,50'],
    ['AED 10'],
    [Number.NaN],
    [Infinity],
    [0.1 + 0.2],
    [null],
    [undefined],
    [{ $gt: '' }],
  ])('rejects %j', (input) => {
    expect(() => toFils(input)).toThrow(RangeError);
    expect(isValidMoney(input)).toBe(false);
  });

  it('rejects amounts above the maximum', () => {
    expect(toFils('100,000,000.00')).toBe(MAX_MONEY_FILS);
    expect(() => toFils('100,000,000.01')).toThrow(RangeError);
  });
});

describe('fromFils', () => {
  it.each([
    [102499, '1024.99'],
    [12000, '120.00'],
    [50, '0.50'],
    [5, '0.05'],
    [0, '0.00'],
  ])('turns %i fils into "%s"', (filsValue, expected) => {
    expect(fromFils(filsValue)).toBe(expected);
  });

  it('round-trips with toFils', () => {
    for (const value of [0, 1, 99, 100, 14999, 102499, MAX_MONEY_FILS]) {
      expect(toFils(fromFils(value))).toBe(value);
    }
  });

  it('rejects non-integer fils', () => {
    expect(() => fromFils(1.5)).toThrow(RangeError);
  });
});

describe('formatAED', () => {
  it('formats fils as AED with the en-AE locale', () => {
    expect(plain(formatAED(102499))).toBe('AED 1,024.99');
    expect(plain(formatAED(0))).toBe('AED 0.00');
    expect(plain(formatAED(5))).toBe('AED 0.05');
    expect(plain(formatAED(123456750))).toBe('AED 1,234,567.50');
  });
});

describe('formatAmount', () => {
  it('formats fils with separators and no currency', () => {
    expect(formatAmount(102499)).toBe('1,024.99');
    expect(formatAmount(0)).toBe('0.00');
    expect(formatAmount(123456750)).toBe('1,234,567.50');
  });
});
