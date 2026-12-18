import { api } from '../lib/api.js';
import { toQuery } from '../lib/query.js';

export const transactionsApi = {
  /** params: wallet_id, category_id, type, from, to, page, per_page -> { transactions, pagination } */
  list: (params, signal) => api.get(`/transactions${toQuery(params)}`, { signal }),
  create: (body) => api.post('/transactions', body).then((data) => data.transaction),
  update: (id, body) => api.put(`/transactions/${id}`, body).then((data) => data.transaction),
  remove: (id) => api.delete(`/transactions/${id}`),
};
