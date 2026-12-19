import {
  BUSINESS_DETAILS_FIELDS,
  businessDetailsSchema,
  businessProfileSchema,
  DEFAULT_LOGO_SIZE,
  getMissingProfileFields,
  INVOICE_SETTINGS_FIELDS,
  invoiceSettingsSchema,
  isProfileComplete,
  logoSizeOf,
} from './business.js';

const fieldsWithErrors = (result) => result.error.issues.map((i) => i.path.join('.')).sort();

const validProfile = {
  legalName: 'Acme Trading LLC',
  tradeName: 'Acme',
  address: {
    line1: 'Office 101, Bay Square',
    line2: 'Business Bay',
    city: 'Dubai',
    emirate: 'Dubai',
  },
  trn: '100 0000 0000 0003',
  email: 'Billing@Acme.ae',
  phone: '+971 50 123 4567',
  bankName: 'Emirates NBD',
  iban: 'ae07 0331 2345 6789 0123 456',
  invoicePrefix: 'ACME',
  defaultNotes: 'Thank you for your business.',
  paymentTerms: 'Payment within 30 days',
};

describe('businessProfileSchema', () => {
  it('accepts and normalises a complete profile', () => {
    expect(businessProfileSchema.parse(validProfile)).toEqual({
      ...validProfile,
      address: { ...validProfile.address, country: 'AE' },
      trn: '100000000000003',
      email: 'billing@acme.ae',
      phone: '+971501234567',
      iban: 'AE070331234567890123456',
    });
  });

  it('accepts a partial profile, so the owner can save and finish later', () => {
    expect(businessProfileSchema.parse({ legalName: 'Acme' })).toEqual({
      legalName: 'Acme',
      invoicePrefix: 'INV',
    });
  });

  it('treats empty strings from the form as not set', () => {
    expect(
      businessProfileSchema.parse({
        legalName: 'Acme',
        tradeName: '',
        trn: '',
        email: '  ',
        iban: '',
        invoicePrefix: '',
        address: { line1: '', city: 'Dubai', emirate: '' },
      }),
    ).toEqual({
      legalName: 'Acme',
      invoicePrefix: 'INV',
      address: { city: 'Dubai', country: 'AE' },
    });
  });

  it('rejects bad formats', () => {
    const result = businessProfileSchema.safeParse({
      trn: '12345',
      email: 'not-an-email',
      phone: '0501234567',
      iban: 'GB0012345678901234567890',
      invoicePrefix: 'inv1',
      address: { line1: 'Street', city: 'Dubai', emirate: 'Muscat', country: 'OM' },
    });

    expect(fieldsWithErrors(result)).toEqual(
      [
        'address.country',
        'address.emirate',
        'email',
        'iban',
        'invoicePrefix',
        'phone',
        'trn',
      ].sort(),
    );
  });

  it('rejects unknown keys at the top level and in the address', () => {
    expect(businessProfileSchema.safeParse({ ...validProfile, isComplete: true }).success).toBe(
      false,
    );
    expect(
      businessProfileSchema.safeParse({ address: { ...validProfile.address, zip: '00000' } })
        .success,
    ).toBe(false);
  });

  it('rejects MongoDB operators', () => {
    expect(businessProfileSchema.safeParse({ legalName: { $gt: '' } }).success).toBe(false);
  });

  it('limits text lengths', () => {
    expect(businessProfileSchema.safeParse({ legalName: 'x'.repeat(201) }).success).toBe(false);
    expect(businessProfileSchema.safeParse({ defaultNotes: 'x'.repeat(1001) }).success).toBe(false);
  });
});

describe('isProfileComplete', () => {
  const complete = businessProfileSchema.parse(validProfile);

  it('is true when legal name, address line 1, city, emirate and TRN exist', () => {
    expect(isProfileComplete(complete)).toBe(true);
    expect(getMissingProfileFields(complete)).toEqual([]);
  });

  it('lists what is missing', () => {
    expect(getMissingProfileFields({})).toEqual([
      'legalName',
      'address.line1',
      'address.city',
      'address.emirate',
      'trn',
    ]);
    expect(isProfileComplete(null)).toBe(false);
    expect(
      getMissingProfileFields({ ...complete, address: { ...complete.address, emirate: '' } }),
    ).toEqual(['address.emirate']);
  });

  it('does not count blank or invalid values', () => {
    expect(getMissingProfileFields({ ...complete, legalName: '   ' })).toEqual(['legalName']);
    expect(getMissingProfileFields({ ...complete, trn: '123' })).toEqual(['trn']);
  });
});

describe('section schemas', () => {
  it('split the profile fields between the two Settings sections', () => {
    expect(BUSINESS_DETAILS_FIELDS).toEqual([
      'legalName',
      'tradeName',
      'address',
      'trn',
      'email',
      'phone',
      'bankName',
      'iban',
    ]);
    expect(INVOICE_SETTINGS_FIELDS).toEqual([
      'invoicePrefix',
      'defaultNotes',
      'paymentTerms',
      'logoSize',
    ]);
  });

  it('validate only their own fields', () => {
    expect(businessDetailsSchema.safeParse({ trn: '12345678901234' }).success).toBe(false);
    expect(businessDetailsSchema.safeParse({ invoicePrefix: 'INV' }).success).toBe(false);
    expect(invoiceSettingsSchema.parse({ invoicePrefix: 'acme' })).toEqual({
      invoicePrefix: 'ACME',
    });
    expect(invoiceSettingsSchema.safeParse({ legalName: 'Acme' }).success).toBe(false);
  });
});

describe('logo size', () => {
  it.each(['small', 'medium', 'large'])('accepts %s', (logoSize) => {
    expect(invoiceSettingsSchema.parse({ logoSize })).toEqual({ invoicePrefix: 'INV', logoSize });
  });

  it('is left out when blank, so the default applies when drawing', () => {
    expect(invoiceSettingsSchema.parse({ logoSize: '' })).toEqual({ invoicePrefix: 'INV' });
  });

  it('rejects any other value', () => {
    const result = invoiceSettingsSchema.safeParse({ logoSize: 'huge' });
    expect(result.error.issues[0].message).toBe('Choose a small, medium or large logo');
  });

  it('falls back to the default for missing or unknown values', () => {
    expect(logoSizeOf('large')).toBe('large');
    expect(logoSizeOf(undefined)).toBe(DEFAULT_LOGO_SIZE);
    expect(logoSizeOf('huge')).toBe('medium');
  });
});
