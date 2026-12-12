/** 100000000000003 -> "100-0000-0000-0003", for reading only; the stored value stays digits. */
export const formatTrn = (digits = '') =>
  [digits.slice(0, 3), digits.slice(3, 7), digits.slice(7, 11), digits.slice(11, 15)]
    .filter(Boolean)
    .join('-');

export const PROFILE_FIELD_LABELS = {
  legalName: 'legal name',
  'address.line1': 'address line 1',
  'address.city': 'city',
  'address.emirate': 'emirate',
  trn: 'TRN',
};
