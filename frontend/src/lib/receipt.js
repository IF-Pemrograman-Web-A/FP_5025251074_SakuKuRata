// Aturan foto struk di sisi klien (server tetap memeriksa isi file sebenarnya).
export const RECEIPT_MAX_BYTES = 2 * 1024 * 1024; // 2 MB
export const RECEIPT_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const RECEIPT_ACCEPT = RECEIPT_TYPES.join(',');

const mb = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });

/** 1572864 -> "1,5 MB" */
export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${mb.format(bytes / 1024)} KB`;
  return `${mb.format(bytes / (1024 * 1024))} MB`;
}

/** Pesan error untuk file yang tidak boleh dipilih, atau null jika boleh. */
export function validateReceiptFile(file) {
  const extensionOk = /\.(jpe?g|png|webp)$/i.test(file.name);
  const typeOk = file.type ? RECEIPT_TYPES.includes(file.type) : extensionOk;
  if (!typeOk) return 'Format file tidak didukung. Gunakan foto JPG, PNG, atau WebP.';
  if (file.size === 0) return 'File kosong. Pilih foto struk yang benar.';
  if (file.size > RECEIPT_MAX_BYTES) {
    return `Ukuran file ${formatBytes(file.size)} melebihi batas 2 MB. Coba kecilkan fotonya.`;
  }
  return null;
}
