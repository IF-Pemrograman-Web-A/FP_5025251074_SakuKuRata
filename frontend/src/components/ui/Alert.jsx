import { AlertIcon, CheckCircleIcon, InfoIcon } from './icons.jsx';

const VARIANTS = {
  error: { box: 'border-red-200 bg-red-50 text-red-900', Icon: AlertIcon, role: 'alert' },
  success: { box: 'border-emerald-200 bg-emerald-50 text-emerald-900', Icon: CheckCircleIcon, role: 'status' },
  info: { box: 'border-sky-200 bg-sky-50 text-sky-900', Icon: InfoIcon, role: 'status' },
  warning: { box: 'border-amber-300 bg-amber-50 text-amber-950', Icon: AlertIcon, role: 'status' },
};

/** Pesan umum. error = role="alert" (langsung dibacakan), lainnya = role="status". `icon` mengganti ikon bawaan. */
export default function Alert({ variant = 'error', icon, children, className = '' }) {
  const { box, Icon: DefaultIcon, role } = VARIANTS[variant];
  const Icon = icon ?? DefaultIcon;
  return (
    <div role={role} className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm ${box} ${className}`}>
      <Icon className="mt-0.5 h-5 w-5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}
