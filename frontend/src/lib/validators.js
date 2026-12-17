// Validasi sisi klien (aturan dibuat sama dengan backend) agar pesan error muncul seketika.
import { CATEGORY_TYPES, MAX_AMOUNT, MAX_INITIAL_BALANCE, WALLET_TYPES } from './constants.js';
import { formatNumber, parseISODate } from './format.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// bcrypt hanya membaca 72 byte pertama password
const byteLength = (text) => new TextEncoder().encode(text).length;

export function validateLogin({ email, password }) {
  const errors = {};
  if (!email.trim()) errors.email = 'Email wajib diisi.';
  else if (!EMAIL_RE.test(email.trim())) errors.email = 'Format email tidak valid.';
  if (!password) errors.password = 'Password wajib diisi.';
  return errors;
}

export function validateRegister({ name, email, password, confirmPassword }) {
  const errors = {};
  const cleanName = name.trim();
  if (!cleanName) errors.name = 'Nama wajib diisi.';
  else if (cleanName.length < 2 || cleanName.length > 100) errors.name = 'Nama harus 2 sampai 100 karakter.';

  if (!email.trim()) errors.email = 'Email wajib diisi.';
  else if (!EMAIL_RE.test(email.trim())) errors.email = 'Format email tidak valid.';

  if (!password) errors.password = 'Password wajib diisi.';
  else if (password.length < 8) errors.password = 'Password minimal 8 karakter.';
  else if (byteLength(password) > 72) errors.password = 'Password terlalu panjang (maksimal 72 byte).';

  if (!confirmPassword) errors.confirmPassword = 'Ulangi password Anda.';
  else if (password && confirmPassword !== password) errors.confirmPassword = 'Konfirmasi password tidak sama.';
  return errors;
}

/** initial_balance = string digit; kosong dianggap 0. */
export function validateWallet({ name, type, initial_balance: initialBalance }) {
  const errors = {};
  const cleanName = name.trim();
  if (!cleanName) errors.name = 'Nama dompet wajib diisi.';
  else if (cleanName.length > 100) errors.name = 'Nama dompet maksimal 100 karakter.';

  if (!WALLET_TYPES.some((t) => t.value === type)) errors.type = 'Pilih jenis dompet.';

  if (initialBalance !== '' && Number(initialBalance) > MAX_INITIAL_BALANCE) {
    errors.initial_balance = `Saldo awal maksimal Rp ${formatNumber(MAX_INITIAL_BALANCE)}.`;
  }
  return errors;
}

export function validateCategory({ name, type }) {
  const errors = {};
  const cleanName = name.trim();
  if (!cleanName) errors.name = 'Nama kategori wajib diisi.';
  else if (cleanName.length > 100) errors.name = 'Nama kategori maksimal 100 karakter.';

  if (!CATEGORY_TYPES.some((t) => t.value === type)) errors.type = 'Pilih jenis kategori.';
  return errors;
}

/** wallet_id/category_id = string ('' = belum dipilih), amount = string digit, transaction_date = 'YYYY-MM-DD'. */
export function validateTransaction({ wallet_id: walletId, category_id: categoryId, amount, transaction_date: date, note }) {
  const errors = {};
  if (!walletId) errors.wallet_id = 'Pilih dompet.';
  if (!categoryId) errors.category_id = 'Pilih kategori.';

  if (amount === '' || Number(amount) < 1) errors.amount = 'Nominal harus lebih dari 0.';
  else if (Number(amount) > MAX_AMOUNT) errors.amount = `Nominal maksimal Rp ${formatNumber(MAX_AMOUNT)}.`;

  const parsed = parseISODate(date);
  if (!date) errors.transaction_date = 'Tanggal wajib diisi.';
  else if (!parsed) errors.transaction_date = 'Tanggal tidak valid.';
  else if (parsed.getFullYear() < 2000 || parsed.getFullYear() > 2100) {
    errors.transaction_date = 'Tanggal harus antara tahun 2000 dan 2100.';
  }

  if (note.trim().length > 255) errors.note = 'Catatan maksimal 255 karakter.';
  return errors;
}

/** Ambil hanya error per-field yang dikenal form dari ApiError (422/404/409). */
export function pickFieldErrors(apiErrors, fields) {
  const picked = {};
  for (const field of fields) {
    if (typeof apiErrors?.[field] === 'string') picked[field] = apiErrors[field];
  }
  return picked;
}
