import { useRef, useState } from 'react';
import { transactionsApi } from '../../api/transactions.js';
import { CATEGORY_TYPES } from '../../lib/constants.js';
import { ApiError } from '../../lib/api.js';
import { focusFirstInvalid } from '../../lib/dom.js';
import { todayISO } from '../../lib/format.js';
import { pickFieldErrors, validateTransaction } from '../../lib/validators.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import Modal from '../ui/Modal.jsx';
import MoneyField from '../ui/MoneyField.jsx';
import SelectField from '../ui/SelectField.jsx';
import TextField from '../ui/TextField.jsx';
import SetupNotice from './SetupNotice.jsx';

const FIELDS = ['wallet_id', 'category_id', 'amount', 'transaction_date', 'note'];

function TransactionForm({ transaction, wallets, categories, onClose, onSaved, onGone, onStale, onBusyChange }) {
  const isEdit = Boolean(transaction);
  const formRef = useRef(null);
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

  const setField = (name, value) => {
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };
  const handleChange = (event) => setField(event.target.name, event.target.value);

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;

    const clientErrors = validateTransaction(values);
    setFormError('');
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
      const saved = isEdit ? await transactionsApi.update(transaction.id, body) : await transactionsApi.create(body);
      onSaved(saved, isEdit);
    } catch (err) {
      const fieldErrors = err instanceof ApiError ? pickFieldErrors(err.errors, FIELDS) : {};
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        if (err.status === 404) onStale(); // dompet/kategori sudah tidak ada: segarkan pilihan
        focusFirstInvalid(formRef.current);
      } else if (err instanceof ApiError && err.status === 404) {
        onGone(err.message); // transaksi yang diubah sudah dihapus
        return;
      } else {
        setFormError(err.message || 'Gagal menyimpan transaksi. Silakan coba lagi.');
      }
    } finally {
      setLoading(false);
      onBusyChange(false);
    }
  }

  const byType = (type) => categories.filter((c) => c.type === type);

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && <Alert variant="error">{formError}</Alert>}

      <SelectField
        label="Dompet"
        name="wallet_id"
        required
        data-autofocus
        value={values.wallet_id}
        onChange={handleChange}
        error={errors.wallet_id}
      >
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

      <MoneyField
        label="Nominal"
        name="amount"
        placeholder="0"
        required
        value={values.amount}
        onChange={(digits) => setField('amount', digits)}
        error={errors.amount}
      />

      <TextField
        label="Tanggal"
        name="transaction_date"
        type="date"
        required
        value={values.transaction_date}
        onChange={handleChange}
        error={errors.transaction_date}
      />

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

      <p className="sr-only" role="status">
        {loading ? 'Sedang menyimpan transaksi' : ''}
      </p>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Batal
        </Button>
        <Button type="submit" loading={loading} loadingText="Menyimpan...">
          {isEdit ? 'Simpan perubahan' : 'Tambah transaksi'}
        </Button>
      </div>
    </form>
  );
}

/**
 * Modal tambah (transaction = null) / ubah transaksi.
 * Jika belum ada dompet atau kategori, yang tampil adalah arahan untuk membuatnya dulu.
 * onSaved(transaction, isEdit), onGone(pesan), onStale() = segarkan daftar dompet/kategori.
 */
export default function TransactionFormModal({ open, transaction, wallets, categories, onClose, onSaved, onGone, onStale }) {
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
          onGone={onGone}
          onStale={onStale}
          onBusyChange={setBusy}
        />
      )}
    </Modal>
  );
}
