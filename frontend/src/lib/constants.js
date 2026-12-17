export const WALLET_TYPES = [
  { value: 'cash', label: 'Tunai' },
  { value: 'bank', label: 'Bank' },
  { value: 'ewallet', label: 'E-Wallet' },
];

export const CATEGORY_TYPES = [
  { value: 'income', label: 'Pemasukan' },
  { value: 'expense', label: 'Pengeluaran' },
];

// Batas nominal rupiah (sama dengan backend): Rp 1 triliun
export const MAX_INITIAL_BALANCE = 1_000_000_000_000;
export const MAX_AMOUNT = 1_000_000_000_000;

const labelOf = (list) => (value) => list.find((item) => item.value === value)?.label ?? value;
export const walletTypeLabel = labelOf(WALLET_TYPES);
export const categoryTypeLabel = labelOf(CATEGORY_TYPES);
