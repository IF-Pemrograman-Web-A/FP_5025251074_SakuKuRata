import { useCallback, useEffect, useState } from 'react';

/**
 * Memuat data dari API dan menyimpan statusnya.
 *  status: 'loading' | 'ready' | 'error'
 *  reload(): muat ulang diam-diam (daftar tetap tampil, dipakai setelah tambah/ubah/hapus)
 *  retry(): muat ulang dengan tampilan loading (dipakai tombol "Coba lagi")
 * `fetcher(signal)` harus berupa fungsi yang stabil (didefinisikan di luar komponen).
 */
export function useApiResource(fetcher) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });

  const load = useCallback(
    async ({ signal, silent = false } = {}) => {
      if (!silent) {
        setState((s) => (s.status === 'loading' && !s.error ? s : { ...s, status: 'loading', error: null }));
      }
      try {
        const data = await fetcher(signal);
        setState({ status: 'ready', data, error: null });
        return true;
      } catch (err) {
        if (err?.name === 'AbortError') return false;
        setState((s) => ({ status: 'error', data: s.data, error: err.message || 'Gagal memuat data.' }));
        return false;
      }
    },
    [fetcher],
  );

  useEffect(() => {
    const controller = new AbortController();
    load({ signal: controller.signal });
    return () => controller.abort();
  }, [load]);

  const reload = useCallback(() => load({ silent: true }), [load]);
  const retry = useCallback(() => load(), [load]);

  return { ...state, reload, retry };
}
