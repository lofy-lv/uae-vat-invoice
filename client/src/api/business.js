import { api } from './client.js';

/** Returns { profile, isComplete, missingFields }. */
export const fetchBusiness = async () => {
  const { data } = await api.get('/business');
  return data.data;
};

/** Replaces the whole profile; returns the same shape as fetchBusiness. */
export const updateBusiness = async (profile) => {
  const { data } = await api.put('/business', profile);
  return data.data;
};

/** Uploads the prepared logo image; returns the same shape as fetchBusiness. */
export const uploadLogo = async (blob) => {
  const { data } = await api.put('/business/logo', blob, {
    headers: { 'Content-Type': blob.type },
  });
  return data.data;
};

/** Takes the logo off the profile; invoices already issued keep theirs. */
export const removeLogo = async () => {
  const { data } = await api.delete('/business/logo');
  return data.data;
};

export const logoUrl = (id) => `/api/business/logos/${id}`;
