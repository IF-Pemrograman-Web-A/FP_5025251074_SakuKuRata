import { api, apiUrl } from '../lib/api.js';

export const receiptsApi = {
  /** Alamat gambar struk (butuh login; dipakai sebagai src <img>). */
  url: (transactionId) => apiUrl(`/transactions/${transactionId}/receipt`),
  /** Unggah atau ganti struk. -> transaksi terbaru */
  upload: (transactionId, file) => {
    const form = new FormData();
    form.append('receipt', file);
    return api.post(`/transactions/${transactionId}/receipt`, form).then((data) => data.transaction);
  },
  /** Hapus struk. -> transaksi terbaru */
  remove: (transactionId) => api.delete(`/transactions/${transactionId}/receipt`).then((data) => data.transaction),
};
