// Helper fetch tunggal untuk SEMUA request ke backend.
// - selalu mengirim cookie session (credentials: 'include')
// - body objek otomatis dikirim sebagai JSON; FormData dikirim apa adanya (upload struk nanti)
// - mengembalikan field `data` dari balasan { success, message, data }
// - melempar ApiError (message, status, errors per field) untuk semua kegagalan

const API_BASE = (import.meta.env.VITE_API_BASE || '/api').replace(/\/+$/, '');

export class ApiError extends Error {
  /**
   * @param {string} message pesan yang aman ditampilkan ke pengguna
   * @param {{status?: number, errors?: Record<string, string>}} [info] status 0 = gagal terhubung
   */
  constructor(message, { status = 0, errors = {} } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }

  get isNetworkError() {
    return this.status === 0;
  }
}

let unauthorizedHandler = null;

/** Dipanggil saat API membalas 401 (sesi habis). Mengembalikan fungsi untuk melepas handler. */
export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) unauthorizedHandler = null;
  };
}

function fallbackMessage(status) {
  if (status === 404) return 'Data yang diminta tidak ditemukan.';
  if (status >= 500) return 'Server sedang bermasalah. Coba lagi beberapa saat lagi.';
  return 'Terjadi kesalahan. Silakan coba lagi.';
}

/**
 * @param {string} path contoh: '/auth/me' (tanpa prefix /api)
 * @param {{method?: string, body?: any, signal?: AbortSignal, skipUnauthorized?: boolean}} [options]
 */
export async function request(path, { method = 'GET', body, signal, skipUnauthorized = false } = {}) {
  // X-Requested-With + JSON dibutuhkan CsrfMiddleware di backend untuk request pengubah data.
  const headers = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
  let payload;

  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  } else if (method !== 'GET') {
    headers['Content-Type'] = 'application/json';
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: payload,
      credentials: 'include',
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError('Tidak dapat terhubung ke server. Periksa koneksi internet Anda lalu coba lagi.');
  }

  let json = null;
  try {
    json = await response.json();
  } catch {
    // balasan bukan JSON (mis. proxy 502); ditangani di bawah
  }

  if (!response.ok || json?.success === false) {
    if (response.status === 401 && !skipUnauthorized) unauthorizedHandler?.();
    throw new ApiError(json?.message || fallbackMessage(response.status), {
      status: response.status,
      errors: json?.errors ?? {},
    });
  }
  if (json === null) {
    throw new ApiError('Balasan server tidak dapat dibaca.', { status: response.status });
  }
  return json.data;
}

export const api = {
  get: (path, options) => request(path, { ...options, method: 'GET' }),
  post: (path, body, options) => request(path, { ...options, method: 'POST', body }),
  put: (path, body, options) => request(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) => request(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => request(path, { ...options, method: 'DELETE' }),
};
