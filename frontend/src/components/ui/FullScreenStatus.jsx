import Button from './Button.jsx';
import Logo from './Logo.jsx';
import { Spinner } from './icons.jsx';

/** Layar penuh untuk pemeriksaan sesi (loading) atau gagal terhubung ke server (error + coba lagi). */
export default function FullScreenStatus({ loading = false, message, onRetry }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 px-6 text-center">
      <Logo className="h-14 w-14" />
      {loading ? (
        <p role="status" className="flex items-center gap-2 text-slate-700">
          <Spinner className="h-5 w-5 text-emerald-700" />
          <span>{message ?? 'Memuat...'}</span>
        </p>
      ) : (
        <>
          <p role="alert" className="max-w-sm text-slate-800">
            {message}
          </p>
          {onRetry && <Button onClick={onRetry}>Coba lagi</Button>}
        </>
      )}
    </div>
  );
}
