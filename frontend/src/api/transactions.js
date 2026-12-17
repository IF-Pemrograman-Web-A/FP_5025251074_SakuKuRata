import { api } from '../lib/api.js';

function toQuery(params = {}) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

export const transactionsApi = {
  /** params: wallet_id, category_id, type, from, to, page, per_page -> { transactions, pagination } */
  list: (params, signal) => api.get(`/transactions${toQuery(params)}`, { signal }),
  create: (body) => api.post('/transactions', body).then((data) => data.transaction),
  update: (id, body) => api.put(`/transactions/${id}`, body).then((data) => data.transaction),
  remove: (id) => api.delete(`/transactions/${id}`),
};
