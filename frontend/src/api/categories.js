import { api } from '../lib/api.js';

export const categoriesApi = {
  /** type opsional: 'income' | 'expense' */
  list: (signal, type) =>
    api.get(`/categories${type ? `?type=${encodeURIComponent(type)}` : ''}`, { signal }).then((data) => data.categories),
  create: (body) => api.post('/categories', body).then((data) => data.category),
  update: (id, body) => api.put(`/categories/${id}`, body).then((data) => data.category),
  remove: (id) => api.delete(`/categories/${id}`),
};
