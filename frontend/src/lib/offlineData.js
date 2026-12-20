// Mengambil data dari API sambil menyimpan salinan terakhir di IndexedDB (per user),
// dan memakai salinan itu bila server tidak terjangkau (gagal terhubung).
import { categoriesApi } from '../api/categories.js';
import { summaryApi } from '../api/summary.js';
import { walletsApi } from '../api/wallets.js';
import { cacheGet, cachePut } from './offlineDb.js';

const isNetworkError = (err) => err?.name === 'ApiError' && err.status === 0;

async function withCache(userId, key, load) {
  try {
    const data = await load();
    if (userId) cachePut(userId, key, data); // tanpa await: tidak menunda tampilan
    return data;
  } catch (err) {
    if (userId && isNetworkError(err)) {
      const hit = await cacheGet(userId, key);
      if (hit) return hit.data;
    }
    throw err;
  }
}

/**
 * Ringkasan Dasbor. Salinan hanya disimpan untuk tampilan tanpa filter (params kosong), dan dipecah
 * menjadi 'summary' + 'transactions'. Saat offline yang dikembalikan selalu salinan tanpa filter itu.
 */
export async function fetchSummaryCached(userId, params, signal) {
  const cacheable = Object.keys(params).length === 0;
  try {
    const data = await summaryApi.get(params, signal);
    if (userId && cacheable) {
      const { recent_transactions: recent, ...rest } = data;
      cachePut(userId, 'summary', rest);
      cachePut(userId, 'transactions', recent);
    }
    return data;
  } catch (err) {
    if (userId && isNetworkError(err)) {
      const [summary, transactions] = await Promise.all([cacheGet(userId, 'summary'), cacheGet(userId, 'transactions')]);
      if (summary) return { ...summary.data, recent_transactions: transactions?.data ?? [] };
    }
    throw err;
  }
}

export const fetchWalletsCached = (userId, signal) => withCache(userId, 'wallets', () => walletsApi.list(signal));
export const fetchCategoriesCached = (userId, signal) => withCache(userId, 'categories', () => categoriesApi.list(signal));

/** Waktu (ISO) salinan ringkasan terakhir tersimpan, atau null. */
export async function loadSavedAt(userId) {
  const hit = userId ? await cacheGet(userId, 'summary') : null;
  return hit?.saved_at ?? null;
}
