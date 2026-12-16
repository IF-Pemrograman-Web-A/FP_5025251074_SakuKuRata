import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import FullScreenStatus from '../ui/FullScreenStatus.jsx';

/** Halaman utama hanya untuk yang sudah login; yang belum diarahkan ke /login. */
export default function ProtectedRoute() {
  const { status, error, retry } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <FullScreenStatus loading message="Memeriksa sesi login..." />;
  if (status === 'error') return <FullScreenStatus message={error} onRetry={retry} />;
  if (status === 'unauthenticated') return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}
