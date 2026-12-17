import { Link } from 'react-router-dom';
import Alert from '../ui/Alert.jsx';

const linkClass =
  'inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-700 px-5 font-semibold text-white hover:bg-emerald-800';

/**
 * Arahan untuk membuat dompet/kategori lebih dulu. Dipakai di Dasbor dan di dalam modal transaksi.
 * onNavigate (opsional) dipanggil saat tautan diklik, mis. untuk menutup modal.
 */
export default function SetupNotice({ needWallet, needCategory, onNavigate, className = '' }) {
  const parts = [needWallet && 'dompet', needCategory && 'kategori'].filter(Boolean);
  if (parts.length === 0) return null;

  return (
    <div className={className}>
      <Alert variant="info">
        Sebelum mencatat transaksi, Anda perlu membuat {parts.join(' dan ')} terlebih dahulu.
      </Alert>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        {needWallet && (
          <Link to="/dompet" onClick={onNavigate} data-autofocus className={linkClass}>
            Buat dompet dulu
          </Link>
        )}
        {needCategory && (
          <Link to="/kategori" onClick={onNavigate} data-autofocus={needWallet ? undefined : true} className={linkClass}>
            Buat kategori dulu
          </Link>
        )}
      </div>
    </div>
  );
}
