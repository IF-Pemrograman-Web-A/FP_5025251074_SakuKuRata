import Logo from '../ui/Logo.jsx';

/** Bingkai halaman login/register: kartu di tengah dengan latar terang. */
export default function AuthLayout({ title, description, children, footer }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-b from-emerald-100/70 to-white px-4 py-10">
      <main id="konten-utama" className="w-full max-w-md">
        <div className="mb-6 flex flex-col items-center text-center">
          <Logo className="h-14 w-14" />
          <p className="mt-3 text-2xl font-bold tracking-tight text-emerald-900">SakuKuRata</p>
          <p className="text-sm text-slate-600">Catat uang masuk dan keluar dengan tenang.</p>
        </div>
        <div className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="text-xl font-bold text-slate-900">{title}</h1>
          {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
          <div className="mt-6">{children}</div>
        </div>
        {footer && <p className="mt-6 text-center text-sm text-slate-700">{footer}</p>}
      </main>
    </div>
  );
}
