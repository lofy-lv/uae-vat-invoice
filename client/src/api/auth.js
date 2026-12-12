import { api } from './client.js';

export const fetchMe = async () => {
  try {
    const { data } = await api.get('/auth/me');
    return data.data;
  } catch (error) {
    if (error.response?.status === 401) return null;
    throw error;
  }
};

export const loginRequest = async (credentials) => {
  const { data } = await api.post('/auth/login', credentials);
  return data.data;
};

export const logoutRequest = () => api.post('/auth/logout');

export const changePasswordRequest = (body) => api.patch('/auth/password', body);
