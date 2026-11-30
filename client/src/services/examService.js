import { apiFetch } from './api';

export const examService = {
  listPublic: () => apiFetch('/exams/public'),
  list: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.set(k, v);
      }
    });
    const query = qs.toString();
    return apiFetch(`/exams${query ? `?${query}` : ''}`);
  },
  getOne: (id) => apiFetch(`/exams/${id}`),
  create: (payload) => apiFetch('/exams', { method: 'POST', body: payload }),
  update: (id, payload) => apiFetch(`/exams/${id}`, { method: 'PUT', body: payload }),
  updateStatus: (id, status) =>
    apiFetch(`/exams/${id}/status`, { method: 'PATCH', body: { status } }),
  remove: (id) => apiFetch(`/exams/${id}`, { method: 'DELETE' }),
};
