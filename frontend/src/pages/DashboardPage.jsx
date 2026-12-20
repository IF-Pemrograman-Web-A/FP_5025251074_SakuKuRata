import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { transactionsApi } from '../api/transactions.js';
import {
  DEFAULT_LIMIT,
  describeFilters,
  EMPTY_FILTERS,
  hasActiveFilters,
  MAX_LIMIT,
  toSummaryParams,
} from '../lib/filters.js';
import { formatDate, formatDateLong, formatRupiah, todayISO } from '../lib/format.js';
import { fetchCategoriesCached, fetchSummaryCached, fetchWalletsCached } from '../lib/offlineData.js';
import { applyPendingToSummary } from '../lib/offlineSummary.js';
import { useApiResource } from '../hooks/useApiResource.js';
import { useAuth } from '../hooks/useAuth.js';
import { useOffline } from '../hooks/useOffline.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useReloadOnReconnect } from '../hooks/useReloadOnReconnect.js';
import { useToast } from '../hooks/useToast.js';
import DashboardFilters from '../components/dashboard/DashboardFilters.jsx';
import ExpenseSection from '../components/dashboard/ExpenseSection.jsx';
import SummaryCards, { DashboardSkeleton } from '../components/dashboard/SummaryCards.jsx';
import FailedSyncList from '../components/transactions/FailedSyncList.jsx';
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
  const { isOffline, queue, syncVersion, discard } = useOffline();
  const userId = user?.id ?? null;

  // Filter yang dipilih pengguna. Saat offline filter dinonaktifkan: yang tampil data terakhir tanpa filter.
  const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  const effective = isOffline ? EMPTY_FILTERS : applied;

  // Ringkasan mengikuti filter; setiap data disimpan ke IndexedDB dan dipakai lagi bila server tidak terjangkau
  const params = useMemo(() => toSummaryParams(effective, limit), [effective, limit]);
  const fetchSummary = useCallback((signal) => fetchSummaryCached(userId, params, signal), [userId, params]);
  const fetchWallets = useCallback((signal) => fetchWalletsCached(userId, signal), [userId]);
  const fetchCategories = useCallback((signal) => fetchCategoriesCached(userId, signal), [userId]);
  const summary = useApiResource(fetchSummary);
  const wallets = useApiResource(fetchWallets);
  const categories = useApiResource(fetchCategories);

  // Koneksi kembali: muat ulang data dari server; setelah sinkronisasi antrean: muat ulang ringkasan
  useReloadOnReconnect(summary.reload, wallets.reload, categories.reload);
  const seenSync = useRef(syncVersion);
  const reloadSummary = summary.reload;
  useEffect(() => {
    if (syncVersion !== seenSync.current) {
      seenSync.current = syncVersion;
      reloadSummary();
    }
  }, [syncVersion, reloadSummary]);

  const walletList = wallets.data?.wallets ?? [];
  const categoryList = categories.data ?? [];
  const refReady = wallets.status === 'ready' && categories.status === 'ready';
  const missingWallet = wallets.status === 'ready' && walletList.length === 0;
  const missingCategory = categories.status === 'ready' && categoryList.length === 0;

  const walletName = walletList.find((w) => String(w.id) === effective.wallet_id)?.name;
  const filtersActive = hasActiveFilters(effective);
  const filterText = describeFilters(effective, walletName);

  const [form, setForm] = useState({ open: false, transaction: null });
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Dompet yang dipilih ternyata sudah dihapus (mis. di tab lain): reset filter dan segarkan pilihan
  const staleWallet = summary.status === 'error' && summary.errorStatus === 404 && Boolean(summary.errorFields?.wallet_id);
  const reloadWallets = wallets.reload;
  useEffect(() => {
    if (!staleWallet) return;
    setApplied(EMPTY_FILTERS);
    setLimit(DEFAULT_LIMIT);
    toast.error('Dompet yang dipilih sudah tidak tersedia. Filter dikembalikan ke semua dompet.');
    reloadWallets();
  }, [staleWallet, toast, reloadWallets]);

  function applyFilters(values) {
    setApplied({ wallet_id: values.wallet_id, from: values.from, to: values.to });
    setLimit(DEFAULT_LIMIT);
  }

  function resetFilters() {
    setApplied(EMPTY_FILTERS);
    setLimit(DEFAULT_LIMIT);
  }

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
    summary.reload(); // kartu, grafik, dan daftar diperbarui dengan filter yang sedang berlaku
  }

  // Transaksi sudah tersimpan tetapi foto struknya gagal: modal tetap terbuka, daftar tetap diperbarui
  function handleStored() {
    summary.reload();
  }

  function handleQueued(item, hadFile) {
    closeForm();
    toast.info(
      hadFile
        ? 'Anda sedang offline. Transaksi disimpan di perangkat TANPA foto struk dan akan dikirim saat online; tambahkan struknya lewat Ubah setelah itu.'
        : 'Anda sedang offline. Transaksi disimpan di perangkat dan akan dikirim otomatis saat online.',
    );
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

  async function discardQueued(item) {
    await discard(item.client_uuid);
    toast.info('Transaksi offline dibuang.');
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

  // Transaksi offline yang menunggu sinkron ikut dihitung di kartu, grafik, dan daftar
  const data = useMemo(() => applyPendingToSummary(summary.data, queue, effective), [summary.data, queue, effective]);
  const failed = queue.filter((q) => q.status === 'failed');
  const refreshing = summary.status === 'loading' && Boolean(data);
  const recent = data?.recent_transactions ?? [];
  const balanceNote = effective.wallet_id ? `Dompet: ${walletName ?? 'terpilih'}` : 'Gabungan semua dompet';
  const periodNote = filterText ?? 'Seluruh transaksi';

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

      <FailedSyncList items={failed} onDiscard={discardQueued} />

      <DashboardFilters
        wallets={walletList}
        applied={effective}
        onApply={applyFilters}
        onReset={resetFilters}
        loading={refreshing}
        disabled={isOffline}
      />
      <p aria-live="polite" className="mb-6 mt-3 min-h-5 text-sm text-slate-700">
        {filterText && (
          <>
            <span className="font-semibold">Filter aktif:</span> {filterText}
          </>
        )}
      </p>
      <p role="status" className="sr-only">
        {refreshing ? 'Memperbarui data...' : ''}
      </p>

      {summary.status === 'loading' && !data && <DashboardSkeleton />}
      {summary.status === 'error' && <ErrorPanel message={summary.error} onRetry={summary.retry} />}

      {data && summary.status !== 'error' && (
        <div aria-busy={refreshing || undefined} className={refreshing ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
          <SummaryCards
            totalBalance={data.total_balance}
            totalIncome={data.total_income}
            totalExpense={data.total_expense}
            balanceNote={balanceNote}
            periodNote={periodNote}
          />

          <ExpenseSection data={data.expense_by_category ?? []} filtered={filtersActive} />

          <section aria-labelledby="judul-transaksi" className="mt-8">
            <h2 id="judul-transaksi" className="mb-3 text-lg font-bold text-slate-900">
              {filtersActive ? 'Transaksi sesuai filter' : 'Transaksi terbaru'}
            </h2>

            {data.transaction_count === 0 ? (
              filtersActive ? (
                <EmptyState
                  icon={BanknotesIcon}
                  title="Tidak ada transaksi yang cocok"
                  description={`Tidak ada transaksi untuk ${filterText}. Ubah filter atau reset untuk melihat semua transaksi.`}
                  action={
                    <Button variant="secondary" onClick={resetFilters}>
                      Reset filter
                    </Button>
                  }
                />
              ) : (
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
              )
            ) : (
              <>
                <ul className="divide-y divide-emerald-100 rounded-2xl border border-emerald-100 bg-white shadow-sm">
                  {recent.map((transaction) => (
                    <TransactionItem
                      key={transaction.id}
                      transaction={transaction}
                      onEdit={openForm}
                      onDelete={askDelete}
                      onDiscard={discardQueued}
                      disabled={isOffline}
                    />
                  ))}
                </ul>
                {data.transaction_count > recent.length && (
                  <div className="mt-3 text-center">
                    <p className="text-sm text-slate-600">
                      Menampilkan {recent.length} dari {data.transaction_count} transaksi{filtersActive ? ' sesuai filter' : ' terbaru'}.
                    </p>
                    {isOffline ? null : limit < MAX_LIMIT ? (
                      <Button variant="secondary" size="sm" className="mt-2" onClick={() => setLimit((l) => Math.min(MAX_LIMIT, l + DEFAULT_LIMIT))}>
                        Tampilkan lebih banyak
                      </Button>
                    ) : (
                      <p className="mt-1 text-sm text-slate-600">Persempit rentang tanggal atau pilih dompet untuk melihat transaksi lainnya.</p>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      <TransactionFormModal
        open={form.open}
        transaction={form.transaction}
        wallets={walletList}
        categories={categoryList}
        onClose={closeForm}
        onSaved={handleSaved}
        onStored={handleStored}
        onQueued={handleQueued}
        onGone={handleGone}
        onStale={handleStale}
        onReceiptChanged={handleStored}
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
            pada {formatDate(toDelete.transaction_date)} akan dihapus permanen
            {toDelete.has_receipt ? ', termasuk foto struknya' : ''}. Saldo dompet <strong>{toDelete.wallet_name}</strong> dihitung
            ulang otomatis.
          </p>
        )}
      </ConfirmDialog>
    </>
  );
}
