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
