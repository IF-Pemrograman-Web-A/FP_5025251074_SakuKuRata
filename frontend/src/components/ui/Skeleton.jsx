/** Kerangka loading untuk daftar. role="status" + teks tersembunyi agar pembaca layar tahu sedang memuat. */
export default function ListSkeleton({ label = 'Memuat data...', count = 3, className = '' }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}</span>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} aria-hidden="true" className="h-36 rounded-2xl border border-emerald-100 bg-white p-5 motion-safe:animate-pulse">
          <div className="h-4 w-1/3 rounded bg-emerald-100" />
          <div className="mt-4 h-7 w-1/2 rounded bg-emerald-100" />
          <div className="mt-4 h-3 w-2/3 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}
