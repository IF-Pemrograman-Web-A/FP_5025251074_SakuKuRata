// Menyesuaikan ringkasan Dasbor dengan transaksi yang masih menunggu sinkron (antrean offline),
// supaya kartu, grafik, dan daftar langsung mencerminkan transaksi yang baru dicatat.
// Hanya item berstatus 'pending' yang dihitung; yang 'failed' (ditolak server) diabaikan.

/** Item antrean -> bentuk transaksi untuk ditampilkan di daftar (ditandai pending). */
export function pendingToTransaction(item) {
  return {
    id: `pending-${item.client_uuid}`,
    pending: true,
    client_uuid: item.client_uuid,
    wallet_id: item.payload.wallet_id,
    wallet_name: item.display.wallet_name,
    category_id: item.payload.category_id,
    category_name: item.display.category_name,
    type: item.display.type,
    amount: item.payload.amount,
    transaction_date: item.payload.transaction_date,
    note: item.payload.note ?? null,
    has_receipt: false,
  };
}

const inRange = (date, f) => (!f.from || date >= f.from) && (!f.to || date <= f.to);
const total = (items, type) => items.filter((q) => q.display.type === type).reduce((s, q) => s + q.payload.amount, 0);

/**
 * Aturan sama dengan backend:
 *  - saldo: semua dompet, atau hanya dompet terpilih; tidak terpengaruh tanggal
 *  - pemasukan, pengeluaran, jumlah, grafik, dan daftar: mengikuti dompet + rentang tanggal
 */
export function applyPendingToSummary(summary, queue, filters = {}) {
  if (!summary) return summary;
  const pending = queue.filter((q) => q.status === 'pending');
  if (pending.length === 0) return summary;

  const f = { wallet_id: filters.wallet_id || '', from: filters.from || '', to: filters.to || '' };
  const forBalance = pending.filter((q) => !f.wallet_id || String(q.payload.wallet_id) === String(f.wallet_id));
  const forView = forBalance.filter((q) => inRange(q.payload.transaction_date, f));

  const byCategory = new Map((summary.expense_by_category ?? []).map((c) => [c.category_id, { ...c }]));
  for (const q of forView.filter((x) => x.display.type === 'expense')) {
    const row = byCategory.get(q.payload.category_id) ?? {
      category_id: q.payload.category_id,
      category_name: q.display.category_name,
      total: 0,
      count: 0,
    };
    row.total += q.payload.amount;
    row.count += 1;
    byCategory.set(row.category_id, row);
  }

  const pendingRows = forView.map(pendingToTransaction);
  // urut tanggal terbaru; yang menunggu sinkron di depan jika tanggalnya sama (sort bersifat stabil)
  const recent = [...pendingRows, ...(summary.recent_transactions ?? [])].sort((a, b) =>
    b.transaction_date.localeCompare(a.transaction_date),
  );

  return {
    ...summary,
    total_balance: summary.total_balance + total(forBalance, 'income') - total(forBalance, 'expense'),
    total_income: summary.total_income + total(forView, 'income'),
    total_expense: summary.total_expense + total(forView, 'expense'),
    transaction_count: summary.transaction_count + forView.length,
    expense_by_category: [...byCategory.values()].sort((a, b) => b.total - a.total || a.category_name.localeCompare(b.category_name)),
    recent_transactions: recent,
  };
}
