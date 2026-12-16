import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import FullScreenStatus from '../ui/FullScreenStatus.jsx';

/** Login/register: kalau sudah login langsung masuk Dasbor (atau halaman yang tadi dituju), tanpa reload. */
export default function PublicOnlyRoute() {
  const { status, error, retry } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <FullScreenStatus loading message="Memeriksa sesi login..." />;
  if (status === 'error') return <FullScreenStatus message={error} onRetry={retry} />;
  if (status === 'authenticated') {
    const from = location.state?.from;
    const target = from ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}` : '/';
    return <Navigate to={target} replace />;
  }
  return <Outlet />;
}
