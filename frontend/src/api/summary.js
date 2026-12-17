import { api } from '../lib/api.js';

export const summaryApi = {
  /**
   * -> { total_balance, total_income, total_expense, transaction_count, recent_transactions, period }
   * Dipakai langsung sebagai fetcher useApiResource (referensi fungsi stabil).
   */
  get: (signal) => api.get('/summary', { signal }),
};
