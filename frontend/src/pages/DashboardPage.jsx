import { useState } from 'react';
import { categoriesApi } from '../api/categories.js';
import { summaryApi } from '../api/summary.js';
import { transactionsApi } from '../api/transactions.js';
import { walletsApi } from '../api/wallets.js';
import { formatDate, formatDateLong, formatRupiah, todayISO } from '../lib/format.js';
import { useApiResource } from '../hooks/useApiResource.js';
import { useAuth } from '../hooks/useAuth.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useToast } from '../hooks/useToast.js';
import SummaryCards, { DashboardSkeleton } from '../components/dashboard/SummaryCards.jsx';
import SetupNotice from '../components/transactions/SetupNotice.jsx';
import TransactionFormModal from '../components/transactions/TransactionFormModal.jsx';
import TransactionItem from '../components/transactions/TransactionItem.jsx';
import Button from '../components/ui/Button.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import ErrorPanel from '../components/ui/ErrorPanel.jsx';
import PageHeader from '../components/ui/PageHeader.jsx';
import { BanknotesIcon, PlusIcon } from '../components/ui/icons.jsx';

export default function DashboardPage() {
  usePageTitle('Dasbor');
  const { user } = useAuth();
  const toast = useToast();

  // Ringkasan (kartu + transaksi terbaru) dan data pilihan untuk form
  const summary = useApiResource(summaryApi.get);
  const wallets = useApiResource(walletsApi.list);
  const categories = useApiResource(categoriesApi.list);

  const walletList = wallets.data?.wallets ?? [];
  const categoryList = categories.data ?? [];
  const refReady = wallets.status === 'ready' && categories.status === 'ready';
  const missingWallet = wallets.status === 'ready' && walletList.length === 0;
  const missingCategory = categories.status === 'ready' && categoryList.length === 0;

  const [form, setForm] = useState({ open: false, transaction: null });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  function openForm(transaction) {
    if (!refReady) {
      if (wallets.status === 'error') wallets.retry();
      if (categories.status === 'error') categories.retry();
      toast.info('Data dompet dan kategori belum selesai dimuat. Coba lagi sebentar.');
      return;
    }
    setForm({ open: true, transaction });
  }
  const closeForm = () => setForm((f) => ({ ...f, open: false }));

  function handleSaved(transaction, isEdit) {
    closeForm();
    toast.success(`Transaksi berhasil ${isEdit ? 'diperbarui' : 'ditambahkan'}.`);
    summary.reload(); // kartu dan daftar langsung diperbarui, tanpa reload halaman
  }

  function handleGone(message) {
    closeForm();
    toast.error(message);
    summary.reload();
  }

  function handleStale() {
    wallets.reload();
    categories.reload();
  }

  function askDelete(transaction) {
    setDeleteError('');
    setToDelete(transaction);
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError('');
    try {
      await transactionsApi.remove(toDelete.id);
      toast.success('Transaksi berhasil dihapus.');
      setToDelete(null);
      summary.reload();
    } catch (err) {
      if (err.status === 404) {
        toast.error(err.message);
        setToDelete(null);
        summary.reload();
      } else {
        setDeleteError(err.message || 'Gagal menghapus transaksi. Silakan coba lagi.');
      }
    } finally {
      setDeleting(false);
    }
  }

  const recent = summary.data?.recent_transactions ?? [];

  return (
    <>
      <PageHeader title="Dasbor" description={`Halo, ${user?.name}. Hari ini ${formatDateLong(todayISO())}.`}>
        <Button icon={<PlusIcon className="h-5 w-5" />} onClick={() => openForm(null)}>
          Tambah transaksi
        </Button>
      </PageHeader>

      {(missingWallet || missingCategory) && (
        <SetupNotice needWallet={missingWallet} needCategory={missingCategory} className="mb-6" />
      )}

      {summary.status === 'loading' && <DashboardSkeleton />}
      {summary.status === 'error' && <ErrorPanel message={summary.error} onRetry={summary.retry} />}

      {summary.status === 'ready' && (
        <>
          <SummaryCards
            totalBalance={summary.data.total_balance}
            totalIncome={summary.data.total_income}
            totalExpense={summary.data.total_expense}
          />

          <section aria-labelledby="judul-transaksi" className="mt-8">
            <h2 id="judul-transaksi" className="mb-3 text-lg font-bold text-slate-900">
              Transaksi terbaru
            </h2>

            {recent.length === 0 ? (
              <EmptyState
                icon={BanknotesIcon}
                title="Belum ada transaksi"
                description="Catat pemasukan atau pengeluaran pertama Anda, lalu ringkasannya akan muncul di sini."
                action={
                  <Button icon={<PlusIcon className="h-5 w-5" />} onClick={() => openForm(null)}>
                    Tambah transaksi pertama
                  </Button>
                }
              />
            ) : (
              <>
                <ul className="divide-y divide-emerald-100 rounded-2xl border border-emerald-100 bg-white shadow-sm">
                  {recent.map((transaction) => (
                    <TransactionItem key={transaction.id} transaction={transaction} onEdit={openForm} onDelete={askDelete} />
                  ))}
                </ul>
                {summary.data.transaction_count > recent.length && (
                  <p className="mt-3 text-center text-sm text-slate-600">
                    Menampilkan {recent.length} dari {summary.data.transaction_count} transaksi terbaru.
                  </p>
                )}
              </>
            )}
          </section>
        </>
      )}

      <TransactionFormModal
        open={form.open}
        transaction={form.transaction}
        wallets={walletList}
        categories={categoryList}
        onClose={closeForm}
        onSaved={handleSaved}
        onGone={handleGone}
        onStale={handleStale}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title="Hapus transaksi?"
        confirmLabel="Hapus transaksi"
        loadingText="Menghapus..."
        loading={deleting}
        error={deleteError}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      >
        {toDelete && (
          <p>
            Transaksi <strong>{toDelete.category_name}</strong> sebesar <strong>{formatRupiah(toDelete.amount)}</strong>{' '}
            pada {formatDate(toDelete.transaction_date)} akan dihapus permanen. Saldo dompet{' '}
            <strong>{toDelete.wallet_name}</strong> dihitung ulang otomatis.
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
