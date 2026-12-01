import { api } from './client';

export const authApi = {
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data)
};

export const scanApi = {
  create: (payload) => api.post('/scans', payload).then((r) => r.data),
  getById: (id) => api.get(`/scans/${id}`).then((r) => r.data),
  recent: () => api.get('/scans/recent').then((r) => r.data),
  list: (params) => api.get('/scans', { params }).then((r) => r.data),
  compare: (a, b) => api.get('/scans/compare', { params: { a, b } }).then((r) => r.data),
  pdfUrl: (id) => `${api.defaults.baseURL}/scans/${id}/report.pdf`,
  jsonUrl: (id) => `${api.defaults.baseURL}/scans/${id}/report.json`
};

export const batchApi = {
  list: () => api.get('/batches').then((r) => r.data),
  getById: (id) => api.get(`/batches/${id}`).then((r) => r.data),
  uploadCsv: (formData) =>
    api.post('/batches', formData, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data)
};

export const labelApi = {
  queue: () => api.get('/labels/queue').then((r) => r.data),
  stats: () => api.get('/labels/stats').then((r) => r.data),
  submit: (payload) => api.post('/labels', payload).then((r) => r.data)
};

export async function downloadBlob(path, filename) {
  const res = await api.get(path, { responseType: 'blob' });
  const blobUrl = window.URL.createObjectURL(res.data);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
}

export const modelApi = {
  list: () => api.get('/models').then((r) => r.data),
  compare: () => api.get('/models/compare').then((r) => r.data),
  train: (payload) => api.post('/models/train', payload).then((r) => r.data),
  exportDataset: () => downloadBlob('/datasets/export', 'headerguard-dataset.csv')
};
