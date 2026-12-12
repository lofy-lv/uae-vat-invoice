import { parseDecimalParts } from '../money.js';

export const MAX_QUANTITY = 1_000_000;
const MAX_QUANTITY_MILLI = MAX_QUANTITY * 1000;

/** Like toMilli, but returns null instead of throwing. */
export function parseMilli(input) {
  const parts = parseDecimalParts(input, 3);
  if (!parts || parts.whole.length > 7) return null;

  const milli = Number(parts.whole || '0') * 1000 + Number(parts.fraction);
  return milli > 0 && milli <= MAX_QUANTITY_MILLI ? milli : null;
}

/** 1.5 or "1.5" -> 1500 thousandths. Throws RangeError unless 0 < qty <= max, 3 decimals. */
export function toMilli(input) {
  const milli = parseMilli(input);
  if (milli === null) throw new RangeError(`Invalid quantity: ${JSON.stringify(input)}`);
  return milli;
}

export const isValidQuantity = (input) => parseMilli(input) !== null;
