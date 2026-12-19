import { businessInitial } from './format.js';

describe('businessInitial', () => {
  it('uses the trade name, then the legal name', () => {
    expect(businessInitial({ tradeName: 'brats', legalName: 'Acme LLC' })).toBe('B');
    expect(businessInitial({ legalName: 'acme LLC' })).toBe('A');
  });

  it('skips leading spaces and symbols', () => {
    expect(businessInitial({ legalName: '  "Al Noor" Trading' })).toBe('A');
    expect(businessInitial({ legalName: '#1 Supplies' })).toBe('1');
    expect(businessInitial({ legalName: 'شركة النور' })).toBe('ش');
  });

  it('is null when there is no usable name', () => {
    expect(businessInitial(undefined)).toBeNull();
    expect(businessInitial({})).toBeNull();
    expect(businessInitial({ legalName: '  ' })).toBeNull();
    expect(businessInitial({ legalName: '---' })).toBeNull();
  });
});
