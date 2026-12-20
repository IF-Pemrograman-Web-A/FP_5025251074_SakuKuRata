import { useEffect, useRef } from 'react';
import { useOffline } from './useOffline.js';

/** Memanggil fungsi-fungsi muat ulang saat koneksi kembali (offline -> online) agar data tidak basi. */
export function useReloadOnReconnect(...reloaders) {
  const { isOffline } = useOffline();
  const wasOffline = useRef(isOffline);
  const latest = useRef(reloaders);

  useEffect(() => {
    latest.current = reloaders;
  });

  useEffect(() => {
    if (wasOffline.current && !isOffline) latest.current.forEach((reload) => reload());
    wasOffline.current = isOffline;
  }, [isOffline]);
}
