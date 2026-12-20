import { useCallback, useState } from 'react';
import { categoriesApi } from '../api/categories.js';
import { CATEGORY_TYPES } from '../lib/constants.js';
import { fetchCategoriesCached } from '../lib/offlineData.js';
import { useApiResource } from '../hooks/useApiResource.js';
import { useAuth } from '../hooks/useAuth.js';
import { useOffline } from '../hooks/useOffline.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useReloadOnReconnect } from '../hooks/useReloadOnReconnect.js';
import { useToast } from '../hooks/useToast.js';
import CategoryFormModal from '../components/categories/CategoryFormModal.jsx';
import CategoryRow from '../components/categories/CategoryRow.jsx';
import Button from '../components/ui/Button.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorPanel from '../components/ui/ErrorPanel.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import ListSkeleton from '../components/ui/Skeleton.jsx';
import { PlusIcon, TagIcon } from '../components/ui/icons.jsx';

const FILTERS = [{ value: 'all', label: 'Semua' }, ...CATEGORY_TYPES];

export default function CategoriesPage() {
  usePageTitle('Kategori');
  const toast = useToast();
  const { user } = useAuth();
  const { isOffline } = useOffline();
  const userId = user?.id ?? null;
  const fetchCategories = useCallback((signal) => fetchCategoriesCached(userId, signal), [userId]);
  const { data, status, error, reload, retry } = useApiResource(fetchCategories);
  useReloadOnReconnect(reload);

  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState({ open: false, category: null });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const categories = data ?? [];
  const countOf = (type) => (type === 'all' ? categories.length : categories.filter((c) => c.type === type).length);
  const visibleTypes = filter === 'all' ? CATEGORY_TYPES : CATEGORY_TYPES.filter((t) => t.value === filter);

  const openCreate = () => setForm({ open: true, category: null });
  const openEdit = (category) => setForm({ open: true, category });
  const closeForm = () => setForm((f) => ({ ...f, open: false }));

  function handleSaved(category, isEdit) {
    closeForm();
    toast.success(`Kategori “${category.name}” berhasil ${isEdit ? 'diperbarui' : 'ditambahkan'}.`);
    reload();
  }

  function handleGone(message) {
    closeForm();
    toast.error(message);
    reload();
  }

  function askDelete(category) {
    setDeleteError('');
    setToDelete(category);
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError('');
    try {
      await categoriesApi.remove(toDelete.id);
      toast.success(`Kategori “${toDelete.name}” berhasil dihapus.`);
      setToDelete(null);
      reload();
    } catch (err) {
      if (err.status === 404) {
        toast.error(err.message);
        setToDelete(null);
        reload();
      } else {
        setDeleteError(err.message || 'Gagal menghapus kategori. Silakan coba lagi.'); // mis. 409: masih dipakai
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader title="Kategori" description="Kelompokkan pemasukan dan pengeluaran Anda.">
        <Button icon={<PlusIcon className="h-5 w-5" />} onClick={openCreate} disabled={isOffline}>
          Tambah kategori
        </Button>
      </PageHeader>
      {isOffline && (
        <p className="-mt-3 mb-5 text-sm font-medium text-amber-900">
          Offline: menampilkan kategori terakhir yang tersimpan. Tambah, ubah, dan hapus kategori membutuhkan internet.
        </p>
      )}

      {status === 'loading' && <ListSkeleton label="Memuat kategori..." count={3} className="space-y-4" />}
      {status === 'error' && <ErrorPanel message={error} onRetry={retry} />}

      {status === 'ready' && categories.length === 0 && (
        <EmptyState
          icon={TagIcon}
          title="Belum ada kategori"
          description="Buat kategori seperti Gaji, Makan & Minuman, atau Transportasi untuk mengelompokkan catatan Anda."
          action={
            <Button icon={<PlusIcon className="h-5 w-5" />} onClick={openCreate} disabled={isOffline}>
              Tambah kategori pertama
            </Button>
          }
        />
      )}

      {status === 'ready' && categories.length > 0 && (
        <>
          <div
            role="group"
            aria-label="Saring kategori menurut jenis"
            className="mb-5 inline-flex max-w-full flex-wrap gap-1 rounded-2xl border border-emerald-100 bg-white p-1"
          >
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                aria-pressed={filter === f.value}
                onClick={() => setFilter(f.value)}
                className={`min-h-10 rounded-xl px-4 text-sm font-semibold transition-colors ${
                  filter === f.value ? 'bg-emerald-700 text-white' : 'text-slate-700 hover:bg-emerald-50'
                }`}
              >
                {f.label} ({countOf(f.value)})
              </button>
            ))}
          </div>

          <div className="space-y-8">
            {visibleTypes.map((type) => {
              const items = categories.filter((c) => c.type === type.value);
              return (
                <section key={type.value} aria-labelledby={`judul-${type.value}`}>
                  <h2 id={`judul-${type.value}`} className="mb-3 text-lg font-bold text-slate-900">
                    {type.label} <span className="font-medium text-slate-600">({items.length})</span>
                  </h2>
                  {items.length === 0 ? (
                    <p className="rounded-2xl border border-dashed border-emerald-300 bg-white px-5 py-6 text-center text-slate-600">
                      Belum ada kategori {type.label.toLowerCase()}.
                    </p>
                  ) : (
                    <ul className="divide-y divide-emerald-100 rounded-2xl border border-emerald-100 bg-white shadow-sm">
                      {items.map((category) => (
                        <CategoryRow key={category.id} category={category} onEdit={openEdit} onDelete={askDelete} disabled={isOffline} />
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        </>
      )}

      <CategoryFormModal
        open={form.open}
        category={form.category}
        defaultType={filter === 'all' ? undefined : filter}
        onClose={closeForm}
        onSaved={handleSaved}
        onGone={handleGone}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title="Hapus kategori?"
        confirmLabel="Hapus kategori"
        loadingText="Menghapus..."
        loading={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        <p>
          Kategori <strong>{toDelete?.name}</strong> akan dihapus permanen. Kategori yang masih dipakai transaksi tidak
          dapat dihapus.
        </p>
      </ConfirmDialog>
    </>
  );
}
