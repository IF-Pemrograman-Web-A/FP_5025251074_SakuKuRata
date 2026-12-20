import { useRef, useState } from 'react';
import { receiptsApi } from '../../api/receipts.js';
import { transactionsApi } from '../../api/transactions.js';
import { CATEGORY_TYPES } from '../../lib/constants.js';
import { ApiError } from '../../lib/api.js';
import { focusFirstInvalid } from '../../lib/dom.js';
import { formatDate, formatRupiah, todayISO } from '../../lib/format.js';
import { newUuid } from '../../lib/uuid.js';
import { pickFieldErrors, validateTransaction } from '../../lib/validators.js';
import { useAuth } from '../../hooks/useAuth.js';
import { useOffline } from '../../hooks/useOffline.js';
import { useToast } from '../../hooks/useToast.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import ConfirmDialog from '../ui/ConfirmDialog.jsx';
import Modal from '../ui/Modal.jsx';
import MoneyField from '../ui/MoneyField.jsx';
import SelectField from '../ui/SelectField.jsx';
import TextField from '../ui/TextField.jsx';
import ReceiptField from './ReceiptField.jsx';
import ReceiptViewerModal from './ReceiptViewerModal.jsx';
import SetupNotice from './SetupNotice.jsx';

const FIELDS = ['wallet_id', 'category_id', 'amount', 'transaction_date', 'note'];
const OFFLINE_RECEIPT_NOTE =
  'Foto struk membutuhkan internet. Transaksi yang dicatat offline disimpan tanpa struk; tambahkan strukmu lewat Ubah setelah online.';

