import { CURRENCY } from './index.js';

describe('shared package', () => {
  it('uses AED as the only currency', () => {
    expect(CURRENCY).toBe('AED');
  });
});
