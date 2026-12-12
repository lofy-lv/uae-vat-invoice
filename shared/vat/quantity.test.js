import { isValidQuantity, MAX_QUANTITY, toMilli } from './quantity.js';

describe('toMilli', () => {
  it.each([
    [3, 3000],
    [1.5, 1500],
    [0.001, 1],
    [0.125, 125],
    ['2', 2000],
    ['2.25', 2250],
    ['1,000', 1_000_000],
    [MAX_QUANTITY, MAX_QUANTITY * 1000],
  ])('turns %j into %i thousandths', (input, expected) => {
    expect(toMilli(input)).toBe(expected);
  });

  it.each([[0], ['0'], [-1], [1.2345], ['1.2345'], ['abc'], [''], [MAX_QUANTITY + 1], [null]])(
    'rejects %j',
    (input) => {
      expect(() => toMilli(input)).toThrow(RangeError);
      expect(isValidQuantity(input)).toBe(false);
    },
  );
});
