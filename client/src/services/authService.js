import { apiFetch } from './api';

export const authService = {
  login: (credentials) => apiFetch('/auth/login', { method: 'POST', body: credentials }),
  register: (payload) => apiFetch('/auth/register', { method: 'POST', body: payload }),
  me: () => apiFetch('/auth/me'),
  updateProfile: (payload) => apiFetch('/auth/profile', { method: 'PUT', body: payload }),
  changePassword: (payload) => apiFetch('/auth/password', { method: 'PUT', body: payload }),
  forgotPassword: (email) =>
    apiFetch('/auth/forgot-password', { method: 'POST', body: { email } }),
  resetPassword: (payload) => apiFetch('/auth/reset-password', { method: 'POST', body: payload }),
  getClassGroups: () => apiFetch('/auth/class-groups'),
};
