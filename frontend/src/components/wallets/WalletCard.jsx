import { walletTypeLabel } from '../../lib/constants.js';
import { formatRupiah } from '../../lib/format.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import { BankIcon, BanknotesIcon, PencilIcon, PhoneIcon, TrashIcon } from '../ui/icons.jsx';

const TYPE_ICON = { cash: BanknotesIcon, bank: BankIcon, ewallet: PhoneIcon };

/** disabled (offline): ubah dan hapus butuh internet. */
export default function WalletCard({ wallet, onEdit, onDelete, disabled = false }) {
  const Icon = TYPE_ICON[wallet.type] ?? BanknotesIcon;
  const negative = wallet.balance < 0;

  return (
    <li className="flex flex-col rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
          <Icon className="h-6 w-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold text-slate-900" title={wallet.name}>
            {wallet.name}
          </h3>
          <Badge>{walletTypeLabel(wallet.type)}</Badge>
        </div>
      </div>

      <p className="mt-4 text-sm text-slate-600">Saldo saat ini</p>
      <p className={`text-2xl font-bold tabular-nums ${negative ? 'text-red-700' : 'text-slate-900'}`}>
        {formatRupiah(wallet.balance)}
      </p>

      <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
        <div>
          <dt className="text-slate-600">Saldo awal</dt>
          <dd className="font-medium tabular-nums text-slate-900">{formatRupiah(wallet.initial_balance)}</dd>
        </div>
        <div>
          <dt className="text-slate-600">Transaksi</dt>
          <dd className="font-medium tabular-nums text-slate-900">{wallet.transaction_count}</dd>
        </div>
        <div>
          <dt className="text-slate-600">Pemasukan</dt>
          <dd className="font-medium tabular-nums text-emerald-800">{formatRupiah(wallet.total_income)}</dd>
        </div>
        <div>
          <dt className="text-slate-600">Pengeluaran</dt>
          <dd className="font-medium tabular-nums text-rose-800">{formatRupiah(wallet.total_expense)}</dd>
        </div>
      </dl>

      <div className="mt-auto flex gap-2 border-t border-emerald-100 pt-4">
        <Button
          variant="secondary"
          size="sm"
          className="flex-1"
          icon={<PencilIcon className="h-4 w-4" />}
          aria-label={`Ubah dompet ${wallet.name}`}
          disabled={disabled}
          onClick={() => onEdit(wallet)}
        >
          Ubah
        </Button>
        <Button
          variant="dangerOutline"
          size="sm"
          className="flex-1"
          icon={<TrashIcon className="h-4 w-4" />}
          aria-label={`Hapus dompet ${wallet.name}`}
          disabled={disabled}
          onClick={() => onDelete(wallet)}
        >
          Hapus
        </Button>
      </div>
    </li>
  );
}
