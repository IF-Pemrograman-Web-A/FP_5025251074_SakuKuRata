import { categoryTypeLabel } from '../../lib/constants.js';
import { formatDate, formatRupiah } from '../../lib/format.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import { PencilIcon, TrashIcon } from '../ui/icons.jsx';

/** Satu baris transaksi: tanggal, kategori + tanda jenis, dompet, catatan, nominal, aksi ubah/hapus. */
export default function TransactionItem({ transaction, onEdit, onDelete }) {
  const { category_name: category, wallet_name: wallet, type, amount, note, transaction_date: date } = transaction;
  const income = type === 'income';
  const description = `${category} tanggal ${formatDate(date)}`;

  return (
    <li className="px-4 py-4 sm:px-5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="break-words font-semibold text-slate-900">{category}</span>
            <Badge tone={type}>{categoryTypeLabel(type)}</Badge>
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
      <div className="mt-3 flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          icon={<PencilIcon className="h-4 w-4" />}
          aria-label={`Ubah transaksi ${description}`}
          onClick={() => onEdit(transaction)}
        >
          Ubah
        </Button>
        <Button
          variant="dangerOutline"
          size="sm"
          icon={<TrashIcon className="h-4 w-4" />}
          aria-label={`Hapus transaksi ${description}`}
          onClick={() => onDelete(transaction)}
        >
          Hapus
        </Button>
      </div>
    </li>
  );
}
