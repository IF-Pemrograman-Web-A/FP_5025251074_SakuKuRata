// Format angka dan tanggal bergaya Indonesia.
// Nominal = bilangan bulat rupiah. Tanggal di API selalu 'YYYY-MM-DD'.

const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
const compactFormatter = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 });
const percentFormatter = new Intl.NumberFormat('id-ID', { style: 'percent', maximumFractionDigits: 1 });

/** 1500000 -> "Rp 1.500.000", -4000 -> "-Rp 4.000" */
export function formatRupiah(value) {
  const n = Number(value);
  return Number.isFinite(n) ? rupiahFormatter.format(Math.round(n)) : '-';
}

/** 1500000 -> "1.500.000" (tanpa simbol, untuk isi input) */
export function formatNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? numberFormatter.format(Math.round(n)) : '';
}

/** Ringkas untuk sumbu grafik: 1500000 -> "Rp 1,5 jt" */
export function formatCompactRupiah(value) {
  const n = Number(value);
  return Number.isFinite(n) ? `Rp ${compactFormatter.format(n)}` : '-';
}

/** 0.375 -> "37,5%" */
export function formatPercent(ratio) {
  const n = Number(ratio);
  return Number.isFinite(n) ? percentFormatter.format(n) : '-';
}

/** "Rp 1.500.000" / "1.500.000" -> 1500000. Kosong -> null. */
export function parseRupiah(text) {
  const digits = String(text ?? '').replace(/\D/g, '');
  return digits === '' ? null : Number(digits);
}

/** Date -> 'YYYY-MM-DD' memakai zona waktu lokal (bukan UTC). */
export function toISODate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayISO() {
  return toISODate(new Date());
}

/** 'YYYY-MM-DD' -> Date lokal (hindari pergeseran hari akibat UTC). null jika tidak valid. */
export function parseISODate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso ?? ''));
  if (!match) return null;
  const [, y, m, d] = match.map(Number);
  const date = new Date(y, m - 1, d);
  const valid = date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
  return valid ? date : null;
}

const shortDate = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const longDate = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/** '2026-12-16' -> "16 Des 2026" */
export function formatDate(iso) {
  const date = parseISODate(iso);
  return date ? shortDate.format(date) : '-';
}

/** '2026-12-16' -> "Rabu, 16 Desember 2026" */
export function formatDateLong(iso) {
  const date = parseISODate(iso);
  return date ? longDate.format(date) : '-';
}
