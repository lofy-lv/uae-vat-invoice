import { CURRENCY, EMIRATES, VAT_RATES, VAT_RATE_CODES, INVOICE_STATUSES } from './index.js';

describe('shared constants', () => {
  it('uses AED as the only currency', () => {
    expect(CURRENCY).toBe('AED');
  });

  it('lists the seven emirates', () => {
    expect(EMIRATES).toHaveLength(7);
    expect(new Set(EMIRATES).size).toBe(7);
  });

  it('maps rate codes to percentages', () => {
    expect(VAT_RATES).toEqual({ SR: 5, ZR: 0, EX: 0 });
    expect(VAT_RATE_CODES).toEqual(['SR', 'ZR', 'EX']);
  });

  it('allows only draft, issued and void', () => {
    expect(INVOICE_STATUSES).toEqual(['draft', 'issued', 'void']);
  });
});
