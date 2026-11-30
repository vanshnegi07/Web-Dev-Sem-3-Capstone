import { apiFetch } from './api';

export const adminService = {
  getSummary: () => apiFetch('/admin/summary'),
  listUsers: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.set(k, v);
      }
    });
    const query = qs.toString();
    return apiFetch(`/admin/users${query ? `?${query}` : ''}`);
  },
  updateUser: (id, payload) => apiFetch(`/admin/users/${id}`, { method: 'PATCH', body: payload }),
  listClassGroups: () => apiFetch('/admin/class-groups'),
  createClassGroup: (payload) => apiFetch('/admin/class-groups', { method: 'POST', body: payload }),
  deleteClassGroup: (id) => apiFetch(`/admin/class-groups/${id}`, { method: 'DELETE' }),
  listAuditLogs: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.set(k, v);
      }
    });
    const query = qs.toString();
    return apiFetch(`/admin/audit-logs${query ? `?${query}` : ''}`);
  },
};
