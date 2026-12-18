// Filter Dasbor: dompet + rentang tanggal. Nilai kosong ('') = tidak difilter.
import { formatDate, parseISODate } from './format.js';

export const EMPTY_FILTERS = Object.freeze({ wallet_id: '', from: '', to: '' });
export const DEFAULT_LIMIT = 10;
export const MAX_LIMIT = 50;

export function hasActiveFilters(filters) {
  return Boolean(filters.wallet_id || filters.from || filters.to);
}

/** Aturan sama dengan backend: format tanggal benar (tahun 2000-2100) dan Dari tidak boleh setelah Sampai. */
export function validateFilters({ from, to }) {
  const errors = {};
  for (const [key, value] of [['from', from], ['to', to]]) {
    if (!value) continue;
    const parsed = parseISODate(value);
    if (!parsed) errors[key] = 'Tanggal tidak valid.';
    else if (parsed.getFullYear() < 2000 || parsed.getFullYear() > 2100) {
      errors[key] = 'Tanggal harus antara tahun 2000 dan 2100.';
    }
  }
  if (!errors.from && !errors.to && from && to && from > to) {
    errors.to = 'Tanggal akhir tidak boleh sebelum tanggal mulai.';
  }
  return errors;
}

/** Parameter query untuk GET /api/summary. */
export function toSummaryParams(filters, limit = DEFAULT_LIMIT) {
  const params = {};
  if (filters.wallet_id) params.wallet_id = filters.wallet_id;
  if (filters.from) params.from = filters.from;
  if (filters.to) params.to = filters.to;
  if (limit !== DEFAULT_LIMIT) params.limit = limit;
  return params;
}

/** "1 Des 2026 - 16 Des 2026" / "Mulai 1 Des 2026" / "Sampai 16 Des 2026" / null jika tanpa tanggal. */
export function describePeriod({ from, to }) {
  if (from && to) return `${formatDate(from)} – ${formatDate(to)}`;
  if (from) return `Mulai ${formatDate(from)}`;
  if (to) return `Sampai ${formatDate(to)}`;
  return null;
}

/** "Dompet: BCA · 1 Des 2026 – 5 Des 2026" atau null jika tidak ada filter. */
export function describeFilters(filters, walletName) {
  const parts = [];
  if (filters.wallet_id) parts.push(`Dompet: ${walletName ?? 'terpilih'}`);
  const period = describePeriod(filters);
  if (period) parts.push(period);
  return parts.length > 0 ? parts.join(' · ') : null;
}
