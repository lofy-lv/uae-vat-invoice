import { BUSINESS_PROFILE_FIELDS, getMissingProfileFields } from '@uae-vat-invoice/shared';
import { BusinessProfile } from '../models/index.js';
import { SINGLETON_KEY } from '../models/BusinessProfile.js';

// Only the editable fields go out, so the client can send `profile` straight back in a PUT.
const toResponse = (doc) => {
  const json = doc.toJSON();
  const profile = Object.fromEntries(
    BUSINESS_PROFILE_FIELDS.filter((field) => json[field] !== undefined).map((field) => [
      field,
      json[field],
    ]),
  );
  const missingFields = getMissingProfileFields(profile);
  return { profile, isComplete: missingFields.length === 0, missingFields };
};

export const getBusiness = async (_req, res) => {
  const doc = await BusinessProfile.getSingleton();
  res.json({ data: toResponse(doc) });
};

// PUT replaces the whole profile: a field left out of the body is cleared.
export const updateBusiness = async (req, res) => {
  const doc = await BusinessProfile.getSingleton();
  doc.overwrite({ singleton: SINGLETON_KEY, ...req.body });
  await doc.save();
  res.json({ data: toResponse(doc) });
};
