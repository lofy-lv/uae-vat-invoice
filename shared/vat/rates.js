import { VAT_RATES } from '../constants.js';

export const RATE_LABELS = { SR: 'Standard 5%', ZR: 'Zero 0%', EX: 'Exempt' };

export function getRatePercent(code) {
  if (!Object.hasOwn(VAT_RATES, code)) throw new RangeError(`Unknown VAT rate code: ${code}`);
  return VAT_RATES[code];
}
