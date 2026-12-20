import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { transactionsApi } from '../api/transactions.js';
import { api, setConnectivityHandler } from '../lib/api.js';
import {
  isOfflineStorageAvailable,
  queueAdd,
  queueList,
  queueRemove,
  queueUpdate,
} from '../lib/offlineDb.js';
import { useAuth } from '../hooks/useAuth.js';
import { useToast } from '../hooks/useToast.js';
import { OfflineContext } from './OfflineContext.js';

const PROBE_MS = 10_000; // cek server tiap 10 detik selama offline
const RETRY_MS = 30_000; // coba sinkron lagi bila server bermasalah (5xx)

/** Pesan singkat alasan penolakan server untuk satu item antrean. */
function describeRejection(err) {
  const first = Object.values(err?.errors ?? {}).find((v) => typeof v === 'string');
  return first ?? err?.message ?? 'Ditolak oleh server.';
}

/**
 * Status koneksi + antrean transaksi offline (IndexedDB) + sinkronisasi otomatis.
 *  - offline = browser melaporkan offline ATAU request terakhir gagal terhubung ke server
 *  - antrean dikirim satu per satu begitu online; client_uuid yang sudah pernah masuk dibalas server
 *    dengan transaksi lama (tidak dobel); data yang ditolak (4xx) ditandai gagal dan bisa dibuang
 *  - gagal terhubung / 5xx: item tetap menunggu dan dicoba lagi; 401: ditangani AuthProvider
 */
export default function OfflineProvider({ children }) {
  const { user, offlineSession, refreshSession } = useAuth();
  const toast = useToast();
  const userId = user?.id ?? null;

  const [browserOnline, setBrowserOnline] = useState(() => typeof navigator === 'undefined' || navigator.onLine !== false);
  const [reachable, setReachable] = useState(true);
  const [queue, setQueue] = useState([]);
  const [syncing, setSyncing] = useState(false);
  const [syncVersion, setSyncVersion] = useState(0);
  const [retryTick, setRetryTick] = useState(0);
  const syncingRef = useRef(false);
  const retryTimer = useRef(null);

  const isOffline = !browserOnline || !reachable;
  const pendingCount = queue.filter((q) => q.status === 'pending').length;
  const failedCount = queue.filter((q) => q.status === 'failed').length;

  // Koneksi: laporan dari helper API + peristiwa online/offline browser
  useEffect(() => {
    const release = setConnectivityHandler((ok) => setReachable(ok));
    const goOnline = () => {
      setBrowserOnline(true);
      setReachable(true); // coba lagi; jika masih gagal, request berikutnya menandai offline lagi
    };
    const goOffline = () => setBrowserOnline(false);
    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      release();
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  // Muat antrean milik user yang sedang login
  useEffect(() => {
    let alive = true;
    if (!userId) {
      setQueue([]);
      return undefined;
    }
    queueList(userId).then((rows) => alive && setQueue(rows));
    return () => {
      alive = false;
    };
  }, [userId]);

  // Selama offline, cek berkala apakah server sudah terjangkau lagi
  useEffect(() => {
    if (!isOffline || !userId) return undefined;
    const timer = setInterval(() => {
      api.get('/health', { skipUnauthorized: true }).catch(() => {});
    }, PROBE_MS);
    return () => clearInterval(timer);
  }, [isOffline, userId]);

  // Sesi dipulihkan dari salinan lokal lalu internet kembali: pastikan sesi di server masih berlaku
  useEffect(() => {
    if (offlineSession && !isOffline) refreshSession();
  }, [offlineSession, isOffline, refreshSession]);

  const syncNow = useCallback(async () => {
    if (!userId || syncingRef.current) return;
    syncingRef.current = true;
    setSyncing(true);
    let synced = 0;
    let failed = 0;
    let stopped = false;
    try {
      const rows = await queueList(userId);
      for (const item of rows.filter((r) => r.status === 'pending')) {
        try {
          await transactionsApi.create({ ...item.payload, client_uuid: item.client_uuid });
          await queueRemove(item.client_uuid);
          synced += 1;
        } catch (err) {
          const status = err?.status ?? 0;
          if (err?.name === 'AbortError' || status === 0 || status === 401 || status >= 500) {
            stopped = true; // koneksi putus / sesi habis / server bermasalah: berhenti, item tetap menunggu
            break;
          }
          await queueUpdate(item.client_uuid, { status: 'failed', error: describeRejection(err) });
          failed += 1;
        }
      }
    } finally {
      syncingRef.current = false;
      setSyncing(false);
    }

    const rows = await queueList(userId);
    setQueue(rows);
    if (synced > 0 || failed > 0) setSyncVersion((v) => v + 1);
    if (synced > 0) toast.success(`${synced} transaksi offline berhasil disinkronkan.`);
    if (failed > 0) toast.error(`${failed} transaksi ditolak server dan ditandai gagal. Tinjau di Dasbor.`);
    if (stopped && rows.some((r) => r.status === 'pending')) {
      clearTimeout(retryTimer.current);
      retryTimer.current = setTimeout(() => setRetryTick((t) => t + 1), RETRY_MS);
    }
  }, [userId, toast]);

  // Kirim antrean begitu online dan ada yang menunggu
  useEffect(() => {
    if (userId && !isOffline && pendingCount > 0) syncNow();
  }, [userId, isOffline, pendingCount, retryTick, syncNow]);

  useEffect(() => () => clearTimeout(retryTimer.current), []);

  const enqueue = useCallback(async (item) => {
    const saved = await queueAdd(item);
    if (!saved) return false;
    setQueue((prev) => [...prev.filter((q) => q.client_uuid !== item.client_uuid), item]);
    return true;
  }, []);

  const discard = useCallback(async (clientUuid) => {
    await queueRemove(clientUuid);
    setQueue((prev) => prev.filter((q) => q.client_uuid !== clientUuid));
  }, []);

  const value = useMemo(
    () => ({
      isOffline,
      offlineSession,
      queue,
      pendingCount,
      failedCount,
      syncing,
      syncVersion,
      enqueue,
      discard,
      syncNow,
      storageAvailable: isOfflineStorageAvailable(),
    }),
    [isOffline, offlineSession, queue, pendingCount, failedCount, syncing, syncVersion, enqueue, discard, syncNow],
  );

  return <OfflineContext.Provider value={value}>{children}</OfflineContext.Provider>;
}
