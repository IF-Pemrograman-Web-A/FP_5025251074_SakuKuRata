import { api } from '../lib/api.js';

// Endpoint auth tidak memicu handler "sesi habis" (401 di sini berarti kredensial salah / belum login).
const quiet = { skipUnauthorized: true };

export const authApi = {
  me: (signal) => api.get('/auth/me', { ...quiet, signal }).then((data) => data.user),
  login: ({ email, password }) =>
    api.post('/auth/login', { email: email.trim(), password }, quiet).then((data) => data.user),
  register: ({ name, email, password }) =>
    api.post('/auth/register', { name: name.trim(), email: email.trim(), password }, quiet).then((data) => data.user),
  logout: () => api.post('/auth/logout', undefined, quiet),
};
