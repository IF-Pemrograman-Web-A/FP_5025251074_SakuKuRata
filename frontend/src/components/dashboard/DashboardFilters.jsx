import { useEffect, useRef, useState } from 'react';
import { focusFirstInvalid } from '../../lib/dom.js';
import { validateFilters } from '../../lib/filters.js';
import Button from '../ui/Button.jsx';
import SelectField from '../ui/SelectField.jsx';
import TextField from '../ui/TextField.jsx';

/**
 * Filter Dasbor: pilihan dompet + tanggal Dari/Sampai. Nilai baru baru berlaku setelah klik Terapkan.
 * applied = filter yang sedang berlaku (sumber kebenaran, dipegang halaman); Reset mengosongkan semuanya.
 * disabled (saat offline): seluruh isian dan tombol dinonaktifkan karena filter butuh internet.
 */
export default function DashboardFilters({ wallets, applied, onApply, onReset, loading = false, disabled = false }) {
  const formRef = useRef(null);
  const [draft, setDraft] = useState(applied);
  const [errors, setErrors] = useState({});

  // Selaraskan isian dengan filter yang berlaku (mis. setelah Reset dari tempat lain).
  useEffect(() => {
    setDraft(applied);
    setErrors({});
  }, [applied]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setDraft((prev) => ({ ...prev, [name]: value }));
    // Pesan "tanggal terbalik" hilang begitu salah satu tanggal diubah
    setErrors((prev) => ({ ...prev, [name]: undefined, ...(name === 'from' || name === 'to' ? { to: undefined } : {}) }));
  };

  function handleSubmit(event) {
    event.preventDefault();
    const found = validateFilters(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      focusFirstInvalid(formRef.current);
      return;
    }
    onApply(draft);
  }

  return (
    <form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
      aria-label="Filter ringkasan"
      className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:p-5"
    >
      <fieldset disabled={disabled} className="min-w-0 border-0 p-0 disabled:opacity-60">
        <legend className="sr-only">Pilih dompet dan rentang tanggal</legend>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SelectField label="Dompet" name="wallet_id" value={draft.wallet_id} onChange={handleChange} error={errors.wallet_id}>
            <option value="">Semua dompet</option>
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </SelectField>
          <TextField label="Dari" name="from" type="date" value={draft.from} onChange={handleChange} error={errors.from} />
          <TextField label="Sampai" name="to" type="date" value={draft.to} onChange={handleChange} error={errors.to} />
        </div>
        <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="secondary" onClick={onReset}>
            Reset
          </Button>
          <Button type="submit" loading={loading} loadingText="Menerapkan...">
            Terapkan
          </Button>
        </div>
      </fieldset>
      {disabled && <p className="mt-3 text-sm font-medium text-amber-900">Filter dinonaktifkan saat offline. Data terakhir yang tampil tanpa filter.</p>}
    </form>
  );
}
