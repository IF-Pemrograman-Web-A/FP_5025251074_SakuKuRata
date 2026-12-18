import { api } from '../lib/api.js';
import { toQuery } from '../lib/query.js';

export const summaryApi = {
  /**
   * params (semua opsional): wallet_id, from, to (YYYY-MM-DD), limit (1-50).
   * -> { total_balance, total_income, total_expense, transaction_count,
   *      expense_by_category: [{category_id, category_name, total, count}],
   *      recent_transactions, wallet_id, period }
   * total_balance = saldo saat ini (hanya dompet terpilih bila wallet_id diisi), tidak terpengaruh tanggal.
   */
  get: (params, signal) => api.get(`/summary${toQuery(params)}`, { signal }),
};
