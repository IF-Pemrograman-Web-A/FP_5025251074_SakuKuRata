export const WALLET_TYPES = [
  { value: 'cash', label: 'Tunai' },
  { value: 'bank', label: 'Bank' },
  { value: 'ewallet', label: 'E-Wallet' },
];

export const CATEGORY_TYPES = [
  { value: 'income', label: 'Pemasukan' },
  { value: 'expense', label: 'Pengeluaran' },
];

export const MAX_INITIAL_BALANCE = 1_000_000_000_000; // Rp 1 triliun, sama dengan backend

const labelOf = (list) => (value) => list.find((item) => item.value === value)?.label ?? value;
export const walletTypeLabel = labelOf(WALLET_TYPES);
export const categoryTypeLabel = labelOf(CATEGORY_TYPES);