function TransactionForm({
  transaction,
  wallets,
  categories,
  onClose,
  onSaved,
  onStored,
  onQueued,
  onGone,
  onStale,
  onReceiptChanged,
  onBusyChange,
}) {
  const { user } = useAuth();
  const { isOffline, enqueue, storageAvailable } = useOffline();
  const toast = useToast();
  const formRef = useRef(null);
  const [clientUuid] = useState(newUuid); // satu UUID per pembukaan modal: kirim ulang tidak membuat data ganda
  const [values, setValues] = useState({
    wallet_id: transaction ? String(transaction.wallet_id) : wallets.length === 1 ? String(wallets[0].id) : '',
    category_id: transaction ? String(transaction.category_id) : '',
    amount: transaction ? String(transaction.amount) : '',
    transaction_date: transaction?.transaction_date ?? todayISO(),
    note: transaction?.note ?? '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  // Struk
  const [file, setFile] = useState(null);
  const [receiptError, setReceiptError] = useState('');
  const [stored, setStored] = useState(null); // transaksi sudah tersimpan di server tetapi unggah struknya gagal
  const target = transaction ?? stored;
  const [hasReceipt, setHasReceipt] = useState(Boolean(transaction?.has_receipt));
  const [viewer, setViewer] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [removeError, setRemoveError] = useState('');

  const setField = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };
  const handleChange = (event) => setField(event.target.name, event.target.value);

  const receiptAlt = target
    ? `Foto struk transaksi ${target.category_name} sebesar ${formatRupiah(target.amount)} tanggal ${formatDate(target.transaction_date)}`
    : '';

  /** Simpan di antrean IndexedDB (dengan client_uuid); dikirim otomatis saat online. */
  async function queueOffline(body) {
    if (!storageAvailable) {
      setFormError('Penyimpanan offline tidak tersedia di browser ini, jadi transaksi belum bisa dicatat saat offline. Hubungkan internet lalu coba lagi.');
      return;
    }
    const wallet = wallets.find((w) => w.id === body.wallet_id);
    const category = categories.find((c) => c.id === body.category_id);
    const item = {
      client_uuid: clientUuid,
      user_id: user.id,
      status: 'pending',
      error: null,
      created_at: new Date().toISOString(),
      payload: body,
      display: {
        wallet_name: wallet?.name ?? 'Dompet',
        category_name: category?.name ?? 'Kategori',
        type: category?.type ?? 'expense',
      },
    };
    if (!(await enqueue(item))) {
      setFormError('Transaksi gagal disimpan di perangkat ini. Silakan coba lagi.');
      return;
    }
    onQueued(item, Boolean(file));
  }

  async function save(body) {
    let saved;
    try {
      saved = target
        ? await transactionsApi.update(target.id, body)
        : await transactionsApi.create({ ...body, client_uuid: clientUuid });
    } catch (err) {
      if (!target && err instanceof ApiError && err.isNetworkError) {
        await queueOffline(body); // koneksi putus tepat saat menyimpan
        return;
      }
      const fieldErrors = err instanceof ApiError ? pickFieldErrors(err.errors, FIELDS) : {};
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        if (err.status === 404) onStale(); // dompet/kategori sudah tidak ada: segarkan pilihan
        focusFirstInvalid(formRef.current);
      } else if (err instanceof ApiError && err.status === 404) {
        onGone(err.message); // transaksi yang diubah sudah dihapus
      } else {
        setFormError(err.message || 'Gagal menyimpan transaksi. Silakan coba lagi.');
      }
      return;
    }

    if (file) {
      try {
        saved = await receiptsApi.upload(saved.id, file);
      } catch (err) {
        // Transaksi SUDAH tersimpan; hanya struknya yang gagal. Modal tetap terbuka agar bisa mencoba lagi.
        setStored(saved);
        onStored(saved);
        const detail = err instanceof ApiError ? err.errors?.receipt || err.message : 'Terjadi kesalahan tak terduga.';
        setReceiptError(
          `Transaksi sudah tersimpan, tetapi foto struk belum terunggah. ${detail} Perbaiki lalu klik "Coba unggah lagi", atau pilih Batal untuk melewatinya.`,
        );
        focusFirstInvalid(formRef.current);
        return;
      }
    }
    onSaved(saved, Boolean(transaction));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;

    const clientErrors = validateTransaction(values);
    setFormError('');
    setReceiptError('');
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      focusFirstInvalid(formRef.current);
      return;
    }

    const body = {
      wallet_id: Number(values.wallet_id),
      category_id: Number(values.category_id),
      amount: Number(values.amount),
      transaction_date: values.transaction_date,
      note: values.note.trim() || null,
    };

    setLoading(true);
    onBusyChange(true);
    try {
      if (!target && isOffline) await queueOffline(body);
      else await save(body);
    } finally {
      setLoading(false);
      onBusyChange(false);
    }
  }

  async function confirmRemoveReceipt() {
    setRemoving(true);
    setRemoveError('');
    try {
      await receiptsApi.remove(target.id);
      setHasReceipt(false);
      setConfirmRemove(false);
      toast.success('Foto struk berhasil dihapus.');
      onReceiptChanged();
    } catch (err) {
      setRemoveError(err.message || 'Gagal menghapus foto struk. Silakan coba lagi.');
    } finally {
      setRemoving(false);
    }
  }

  const byType = (type) => categories.filter((c) => c.type === type);
  const submitLabel = stored ? 'Coba unggah lagi' : target ? 'Simpan perubahan' : 'Tambah transaksi';

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && <Alert variant="error">{formError}</Alert>}
      {!target && isOffline && (
        <Alert variant="info">Anda sedang offline. Transaksi akan disimpan di perangkat dan dikirim otomatis saat online.</Alert>
      )}

      <SelectField label="Dompet" name="wallet_id" required data-autofocus value={values.wallet_id} onChange={handleChange} error={errors.wallet_id}>
        <option value="">Pilih dompet</option>
        {wallets.map((w) => (
          <option key={w.id} value={w.id}>
            {w.name}
          </option>
        ))}
      </SelectField>

      <SelectField
        label="Kategori"
        name="category_id"
        required
        hint="Jenis transaksi (pemasukan atau pengeluaran) mengikuti kategori yang dipilih."
        value={values.category_id}
        onChange={handleChange}
        error={errors.category_id}
      >
        <option value="">Pilih kategori</option>
        {CATEGORY_TYPES.map(
          (t) =>
            byType(t.value).length > 0 && (
              <optgroup key={t.value} label={t.label}>
                {byType(t.value).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </optgroup>
            ),
        )}
      </SelectField>

      <MoneyField label="Nominal" name="amount" placeholder="0" required value={values.amount} onChange={(digits) => setField('amount', digits)} error={errors.amount} />

      <TextField label="Tanggal" name="transaction_date" type="date" required value={values.transaction_date} onChange={handleChange} error={errors.transaction_date} />

      <TextField
        label="Catatan (opsional)"
        name="note"
        placeholder="Contoh: Makan siang bersama tim"
        autoComplete="off"
        maxLength={255}
        value={values.note}
        onChange={handleChange}
        error={errors.note}
      />

      <ReceiptField
        file={file}
        onFileChange={setFile}
        error={receiptError}
        disabled={isOffline}
        disabledReason={OFFLINE_RECEIPT_NOTE}
        existing={target && hasReceipt ? { src: receiptsApi.url(target.id), alt: receiptAlt } : null}
        onViewExisting={() => setViewer(true)}
        onDeleteExisting={() => {
          setRemoveError('');
          setConfirmRemove(true);
        }}
      />

      <p className="sr-only" role="status">
        {loading ? 'Sedang menyimpan transaksi' : ''}
      </p>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Batal
        </Button>
        <Button type="submit" loading={loading} loadingText={stored ? 'Mengunggah...' : 'Menyimpan...'}>
          {submitLabel}
        </Button>
      </div>

      <ReceiptViewerModal open={viewer} src={target ? receiptsApi.url(target.id) : ''} alt={receiptAlt} onClose={() => setViewer(false)} />
      <ConfirmDialog
        open={confirmRemove}
        title="Hapus foto struk?"
        confirmLabel="Hapus foto struk"
        loadingText="Menghapus..."
        loading={removing}
        error={removeError}
        onConfirm={confirmRemoveReceipt}
        onCancel={() => setConfirmRemove(false)}
      >
        <p>Foto struk transaksi ini akan dihapus permanen dari server. Data transaksinya tidak berubah.</p>
      </ConfirmDialog>
    </form>
  );
}

