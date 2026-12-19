import { BUSINESS_PROFILE_FIELDS, getMissingProfileFields } from '@uae-vat-invoice/shared';
import { AppError } from '../middleware/errorHandler.js';
import { BusinessProfile } from '../models/index.js';
import { SINGLETON_KEY } from '../models/BusinessProfile.js';
import { findLogo, saveLogo } from '../services/logoService.js';

// Only the editable fields go in `profile`, so the client can send it straight back in a PUT.
// The logo sits beside it because only the logo routes may change it.
const toResponse = (doc) => {
  const json = doc.toJSON();
  const profile = Object.fromEntries(
    BUSINESS_PROFILE_FIELDS.filter((field) => json[field] !== undefined).map((field) => [
      field,
      json[field],
    ]),
  );
  const missingFields = getMissingProfileFields(profile);
  return {
    profile,
    logo: json.logoId ? { id: json.logoId } : null,
    isComplete: missingFields.length === 0,
    missingFields,
  };
};

export const getBusiness = async (_req, res) => {
  const doc = await BusinessProfile.getSingleton();
  res.json({ data: toResponse(doc) });
};

// PUT replaces the whole profile: a field left out of the body is cleared. The logo is kept,
// because the profile forms never send it.
export const updateBusiness = async (req, res) => {
  const doc = await BusinessProfile.getSingleton();
  const { logoId } = doc;
  doc.overwrite({ singleton: SINGLETON_KEY, ...req.body, ...(logoId && { logoId }) });
  await doc.save();
  res.json({ data: toResponse(doc) });
};

export const uploadLogo = async (req, res) => {
  const logoId = await saveLogo(req.body);
  const doc = await BusinessProfile.getSingleton();
  doc.logoId = logoId;
  await doc.save();
  res.json({ data: toResponse(doc) });
};

// The image itself stays stored: invoices issued with it still print it.
export const removeLogo = async (_req, res) => {
  const doc = await BusinessProfile.getSingleton();
  doc.logoId = undefined;
  await doc.save();
  res.json({ data: toResponse(doc) });
};

export const getLogo = async (req, res) => {
  const logo = await findLogo(req.params.id);
  if (!logo) throw new AppError(404, 'NOT_FOUND', 'Logo not found');
  res.set({
    'Content-Type': logo.contentType,
    // The id is the image's hash, so the bytes behind a URL can never change.
    'Cache-Control': 'private, max-age=31536000, immutable',
  });
  res.send(logo.data);
};
