import axios from 'axios';
import { queryClient } from '../lib/queryClient.js';
import { authKeys } from './queryKeys.js';

export const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// The auth endpoints handle their own 401s: a failed login is a form error, and /me
// answering 401 is how the app learns nobody is logged in.
const SELF_HANDLED = ['/auth/login', '/auth/me'];

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !SELF_HANDLED.includes(error.config?.url)) {
      // Marking the session as gone makes ProtectedRoute redirect to /login without a reload.
      queryClient.removeQueries();
      queryClient.setQueryData(authKeys.me, null);
    }
    return Promise.reject(error);
  },
);

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.error?.message) return error.response.data.error.message;
  if (error?.request && !error.response) return 'Cannot reach the server. Check your connection.';
  return fallback;
};
