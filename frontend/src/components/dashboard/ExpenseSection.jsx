import { lazy, Suspense } from 'react';
import { formatPercent, formatRupiah } from '../../lib/format.js';

// Recharts cukup besar; dimuat hanya saat ada data untuk digambar.
const ExpenseBarChart = lazy(() => import('./ExpenseBarChart.jsx'));

/**
 * Bagian "Pengeluaran per kategori": grafik batang + tabel data ("Lihat data grafik") untuk pembaca layar,
 * atau pesan jika belum ada pengeluaran. data: [{ category_id, category_name, total, count }]
 */
export default function ExpenseSection({ data, filtered = false }) {
  const sum = data.reduce((s, d) => s + d.total, 0);
  const top = data[0];

  return (
    <section aria-labelledby="judul-grafik" className="mt-8">
      <h2 id="judul-grafik" className="mb-3 text-lg font-bold text-slate-900">
        Pengeluaran per kategori
      </h2>

      {data.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-emerald-300 bg-white px-5 py-8 text-center text-slate-700">
          {filtered
            ? 'Tidak ada pengeluaran pada filter ini. Ubah filter untuk melihat grafik.'
            : 'Belum ada pengeluaran. Grafik akan muncul setelah Anda mencatat pengeluaran.'}
        </p>
      ) : (
        <figure className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-5">
          <div
            role="img"
            aria-label={`Grafik batang pengeluaran per kategori. Terbesar: ${top.category_name} sebesar ${formatRupiah(top.total)}. Terdapat ${data.length} kategori; rincian lengkap ada di tabel Lihat data grafik.`}
          >
            <Suspense fallback={<div aria-hidden="true" className="h-56 rounded-xl bg-emerald-50 motion-safe:animate-pulse" />}>
              <ExpenseBarChart data={data} />
            </Suspense>
          </div>

          <details className="mt-4 border-t border-emerald-100 pt-3">
            <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-emerald-800">Lihat data grafik</summary>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[22rem] text-left text-sm">
                <caption className="sr-only">Total pengeluaran per kategori, diurutkan dari yang terbesar</caption>
                <thead>
                  <tr className="border-b border-emerald-100 text-slate-700">
                    <th scope="col" className="py-2 pr-3 font-semibold">Kategori</th>
                    <th scope="col" className="py-2 pr-3 text-right font-semibold">Transaksi</th>
                    <th scope="col" className="py-2 pr-3 text-right font-semibold">Total</th>
                    <th scope="col" className="py-2 text-right font-semibold">Porsi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((d) => (
                    <tr key={d.category_id} className="border-b border-emerald-50">
                      <th scope="row" className="py-2 pr-3 font-medium text-slate-900">{d.category_name}</th>
                      <td className="py-2 pr-3 text-right tabular-nums">{d.count}</td>
                      <td className="py-2 pr-3 text-right tabular-nums">{formatRupiah(d.total)}</td>
                      <td className="py-2 text-right tabular-nums">{formatPercent(d.total / sum)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="font-semibold text-slate-900">
                    <th scope="row" className="py-2 pr-3">Total</th>
                    <td className="py-2 pr-3 text-right tabular-nums">{data.reduce((s, d) => s + d.count, 0)}</td>
                    <td className="py-2 pr-3 text-right tabular-nums">{formatRupiah(sum)}</td>
                    <td className="py-2 text-right tabular-nums">{formatPercent(1)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </details>
        </figure>
      )}
    </section>
  );
}
