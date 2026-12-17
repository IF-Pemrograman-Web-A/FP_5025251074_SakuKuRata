import { useRef, useState } from 'react';
import { categoriesApi } from '../../api/categories.js';
import { CATEGORY_TYPES } from '../../lib/constants.js';
import { ApiError } from '../../lib/api.js';
import { focusFirstInvalid } from '../../lib/dom.js';
import { pickFieldErrors, validateCategory } from '../../lib/validators.js';
import Alert from '../ui/Alert.jsx';
import Button from '../ui/Button.jsx';
import Modal from '../ui/Modal.jsx';
import SelectField from '../ui/SelectField.jsx';
import TextField from '../ui/TextField.jsx';

const FIELDS = ['name', 'type'];

function CategoryForm({ category, defaultType, onClose, onSaved, onGone, onBusyChange }) {
  const isEdit = Boolean(category);
  const typeLocked = isEdit && category.transaction_count > 0; // jenis tidak boleh berubah setelah dipakai
  const formRef = useRef(null);
  const [values, setValues] = useState({
    name: category?.name ?? '',
    type: category?.type ?? defaultType ?? 'expense',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  async function handleSubmit(event) {
    event.preventDefault();
    if (loading) return;

    const clientErrors = validateCategory(values);
    setFormError('');
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      focusFirstInvalid(formRef.current);
      return;
    }

    const body = { name: values.name.trim() };
    if (!typeLocked) body.type = values.type;

    setLoading(true);
    onBusyChange(true);
    try {
      const saved = isEdit ? await categoriesApi.update(category.id, body) : await categoriesApi.create(body);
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
        setFormError(err.message || 'Gagal menyimpan kategori. Silakan coba lagi.');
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
        label="Nama kategori"
        name="name"
        placeholder="Contoh: Makan & Minuman"
        autoComplete="off"
        required
        data-autofocus
        value={values.name}
        onChange={handleChange}
        error={errors.name}
      />
      <SelectField
        label="Jenis kategori"
        name="type"
        required
        value={values.type}
        onChange={handleChange}
        disabled={typeLocked}
        hint={
          typeLocked
            ? `Jenis tidak dapat diubah karena sudah dipakai ${category.transaction_count} transaksi.`
            : undefined
        }
        error={errors.type}
      >
        {CATEGORY_TYPES.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </SelectField>
      <p className="sr-only" role="status">
        {loading ? 'Sedang menyimpan kategori' : ''}
      </p>
      <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Batal
        </Button>
        <Button type="submit" loading={loading} loadingText="Menyimpan...">
          {isEdit ? 'Simpan perubahan' : 'Tambah kategori'}
        </Button>
      </div>
    </form>
  );
}

/** Modal tambah (category = null) / ubah kategori. defaultType mengisi jenis awal saat menambah. */
export default function CategoryFormModal({ open, category, defaultType, onClose, onSaved, onGone }) {
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      open={open}
      onClose={onClose}
      dismissible={!busy}
      title={category ? 'Ubah kategori' : 'Tambah kategori'}
      description={category ? 'Perbarui nama kategori.' : 'Kelompokkan pemasukan atau pengeluaran Anda.'}
    >
      <CategoryForm
        category={category}
        defaultType={defaultType}
        onClose={onClose}
        onSaved={onSaved}
        onGone={onGone}
        onBusyChange={setBusy}
      />
    </Modal>
  );
}
