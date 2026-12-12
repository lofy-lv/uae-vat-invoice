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
