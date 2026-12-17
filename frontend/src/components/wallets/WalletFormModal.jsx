import { useRef, useState } from 'react';
import { walletsApi } from '../../api/wallets.js';
import { WALLET_TYPES } from '../../lib/constants.js';
import { ApiError } from '../../lib/api.js';
import { focusFirstInvalid } from '../../lib/dom.js';
import { pickFieldErrors, validateWallet } from '../../lib/validators.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import Modal from '../ui/Modal.jsx';
import MoneyField from '../ui/MoneyField.jsx';
import SelectField from '../ui/SelectField.jsx';
import TextField from '../ui/TextField.jsx';

const FIELDS = ['name', 'type', 'initial_balance'];

function WalletForm({ wallet, onClose, onSaved, onGone, onBusyChange }) {
  const isEdit = Boolean(wallet);
  const formRef = useRef(null);
  const [values, setValues] = useState({
    name: wallet?.name ?? '',
    type: wallet?.type ?? 'cash',
    initial_balance: wallet ? String(wallet.initial_balance) : '',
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

    const clientErrors = validateWallet(values);
    setFormError('');
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      focusFirstInvalid(formRef.current);
      return;
    }

    const body = {
      name: values.name.trim(),
      type: values.type,
      initial_balance: values.initial_balance === '' ? 0 : Number(values.initial_balance),
    };

    setLoading(true);
    onBusyChange(true);
    try {
      const saved = isEdit ? await walletsApi.update(wallet.id, body) : await walletsApi.create(body);
      onSaved(saved, isEdit);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) {
        onGone(err.message);
        return;
      }
      const fieldErrors = err instanceof ApiError ? pickFieldErrors(err.errors, FIELDS) : {};
      if (Object.keys(fieldErrors).length > 0) {
        setErrors(fieldErrors);
        focusFirstInvalid(formRef.current);
      } else {
        setFormError(err.message || 'Gagal menyimpan dompet. Silakan coba lagi.');
      }
    } finally {
      setLoading(false);
      onBusyChange(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && <Alert variant="error">{formError}</Alert>}
      <TextField
        label="Nama dompet"
        name="name"
        placeholder="Contoh: BCA Tabungan"
        autoComplete="off"
        required
        data-autofocus
        value={values.name}
        onChange={handleChange}
        error={errors.name}
      />
      <SelectField label="Jenis dompet" name="type" required value={values.type} onChange={handleChange} error={errors.type}>
        {WALLET_TYPES.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </SelectField>
      <MoneyField
        label="Saldo awal"
        name="initial_balance"
        placeholder="0"
        hint={isEdit ? 'Mengubah saldo awal ikut mengubah saldo saat ini.' : 'Kosongkan jika dompet baru bersaldo nol.'}
        value={values.initial_balance}
        onChange={(digits) => setField('initial_balance', digits)}
        error={errors.initial_balance}
      />
      <p className="sr-only" role="status">
        {loading ? 'Sedang menyimpan dompet' : ''}
      </p>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Batal
        </Button>
        <Button type="submit" loading={loading} loadingText="Menyimpan...">
          {isEdit ? 'Simpan perubahan' : 'Tambah dompet'}
        </Button>
      </div>
    </form>
  );
}

/** Modal tambah (wallet = null) / ubah dompet. onSaved(wallet, isEdit), onGone(pesan) bila dompet sudah tidak ada. */
export default function WalletFormModal({ open, wallet, onClose, onSaved, onGone }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!busy}
      title={wallet ? 'Ubah dompet' : 'Tambah dompet'}
      description={wallet ? 'Perbarui nama, jenis, atau saldo awal dompet.' : 'Catat dompet tunai, rekening bank, atau e-wallet.'}
    >
      <WalletForm wallet={wallet} onClose={onClose} onSaved={onSaved} onGone={onGone} onBusyChange={setBusy} />
    </Modal>
  );
}
