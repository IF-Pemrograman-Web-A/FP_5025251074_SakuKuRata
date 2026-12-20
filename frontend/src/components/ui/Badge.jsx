const TONES = {
  neutral: 'bg-slate-100 text-slate-800',
  income: 'bg-emerald-100 text-emerald-900',
  expense: 'bg-rose-100 text-rose-900',
  warning: 'bg-amber-100 text-amber-900',
  danger: 'bg-red-100 text-red-900',
};

/** Label kecil. Maknanya selalu ada di teks, tidak hanya di warna. */
export default function Badge({ tone = 'neutral', children, className = '' }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}
