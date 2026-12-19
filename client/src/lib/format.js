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

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "2026-12-16" or an ISO date-time at UTC midnight -> "16 Dec 2026". */
export const formatDate = (value) => (value ? dateFormatter.format(new Date(value)) : '—');

const dateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Asia/Dubai',
});

/** A timestamp in UAE time, e.g. "12 Dec 2026, 14:05". */
export const formatDateTime = (value) => (value ? dateTimeFormatter.format(new Date(value)) : '—');

/** A MongoDB ObjectId starts with the second it was created, so no extra field is needed. */
export const createdAtFromId = (id) => new Date(Number.parseInt(String(id).slice(0, 8), 16) * 1000);

const monthFormatter = new Intl.DateTimeFormat('en-GB', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

/** "2026-12" -> "December 2026". */
export const formatMonth = (month) => monthFormatter.format(new Date(`${month}-01T00:00:00Z`));

/** 0.734 -> "73%". */
export const formatPercent = (share) => `${Math.round(share * 100)}%`;

/**
 * The first letter or digit of the business name, for the logo placeholder; null when the
 * profile has no name yet.
 */
export const businessInitial = (profile) => {
  const name = profile?.tradeName || profile?.legalName || '';
  return name.match(/[\p{L}\p{N}]/u)?.[0].toUpperCase() ?? null;
};
