import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import { DashboardIcon, LogoutIcon, TagIcon, WalletIcon } from '../ui/icons.jsx';
import Logo from '../ui/Logo.jsx';

const NAV_ITEMS = [
  { to: '/', label: 'Dasbor', icon: DashboardIcon, end: true },
  { to: '/dompet', label: 'Dompet', icon: WalletIcon },
  { to: '/kategori', label: 'Kategori', icon: TagIcon },
];

const desktopLink = ({ isActive }) =>
  `rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors ${
    isActive ? 'bg-emerald-100 text-emerald-900' : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-900'
  }`;

const mobileLink = ({ isActive }) =>
  `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-xs font-semibold transition-colors ${
    isActive ? 'text-emerald-800' : 'text-slate-600 hover:text-emerald-800'
  }`;

/** Kerangka halaman utama: skip link, header + tombol keluar, menu (atas di desktop, bawah di HP). */
export default function AppLayout() {
  const { user, logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  async function handleLogout() {
    setLoggingOut(true);
    setLogoutError('');
    try {
      await logout(); // sukses: ProtectedRoute otomatis mengarahkan ke /login
    } catch (err) {
      setLogoutError(err.message || 'Gagal keluar. Silakan coba lagi.');
      setLoggingOut(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#konten-utama"
        className="sr-only z-50 rounded-xl bg-emerald-800 px-4 py-2.5 font-semibold text-white focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Lewati ke konten utama
      </a>

      <header className="sticky top-0 z-30 border-b border-emerald-100 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4">
          <Link to="/" className="flex items-center gap-2.5 rounded-xl" aria-label="SakuKuRata, ke Dasbor">
            <Logo />
            <span className="text-lg font-bold tracking-tight text-emerald-900">SakuKuRata</span>
          </Link>

          <nav aria-label="Menu utama" className="ml-4 hidden items-center gap-1 md:flex">
            {NAV_ITEMS.map(({ to, label, end }) => (
              <NavLink key={to} to={to} end={end} className={desktopLink}>
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <p className="hidden max-w-48 truncate text-sm text-slate-700 sm:block">
              Halo, <span className="font-semibold">{user?.name}</span>
            </p>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleLogout}
              loading={loggingOut}
              loadingText="Keluar..."
              icon={<LogoutIcon className="h-4 w-4" />}
            >
              Keluar
            </Button>
          </div>
        </div>
      </header>

      {logoutError && (
        <div className="mx-auto w-full max-w-6xl px-4 pt-4">
          <Alert variant="error">{logoutError}</Alert>
        </div>
      )}

      <main
        id="konten-utama"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 pb-28 outline-none md:pb-10"
      >
        <Outlet />
      </main>

      <nav
        aria-label="Menu utama (bawah)"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-emerald-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
      >
        <div className="mx-auto flex max-w-md">
          {NAV_ITEMS.map(({ to, label, icon: NavIcon, end }) => (
            <NavLink key={to} to={to} end={end} className={mobileLink}>
              <NavIcon className="h-6 w-6" />
              <span>{label}</span>
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
