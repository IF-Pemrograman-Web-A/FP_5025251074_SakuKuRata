import { formatRupiah } from '../../lib/format.js';
import { WalletIcon } from '../ui/icons.jsx';

function Arrow({ direction }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className="h-5 w-5">
      {direction === 'up' ? <path d="M12 19V5m0 0-6 6m6-6 6 6" /> : <path d="M12 5v14m0 0 6-6m-6 6-6-6" />}
    </svg>
  );
}

/**
 * Tiga kartu angka. Total Saldo = saldo saat ini (balanceNote menyebut cakupannya: semua dompet / satu dompet);
 * Pemasukan dan Pengeluaran mengikuti filter (periodNote menyebut cakupannya).
 */
export default function SummaryCards({
  totalBalance,
  totalIncome,
  totalExpense,
  balanceNote = 'Gabungan semua dompet',
  periodNote = 'Seluruh transaksi',
}) {
  return (
    <dl aria-label="Ringkasan keuangan" className="grid gap-4 md:grid-cols-3">
      <div className="rounded-2xl bg-emerald-700 p-4 text-white shadow-sm sm:p-5">
        <dt className="flex items-center gap-2 text-sm font-medium text-emerald-50">
          <WalletIcon className="h-5 w-5" />
          Total Saldo
        </dt>
        <dd className="mt-2 break-words text-2xl font-bold tabular-nums lg:text-[1.65rem]">{formatRupiah(totalBalance)}</dd>
        <p className="mt-1 text-sm text-emerald-100">Saldo saat ini · {balanceNote}</p>
      </div>

      <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-5">
        <dt className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
            <Arrow direction="up" />
          </span>
          Pemasukan
        </dt>
        <dd className="mt-2 break-words text-2xl font-bold tabular-nums text-emerald-800 lg:text-[1.65rem]">{formatRupiah(totalIncome)}</dd>
        <p className="mt-1 text-sm text-slate-600">{periodNote}</p>
      </div>

      <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-5">
        <dt className="flex items-center gap-2 text-sm font-medium text-slate-700">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-rose-100 text-rose-800">
            <Arrow direction="down" />
          </span>
          Pengeluaran
        </dt>
        <dd className="mt-2 break-words text-2xl font-bold tabular-nums text-rose-800 lg:text-[1.65rem]">{formatRupiah(totalExpense)}</dd>
        <p className="mt-1 text-sm text-slate-600">{periodNote}</p>
      </div>
    </dl>
  );
}

/** Kerangka loading Dasbor: tiga kartu + beberapa baris transaksi. */
export function DashboardSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Memuat ringkasan dan transaksi...</span>
      <div aria-hidden="true" className="grid gap-4 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-32 rounded-2xl border border-emerald-100 bg-white p-5 motion-safe:animate-pulse">
            <div className="h-4 w-1/3 rounded bg-emerald-100" />
            <div className="mt-4 h-7 w-2/3 rounded bg-emerald-100" />
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="mt-8 space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 rounded-2xl border border-emerald-100 bg-white p-5 motion-safe:animate-pulse">
            <div className="h-4 w-1/4 rounded bg-emerald-100" />
            <div className="mt-3 h-3 w-1/2 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
