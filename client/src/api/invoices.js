import { api } from './client.js';

export const fetchInvoice = async (id) => {
  const { data } = await api.get(`/invoices/${id}`);
  return data.data;
};

export const createInvoice = async (body) => {
  const { data } = await api.post('/invoices', body);
  return data.data;
};

export const updateInvoice = async ({ id, body }) => {
  const { data } = await api.put(`/invoices/${id}`, body);
  return data.data;
};

export const deleteInvoice = (id) => api.delete(`/invoices/${id}`);

export const issueInvoice = async (id) => {
  const { data } = await api.post(`/invoices/${id}/issue`);
  return data.data;
};

/** Returns { items, page, limit, total }. Empty filters are left out of the query string. */
export const fetchInvoices = async (filters) => {
  const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value));
  const { data } = await api.get('/invoices', { params });
  return data.data;
};

export const voidInvoice = async ({ id, reason }) => {
  const { data } = await api.post(`/invoices/${id}/void`, { reason });
  return data.data;
};

export const duplicateInvoice = async (id) => {
  const { data } = await api.post(`/invoices/${id}/duplicate`);
  return data.data;
};

/**
 * Fetches the PDF with the session cookie and saves it under the server's file name. Going
 * through axios (not a plain link) means a failure shows a toast instead of a broken download.
 */
export const downloadInvoicePdf = async (id) => {
  const response = await api.get(`/invoices/${id}/pdf`, { responseType: 'blob' });
  const disposition = response.headers['content-disposition'] ?? '';
  const fileName = /filename="([^"]+)"/.exec(disposition)?.[1] ?? 'invoice.pdf';

  const url = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
