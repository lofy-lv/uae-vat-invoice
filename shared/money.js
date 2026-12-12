import { CURRENCY } from './constants.js';

// AED 100,000,000. Keeps every product and sum in the engine far below 2^53, so plain
// numbers stay exact.
export const MAX_MONEY_FILS = 10_000_000_000;

// Digits with optional comma grouping ("1,250" but not "1,25"), then an optional fraction.
const DECIMAL_REGEX = /^(\d{1,3}(?:,\d{3})+|\d*)(?:\.(\d*))?$/;

/**
 * Splits a non-negative decimal written as a string or number into whole and fraction
 * digits without ever doing float maths. Returns null for anything else.
 */
export function parseDecimalParts(input, maxDecimals) {
  let text;
  if (typeof input === 'number') {
    if (!Number.isFinite(input) || input < 0) return null;
    text = String(input);
  } else if (typeof input === 'string') {
    text = input.trim();
  } else {
    return null;
  }

  const match = DECIMAL_REGEX.exec(text);
  if (!match || !/\d/.test(text)) return null;

  const whole = match[1].replaceAll(',', '').replace(/^0+/, '');
  const fraction = match[2] ?? '';
  if (fraction.length > maxDecimals) return null;

  return { whole, fraction: fraction.padEnd(maxDecimals, '0') };
}

const toSafeBigInt = (value, name) => {
  if (typeof value === 'bigint') return value;
  if (!Number.isSafeInteger(value)) throw new RangeError(`${name} must be a whole number`);
  return BigInt(value);
};

/** a / b rounded half up, exactly, for whole numbers a >= 0 and b > 0. */
export function divRound(a, b) {
  const numerator = toSafeBigInt(a, 'a');
  const divisor = toSafeBigInt(b, 'b');
  if (numerator < 0n) throw new RangeError('a must not be negative');
  if (divisor <= 0n) throw new RangeError('b must be greater than 0');

  const result = (2n * numerator + divisor) / (2n * divisor);
  if (result > BigInt(Number.MAX_SAFE_INTEGER)) throw new RangeError('Result is too large');
  return Number(result);
}

/** Like toFils, but returns null instead of throwing. */
export function parseFils(input) {
  const parts = parseDecimalParts(input, 2);
  // 9 whole digits is the most MAX_MONEY_FILS allows; checking first avoids huge numbers.
  if (!parts || parts.whole.length > 9) return null;

  const fils = Number(parts.whole || '0') * 100 + Number(parts.fraction);
  return fils <= MAX_MONEY_FILS ? fils : null;
}

/** "1,250.5" or 1250.5 -> 125050. Throws RangeError for negatives, >2 decimals or text. */
export function toFils(input) {
  const fils = parseFils(input);
  if (fils === null) {
    throw new RangeError(`Invalid amount: ${JSON.stringify(input)}`);
  }
  return fils;
}

export const isValidMoney = (input) => parseFils(input) !== null;

const assertFils = (fils) => {
  if (!Number.isSafeInteger(fils) || fils < 0) {
    throw new RangeError(`Expected a whole, non-negative number of fils, got ${fils}`);
  }
};

/** 102499 -> "1024.99": the decimal string the API and form inputs use. */
export function fromFils(fils) {
  assertFils(fils);
  return `${Math.floor(fils / 100)}.${String(fils % 100).padStart(2, '0')}`;
}

const aedFormatter = new Intl.NumberFormat('en-AE', { style: 'currency', currency: CURRENCY });

/** 102499 -> "AED 1,024.99" (the space is a non-breaking space). */
export function formatAED(fils) {
  assertFils(fils);
  return aedFormatter.format(fils / 100);
}

const amountFormatter = new Intl.NumberFormat('en-AE', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 102499 -> "1,024.99": for tables whose header already says the currency. */
export function formatAmount(fils) {
  assertFils(fils);
  return amountFormatter.format(fils / 100);
}
