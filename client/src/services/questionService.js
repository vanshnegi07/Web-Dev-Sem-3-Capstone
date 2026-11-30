import { apiFetch } from './api';

export const questionService = {
  list: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.set(k, v);
      }
    });
    const query = qs.toString();
    return apiFetch(`/questions${query ? `?${query}` : ''}`);
  },
  getOne: (id) => apiFetch(`/questions/${id}`),
  create: (payload) => apiFetch('/questions', { method: 'POST', body: payload }),
  update: (id, payload) => apiFetch(`/questions/${id}`, { method: 'PUT', body: payload }),
  remove: (id) => apiFetch(`/questions/${id}`, { method: 'DELETE' }),
};
