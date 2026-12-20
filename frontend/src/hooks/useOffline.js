import { useContext } from 'react';
import { OfflineContext } from '../context/OfflineContext.js';

export function useOffline() {
  const ctx = useContext(OfflineContext);
  if (!ctx) throw new Error('useOffline harus dipakai di dalam <OfflineProvider>.');
  return ctx;
}
