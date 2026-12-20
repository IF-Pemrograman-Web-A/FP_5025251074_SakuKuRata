import { categoryTypeLabel } from '../../lib/constants.js';
import { formatDate, formatRupiah } from '../../lib/format.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import { PencilIcon, TrashIcon } from '../ui/icons.jsx';
import { ClockIcon, ReceiptIcon } from '../ui/moreIcons.jsx';

/**
 * Satu baris transaksi: tanggal, kategori + tanda jenis, dompet, catatan, nominal, aksi.
 *  - transaction.has_receipt  -> tanda kecil "Struk"
 *  - transaction.pending      -> transaksi offline: tanda "Menunggu sinkron", hanya bisa dibatalkan
 *  - disabled (offline)       -> Ubah dan Hapus dinonaktifkan karena butuh internet
 */
export default function TransactionItem({ transaction, onEdit, onDelete, onDiscard, disabled = false }) {
  const { category_name: category, wallet_name: wallet, type, amount, note, transaction_date: date } = transaction;
  const income = type === 'income';
  const description = `${category} tanggal ${formatDate(date)}`;

  return (
    <li className={`px-4 py-4 sm:px-5 ${transaction.pending ? 'bg-amber-50/60' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-48">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="break-words font-semibold text-slate-900">{category}</span>
            <Badge tone={type}>{categoryTypeLabel(type)}</Badge>
            {transaction.pending && (
              <Badge tone="warning">
                <ClockIcon className="h-3.5 w-3.5" />
                Menunggu sinkron
              </Badge>
            )}
            {transaction.has_receipt && (
              <Badge>
                <ReceiptIcon className="h-3.5 w-3.5" />
                Struk<span className="sr-only"> tersedia</span>
              </Badge>
            )}
          </p>
          <p className="mt-1 text-sm text-slate-600">
            <time dateTime={date}>{formatDate(date)}</time> · {wallet}
          </p>
          {note && <p className="mt-1 break-words text-sm text-slate-700">{note}</p>}
        </div>
        <p className={`shrink-0 text-right text-base font-bold tabular-nums sm:text-lg ${income ? 'text-emerald-800' : 'text-rose-800'}`}>
          {income ? '+' : '-'}
          {formatRupiah(amount)}
        </p>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {transaction.pending ? (
          <Button
            variant="dangerOutline"
            size="sm"
            icon={<TrashIcon className="h-4 w-4" />}
            aria-label={`Batalkan transaksi ${description} yang menunggu sinkron`}
            onClick={() => onDiscard(transaction)}
          >
            Batalkan
          </Button>
        ) : (
          <>
            <Button
              variant="secondary"
              size="sm"
              icon={<PencilIcon className="h-4 w-4" />}
              aria-label={`Ubah transaksi ${description}`}
              disabled={disabled}
              title={disabled ? 'Mengubah transaksi membutuhkan internet' : undefined}
              onClick={() => onEdit(transaction)}
            >
              Ubah
            </Button>
            <Button
              variant="dangerOutline"
              size="sm"
              icon={<TrashIcon className="h-4 w-4" />}
              aria-label={`Hapus transaksi ${description}`}
              disabled={disabled}
              title={disabled ? 'Menghapus transaksi membutuhkan internet' : undefined}
              onClick={() => onDelete(transaction)}
            >
              Hapus
            </Button>
          </>
        )}
      </div>
    </li>
  );
}
