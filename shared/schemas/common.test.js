import { trnSchema } from './common.js';

describe('trnSchema', () => {
  it('accepts 15 digits', () => {
    expect(trnSchema.parse('100000000000003')).toBe('100000000000003');
  });

  it('strips spaces and the display dashes', () => {
    expect(trnSchema.parse(' 100 0000 0000 0003 ')).toBe('100000000000003');
    expect(trnSchema.parse('100-0000-0000-0003')).toBe('100000000000003');
  });

  it.each([['10000000000000'], ['1000000000000034'], ['10000000000000A'], [''], [100000000000003]])(
    'rejects %j',
    (input) => {
      const result = trnSchema.safeParse(input);
      expect(result.success).toBe(false);
    },
  );

  it('explains the rule', () => {
    expect(trnSchema.safeParse('123').error.issues[0].message).toBe(
      'TRN must be exactly 15 digits',
    );
  });
});
