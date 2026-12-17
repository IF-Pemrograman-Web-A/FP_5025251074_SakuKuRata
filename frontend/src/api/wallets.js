import { api } from '../lib/api.js';

export const walletsApi = {
  /** -> { wallets: [...], total_balance } */
  list: (signal) => api.get('/wallets', { signal }),
  create: (body) => api.post('/wallets', body).then((data) => data.wallet),
  update: (id, body) => api.put(`/wallets/${id}`, body).then((data) => data.wallet),
  remove: (id) => api.delete(`/wallets/${id}`),
};
