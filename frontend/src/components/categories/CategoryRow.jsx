import { categoryTypeLabel } from '../../lib/constants.js';
import Badge from '../ui/Badge.jsx';
import Button from '../ui/Button.jsx';
import { PencilIcon, TrashIcon } from '../ui/icons.jsx';

/** disabled (offline): ubah dan hapus butuh internet. */
export default function CategoryRow({ category, onEdit, onDelete, disabled = false }) {
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5">
      <div className="min-w-0 flex-1 basis-48">
        <p className="truncate font-semibold text-slate-900" title={category.name}>
          {category.name}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-2 text-sm text-slate-600">
          <Badge tone={category.type}>{categoryTypeLabel(category.type)}</Badge>
          <span>{category.transaction_count} transaksi</span>
        </p>
      </div>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          size="sm"
          icon={<PencilIcon className="h-4 w-4" />}
          aria-label={`Ubah kategori ${category.name}`}
          disabled={disabled}
          onClick={() => onEdit(category)}
        >
          Ubah
        </Button>
        <Button
          variant="dangerOutline"
          size="sm"
          icon={<TrashIcon className="h-4 w-4" />}
          aria-label={`Hapus kategori ${category.name}`}
          disabled={disabled}
          onClick={() => onDelete(category)}
        >
          Hapus
        </Button>
      </div>
    </li>
  );
}
