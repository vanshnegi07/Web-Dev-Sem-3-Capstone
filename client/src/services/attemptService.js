import { apiFetch, downloadProtectedFile } from './api';

export const attemptService = {
  startOrResume: (examId) => apiFetch(`/attempts/exams/${examId}/start`, { method: 'POST' }),
  getWorkspace: (attemptId) => apiFetch(`/attempts/${attemptId}/workspace`),
  saveAnswer: (attemptId, payload) =>
    apiFetch(`/attempts/${attemptId}/answer`, { method: 'PUT', body: payload }),
  submit: (attemptId, payload = {}) =>
    apiFetch(`/attempts/${attemptId}/submit`, { method: 'POST', body: payload }),
  getResult: (attemptId) => apiFetch(`/attempts/${attemptId}/result`),
  getEvaluationQueue: (params = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) qs.set(k, v);
    });
    const query = qs.toString();
    return apiFetch(`/attempts/evaluation/queue${query ? `?${query}` : ''}`);
  },
  getEvaluationDetail: (attemptId) => apiFetch(`/attempts/${attemptId}/evaluate`),
  submitEvaluation: (attemptId, grades) =>
    apiFetch(`/attempts/${attemptId}/evaluate`, { method: 'POST', body: { grades } }),
  getMyHistory: () => apiFetch('/reports/my-history'),
  getExamAnalytics: (examId) => apiFetch(`/reports/exams/${examId}/analytics`),
  downloadExamCsv: (examId, filename) =>
    downloadProtectedFile(`/reports/exams/${examId}/export.csv`, filename),
};
