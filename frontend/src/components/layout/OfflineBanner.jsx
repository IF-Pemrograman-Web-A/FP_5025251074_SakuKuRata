import { useEffect, useState } from 'react';
import { loadSavedAt } from '../../lib/offlineData.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useOffline } from '../../hooks/useOffline.js';
import Alert from '../ui/Alert.jsx';
import { OfflineIcon } from '../ui/moreIcons.jsx';

const dateTime = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

/** Pemberitahuan global: sedang offline (data terakhir ditampilkan) atau sedang menyinkronkan antrean. */
export default function OfflineBanner() {
  const { user } = useAuth();
  const { isOffline, syncing, pendingCount } = useOffline();
  const [savedAt, setSavedAt] = useState(null);
  const userId = user?.id ?? null;

  useEffect(() => {
    let alive = true;
    if (isOffline && userId) loadSavedAt(userId).then((value) => alive && setSavedAt(value));
    return () => {
      alive = false;
    };
  }, [isOffline, userId]);

  if (!isOffline && !syncing) return null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-4">
      {isOffline ? (
        <Alert variant="warning" icon={OfflineIcon}>
          <p>
            <strong>Anda sedang offline.</strong> Menampilkan data terakhir
            {savedAt ? ` (tersimpan ${dateTime.format(new Date(savedAt))})` : ''}.
          </p>
          <p className="mt-1">
            Anda tetap bisa menambah transaksi tanpa foto struk; transaksi akan dikirim otomatis saat online. Filter, ubah,
            hapus, dan foto struk membutuhkan internet.
            {pendingCount > 0 ? ` ${pendingCount} transaksi menunggu sinkron.` : ''}
          </p>
        </Alert>
      ) : (
        <Alert variant="info">Menyinkronkan {pendingCount > 0 ? `${pendingCount} ` : ''}transaksi offline ke server...</Alert>
      )}
    </div>
  );
}
