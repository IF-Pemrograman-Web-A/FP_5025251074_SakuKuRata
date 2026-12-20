import { useCallback, useState } from 'react';
import { walletsApi } from '../api/wallets.js';
import { formatRupiah } from '../lib/format.js';
import { fetchWalletsCached } from '../lib/offlineData.js';
import { useApiResource } from '../hooks/useApiResource.js';
import { useAuth } from '../hooks/useAuth.js';
import { useOffline } from '../hooks/useOffline.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useReloadOnReconnect } from '../hooks/useReloadOnReconnect.js';
import { useToast } from '../hooks/useToast.js';
import WalletCard from '../components/wallets/WalletCard.jsx';
import WalletFormModal from '../components/wallets/WalletFormModal.jsx';
import Button from '../components/ui/Button.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorPanel from '../components/ui/ErrorPanel.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import ListSkeleton from '../components/ui/Skeleton.jsx';
import { PlusIcon, WalletIcon } from '../components/ui/icons.jsx';

export default function WalletsPage() {
  usePageTitle('Dompet');
  const toast = useToast();
  const { user } = useAuth();
  const { isOffline } = useOffline();
  const userId = user?.id ?? null;
  const fetchWallets = useCallback((signal) => fetchWalletsCached(userId, signal), [userId]);
  const { data, status, error, reload, retry } = useApiResource(fetchWallets);
  useReloadOnReconnect(reload);

  const [form, setForm] = useState({ open: false, wallet: null });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const wallets = data?.wallets ?? [];
  const openCreate = () => setForm({ open: true, wallet: null });
  const openEdit = (wallet) => setForm({ open: true, wallet });
  const closeForm = () => setForm((f) => ({ ...f, open: false }));

  function handleSaved(wallet, isEdit) {
    closeForm();
    toast.success(`Dompet “${wallet.name}” berhasil ${isEdit ? 'diperbarui' : 'ditambahkan'}.`);
    reload();
  }

  function handleGone(message) {
    closeForm();
    toast.error(message);
    reload();
  }

  function askDelete(wallet) {
    setDeleteError('');
    setToDelete(wallet);
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError('');
    try {
      await walletsApi.remove(toDelete.id);
      toast.success(`Dompet “${toDelete.name}” berhasil dihapus.`);
      setToDelete(null);
      reload();
    } catch (err) {
      if (err.status === 404) {
        toast.error(err.message);
        setToDelete(null);
        reload();
      } else {
        setDeleteError(err.message || 'Gagal menghapus dompet. Silakan coba lagi.'); // mis. 409: masih dipakai transaksi
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader title="Dompet" description="Kelola dompet tunai, bank, dan e-wallet Anda.">
        <Button icon={<PlusIcon className="h-5 w-5" />} onClick={openCreate} disabled={isOffline}>
          Tambah dompet
        </Button>
      </PageHeader>
      {isOffline && (
        <p className="-mt-3 mb-5 text-sm font-medium text-amber-900">
          Offline: menampilkan dompet terakhir yang tersimpan. Tambah, ubah, dan hapus dompet membutuhkan internet.
        </p>
      )}

      {status === 'loading' && (
        <ListSkeleton label="Memuat dompet..." className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" />
      )}
      {status === 'error' && <ErrorPanel message={error} onRetry={retry} />}

      {status === 'ready' && wallets.length === 0 && (
        <EmptyState
          icon={WalletIcon}
          title="Belum ada dompet"
          description="Tambahkan dompet pertama Anda, misalnya uang tunai di tangan atau rekening bank."
          action={
            <Button icon={<PlusIcon className="h-5 w-5" />} onClick={openCreate} disabled={isOffline}>
              Tambah dompet pertama
            </Button>
          }
        />
      )}

      {status === 'ready' && wallets.length > 0 && (
        <>
          <section aria-label="Ringkasan saldo" className="mb-6 rounded-2xl bg-emerald-700 p-5 text-white shadow-sm">
            <p className="text-sm text-emerald-100">Total saldo semua dompet</p>
            <p className="mt-1 text-3xl font-bold tabular-nums">{formatRupiah(data.total_balance)}</p>
            <p className="mt-1 text-sm text-emerald-100">dari {wallets.length} dompet</p>
          </section>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {wallets.map((wallet) => (
              <WalletCard key={wallet.id} wallet={wallet} onEdit={openEdit} onDelete={askDelete} disabled={isOffline} />
            ))}
          </ul>
        </>
      )}

      <WalletFormModal
        open={form.open}
        wallet={form.wallet}
        onClose={closeForm}
        onSaved={handleSaved}
        onGone={handleGone}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title="Hapus dompet?"
        confirmLabel="Hapus dompet"
        loadingText="Menghapus..."
        loading={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        <p>
          Dompet <strong>{toDelete?.name}</strong> akan dihapus permanen. Dompet yang masih dipakai transaksi tidak
          dapat dihapus.
        </p>
      </ConfirmDialog>
    </>
  );
}
