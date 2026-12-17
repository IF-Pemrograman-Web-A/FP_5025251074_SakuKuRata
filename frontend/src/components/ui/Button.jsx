import { Spinner } from './icons.jsx';

const VARIANTS = {
  primary: 'bg-emerald-700 text-white hover:bg-emerald-800 active:bg-emerald-900 disabled:bg-emerald-700/70',
  secondary:
    'border border-emerald-200 bg-white text-emerald-900 hover:bg-emerald-50 active:bg-emerald-100 disabled:text-slate-500',
  dangerOutline:
    'border border-red-200 bg-white text-red-800 hover:bg-red-50 active:bg-red-100 disabled:text-slate-500',
  dangerOutline:
    'border border-red-200 bg-white text-red-800 hover:bg-red-50 active:bg-red-100 disabled:text-slate-500',
  danger: 'bg-red-700 text-white hover:bg-red-800 active:bg-red-900 disabled:bg-red-700/70',
};

const SIZES = {
  sm: 'min-h-10 px-3.5 py-2 text-sm',
  md: 'min-h-11 px-5 py-2.5 text-base',
};

/** Tombol dengan status loading: dinonaktifkan, menampilkan spinner dan teks pengganti. */
export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  loadingText,
  icon,
  type = 'button',
  className = '',
  disabled = false,
  children,
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold shadow-sm transition-colors disabled:cursor-not-allowed ${VARIANTS[variant]} ${SIZES[size]} ${className}`}
      {...rest}
    >
      {loading ? <Spinner className="h-4 w-4" /> : icon}
      <span>{loading ? (loadingText ?? children) : children}</span>
    </button>
  );
}
