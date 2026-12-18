import { useCallback, useEffect, useState } from 'react';

const INITIAL = { status: 'loading', data: null, error: null, errorStatus: null, errorFields: null };

/**
 * Memuat data dari API dan menyimpan statusnya.
 *  status: 'loading' | 'ready' | 'error'
 *  data lama DIPERTAHANKAN selama memuat ulang, sehingga halaman bisa tetap tampil (mis. saat filter berubah).
 *  error = pesan; errorStatus = status HTTP; errorFields = error per field dari server.
 *  reload(): muat ulang diam-diam (tanpa status 'loading', dipakai setelah tambah/ubah/hapus)
 *  retry(): muat ulang dengan status 'loading' (dipakai tombol "Coba lagi")
 * Saat `fetcher` berganti (mis. filter berubah), data dimuat ulang otomatis dan request lama dibatalkan.
 * `fetcher(signal)` harus stabil antar-render selama parameternya sama (useCallback / fungsi di luar komponen).
 */
export function useApiResource(fetcher) {
  const [state, setState] = useState(INITIAL);

  const load = useCallback(
    async ({ signal, silent = false } = {}) => {
      if (!silent) {
        setState((s) =>
          s.status === 'loading' && !s.error ? s : { ...s, status: 'loading', error: null, errorStatus: null, errorFields: null },
        );
      }
      try {
        const data = await fetcher(signal);
        setState({ status: 'ready', data, error: null, errorStatus: null, errorFields: null });
        return true;
      } catch (err) {
        if (err?.name === 'AbortError') return false;
        setState((s) => ({
          status: 'error',
          data: s.data,
          error: err.message || 'Gagal memuat data.',
          errorStatus: err.status ?? null,
          errorFields: err.errors ?? null,
        }));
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
