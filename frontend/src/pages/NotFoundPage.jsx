import { Link } from 'react-router-dom';
import { usePageTitle } from '../hooks/usePageTitle.js';
import Logo from '../components/ui/Logo.jsx';

export default function NotFoundPage() {
  usePageTitle('Halaman tidak ditemukan');
  return (
    <main id="konten-utama" className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
      <Logo className="h-14 w-14" />
      <h1 className="text-2xl font-bold text-slate-900">Halaman tidak ditemukan</h1>
      <p className="text-slate-600">Alamat yang Anda buka tidak ada atau sudah dipindahkan.</p>
      <Link
        to="/"
        className="mt-2 inline-flex min-h-11 items-center rounded-xl bg-emerald-700 px-5 font-semibold text-white hover:bg-emerald-800"
      >
        Kembali ke Dasbor
      </Link>
    </main>
  );
}
