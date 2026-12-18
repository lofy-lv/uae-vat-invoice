import { api } from './client.js';

/** Returns { items, page, limit, total }. Empty search is left out of the query string. */
export const fetchCustomers = async ({ search, archived, page, limit }) => {
  const params = { page, archived };
  if (search) params.search = search;
  if (limit) params.limit = limit;
  const { data } = await api.get('/customers', { params });
  return data.data;
};

export const fetchCustomer = async (id) => {
  const { data } = await api.get(`/customers/${id}`);
  return data.data;
};

export const createCustomer = async (customer) => {
  const { data } = await api.post('/customers', customer);
  return data.data;
};

export const updateCustomer = async ({ id, customer }) => {
  const { data } = await api.put(`/customers/${id}`, customer);
  return data.data;
};

export const setCustomerArchived = async ({ id, isArchived }) => {
  const { data } = await api.patch(`/customers/${id}/archive`, { isArchived });
  return data.data;
};
