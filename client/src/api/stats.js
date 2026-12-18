import { api } from './client.js';

/**
 * Returns { month, issuedCount, totalBilledFils, vatChargedFils, draftCount, previous, trend,
 * statusCounts, vatByCategory, topCustomers, recentInvoices }.
 */
export const fetchSummary = async (month) => {
  const { data } = await api.get('/stats/summary', { params: { month } });
  return data.data;
};