/**
 * Modal tambah (transaction = null) / ubah transaksi, dengan foto struk opsional.
 * Jika belum ada dompet atau kategori, yang tampil adalah arahan untuk membuatnya dulu.
 *  onSaved(transaction, isEdit)   semua selesai
 *  onStored(transaction)          transaksi tersimpan tetapi unggah struk gagal (modal tetap terbuka)
 *  onQueued(item, hadFile)        dicatat offline di antrean
 *  onReceiptChanged()             struk dihapus dari server
 *  onGone(pesan), onStale()       data sudah tidak ada / segarkan pilihan dompet & kategori
 */
export default function TransactionFormModal({
  open,
  transaction,
  wallets,
  categories,
  onClose,
  onSaved,
  onStored,
  onQueued,
  onGone,
  onStale,
  onReceiptChanged,
}) {
  const [busy, setBusy] = useState(false);
  const needWallet = wallets.length === 0;
  const needCategory = categories.length === 0;
  const blocked = needWallet || needCategory;

  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!busy}
      title={blocked ? 'Siapkan dulu data Anda' : transaction ? 'Ubah transaksi' : 'Tambah transaksi'}
      description={blocked ? undefined : 'Catat uang masuk atau keluar dari salah satu dompet Anda.'}
    >
      {blocked ? (
        <div>
          <SetupNotice needWallet={needWallet} needCategory={needCategory} onNavigate={onClose} />
          <div className="mt-4 flex justify-end">
            <Button variant="secondary" onClick={onClose}>
              Tutup
            </Button>
          </div>
        </div>
      ) : (
        <TransactionForm
          transaction={transaction}
          wallets={wallets}
          categories={categories}
          onClose={onClose}
          onSaved={onSaved}
          onStored={onStored}
          onQueued={onQueued}
          onGone={onGone}
          onStale={onStale}
          onReceiptChanged={onReceiptChanged}
          onBusyChange={setBusy}
        />
      )}
    </Modal>
  );
}
