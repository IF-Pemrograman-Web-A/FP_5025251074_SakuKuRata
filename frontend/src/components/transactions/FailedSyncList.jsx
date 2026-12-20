import { categoryTypeLabel } from '../../lib/constants.js';
import { formatDate, formatRupiah } from '../../lib/format.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import { TrashIcon } from '../ui/icons.jsx';

/** Transaksi offline yang ditolak server saat sinkronisasi: tampil dengan alasannya dan bisa dibuang. */
export default function FailedSyncList({ items, onDiscard }) {
  if (items.length === 0) return null;
  return (
    <section aria-labelledby="judul-gagal-sinkron" className="mb-6 rounded-2xl border border-red-200 bg-red-50/60 p-4 sm:p-5">
      <h2 id="judul-gagal-sinkron" className="text-lg font-bold text-red-950">
        Transaksi gagal disinkronkan ({items.length})
      </h2>
      <p className="mt-1 text-sm text-red-900">
        Server menolak transaksi berikut, jadi tidak dihitung di ringkasan. Buang jika tidak diperlukan lagi.
      </p>
      <ul className="mt-3 space-y-3">
        {items.map((item) => (
          <li key={item.client_uuid} className="rounded-xl border border-red-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-slate-900">{item.display.category_name}</span>
                  <Badge tone={item.display.type}>{categoryTypeLabel(item.display.type)}</Badge>
                  <Badge tone="danger">Gagal sinkron</Badge>
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  {formatDate(item.payload.transaction_date)} · {item.display.wallet_name}
                  {item.payload.note ? ` · ${item.payload.note}` : ''}
                </p>
                <p className="mt-1 text-sm font-medium text-red-800">Alasan: {item.error}</p>
              </div>
              <p className="font-bold tabular-nums text-slate-900">{formatRupiah(item.payload.amount)}</p>
            </div>
            <Button
              variant="dangerOutline"
              size="sm"
              className="mt-3"
              icon={<TrashIcon className="h-4 w-4" />}
              aria-label={`Buang transaksi gagal ${item.display.category_name} tanggal ${formatDate(item.payload.transaction_date)}`}
              onClick={() => onDiscard(item)}
            >
              Buang
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
