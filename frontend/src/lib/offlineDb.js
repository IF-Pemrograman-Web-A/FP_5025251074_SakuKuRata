// Penyimpanan lokal di IndexedDB (lewat pustaka idb), semuanya per user:
//   meta  : profil sesi terakhir (agar aplikasi tetap terbuka saat offline)
//   cache : data terakhir (ringkasan, transaksi, dompet, kategori) dengan kunci "userId:nama"
//   queue : antrean transaksi yang dibuat saat offline (kunci = client_uuid)
// Semua fungsi aman dipanggil walau IndexedDB tidak tersedia/gagal: hasilnya null/false/[].
import { deleteDB, openDB } from 'idb';

const DB_NAME = 'sakukurata';
const STORES = ['meta', 'cache', 'queue'];
let dbPromise = null;

export function isOfflineStorageAvailable() {
  return typeof indexedDB !== 'undefined';
}

function getDb() {
  if (!isOfflineStorageAvailable()) return Promise.resolve(null);
  dbPromise ??= openDB(DB_NAME, 1, {
    upgrade(db) {
      db.createObjectStore('meta');
      db.createObjectStore('cache', { keyPath: 'id' }).createIndex('by_user', 'user_id');
      db.createObjectStore('queue', { keyPath: 'client_uuid' }).createIndex('by_user', 'user_id');
    },
  }).catch(() => null);
  return dbPromise;
}

async function run(work, fallback) {
  try {
    const db = await getDb();
    if (!db) return fallback;
    return await work(db);
  } catch {
    return fallback;
  }
}

/* ---------- sesi (profil terakhir) ---------- */
export const saveSession = (user) =>
  run(async (db) => (await db.put('meta', { user, saved_at: new Date().toISOString() }, 'session'), true), false);
export const loadSession = () => run((db) => db.get('meta', 'session').then((v) => v ?? null), null);

/* ---------- cache data terakhir ---------- */
export const cachePut = (userId, key, data) =>
  run(
    async (db) => (await db.put('cache', { id: `${userId}:${key}`, user_id: userId, key, data, saved_at: new Date().toISOString() }), true),
    false,
  );
export const cacheGet = (userId, key) => run((db) => db.get('cache', `${userId}:${key}`).then((v) => v ?? null), null);

/* ---------- antrean transaksi offline ---------- */
/** @returns {Promise<boolean>} true jika tersimpan */
export const queueAdd = (item) => run(async (db) => (await db.put('queue', item), true), false);
export const queueRemove = (clientUuid) => run(async (db) => (await db.delete('queue', clientUuid), true), false);
export const queueList = (userId) =>
  run(async (db) => {
    const rows = await db.getAllFromIndex('queue', 'by_user', userId);
    return rows.sort((a, b) => a.created_at.localeCompare(b.created_at));
  }, []);
export const queueUpdate = (clientUuid, patch) =>
  run(async (db) => {
    const current = await db.get('queue', clientUuid);
    if (!current) return false;
    await db.put('queue', { ...current, ...patch });
    return true;
  }, false);

/** Hapus SEMUA data lokal (semua user). Dipakai saat logout dan saat sesi berakhir (401). */
export async function clearAllLocalData() {
  const cleared = await run(async (db) => {
    const tx = db.transaction(STORES, 'readwrite');
    await Promise.all([...STORES.map((name) => tx.objectStore(name).clear()), tx.done]);
    return true;
  }, false);
  if (cleared || !isOfflineStorageAvailable()) return true;
  // Cadangan: hapus seluruh database bila pembersihan biasa gagal
  try {
    dbPromise = null;
    await deleteDB(DB_NAME);
    return true;
  } catch {
    return false;
  }
}
