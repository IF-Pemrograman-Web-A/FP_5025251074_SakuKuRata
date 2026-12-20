# Frontend SakuKuRata

React (JavaScript) + Vite + Tailwind CSS v4 + React Router + Recharts + idb + vite-plugin-pwa.
Tema: hijau emerald, latar terang, kartu membulat, font sistem.

## Menjalankan

Syarat: Node.js 20.19+ dan backend sudah berjalan di `http://127.0.0.1:8000` (lihat README utama).

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173 (service worker nonaktif di mode dev)
npm run build      # hasil build disalin ke ../backend/public (index.html, assets/, sw.js, manifest.webmanifest)
npm run preview    # http://localhost:4173, uji PWA/offline di sini
```

Vite meneruskan `/api` ke `http://127.0.0.1:8000` (lihat `vite.config.js`), sehingga cookie session satu origin
dengan frontend dan tidak perlu CORS. Untuk deploy, sajikan frontend dan `/api` dari domain yang sama lewat **HTTPS**
(syarat service worker) dan arahkan semua path non-file kecuali `/api` ke `index.html` (SPA fallback).

### Mencoba mode offline

1. `npm run build && npm run preview`, buka `http://localhost:4173`, login, dan biarkan Dasbor termuat.
2. DevTools > Application > Service Workers: pastikan aktif. Lalu centang **Offline** (Network).
3. Muat ulang: aplikasi tetap terbuka dengan data terakhir dan pemberitahuan offline. Tambahkan transaksi (tanpa struk),
   lalu matikan mode Offline: antrean terkirim otomatis.

## Struktur `src/`

```
lib/        api.js (helper fetch, ApiError, deteksi koneksi), format.js, validators.js, constants.js,
            filters.js, query.js, dom.js, uuid.js, receipt.js (aturan file struk),
            offlineDb.js (IndexedDB via idb), offlineData.js (ambil data + cache), offlineSummary.js (hitung antrean)
api/        auth.js, wallets.js, categories.js, transactions.js, summary.js, receipts.js
context/    AuthProvider (sesi, pemulihan offline, 401, logout), OfflineProvider (koneksi, antrean, sinkronisasi),
            ToastProvider
hooks/      useAuth, useOffline, useToast, useApiResource, useReloadOnReconnect, usePageTitle
components/
  layout/       AppLayout, OfflineBanner, AuthLayout, ProtectedRoute, PublicOnlyRoute
  ui/           Modal, ConfirmDialog, Button, TextField, SelectField, MoneyField, Badge, Alert, ErrorPanel,
                EmptyState, Skeleton, PageHeader, FullScreenStatus, Logo, icons, moreIcons
  dashboard/    DashboardFilters, SummaryCards, ExpenseSection, ExpenseBarChart (Recharts, lazy)
  transactions/ TransactionItem, TransactionFormModal, ReceiptField, ReceiptViewerModal, FailedSyncList, SetupNotice
  wallets/      WalletCard, WalletFormModal
  categories/   CategoryRow, CategoryFormModal
pages/      LoginPage, RegisterPage, DashboardPage, WalletsPage, CategoriesPage, NotFoundPage
```

## Konvensi

- **Semua request API lewat `lib/api.js`**: cookie ikut terkirim, body JSON otomatis (FormData untuk unggah struk),
  hasilnya `data` dari balasan, kegagalan berupa `ApiError` (`message`, `status`, `errors`; `status 0` = gagal terhubung).
- **Nominal** = bilangan bulat rupiah (`formatRupiah`), **tanggal** = `YYYY-MM-DD` (`formatDate`).
- **Aksesibilitas:** skip link, label di setiap input, error terhubung lewat `aria-describedby`, fokus pindah ke
  input yang salah, judul halaman per halaman, target sentuh minimal 44px, semua gambar punya `alt`.
- Tidak ada `alert`, `confirm`, atau `prompt` bawaan browser: pakai `Modal`, `ConfirmDialog`, dan `useToast()`.

## Foto struk

`ReceiptField` memvalidasi jenis dan ukuran (maks 2 MB) sebelum unggah, menampilkan pratinjau ber-`alt` dengan tombol
"Hapus pilihan", dan saat mengubah transaksi menampilkan struk tersimpan dengan tombol Lihat dan Hapus struk. Urutan simpan:
transaksi dulu, baru struk. Jika unggah gagal, transaksi **sudah tersimpan**; modal tetap terbuka dengan pesan yang
jelas dan tombol "Coba unggah lagi" yang hanya mengulang unggahan (tidak membuat transaksi kedua). Daftar transaksi
menandai transaksi yang punya struk dengan label "Struk".

## Offline dan PWA

- **Cache tampilan:** service worker (Workbox `generateSW`) hanya men-precache file tampilan. `runtimeCaching` sengaja kosong
  dan `/api/*` masuk `navigateFallbackDenylist`, jadi API dan foto struk tidak pernah disimpan di cache service worker.
- **Data terakhir per user** di IndexedDB (`lib/offlineDb.js`): sesi (profil), `summary`, `transactions`, `wallets`, `categories`.
  Hanya tampilan tanpa filter yang disimpan; offline selalu menampilkan salinan itu.
- **Sesi:** internet/server mati tidak melempar ke login; profil tersimpan dipakai untuk membuka aplikasi. Setelah online,
  sesi diperiksa ulang; hanya 401 yang membersihkan data lokal dan meminta login.
- **Antrean offline:** tambah transaksi (tanpa struk) disimpan dengan `client_uuid`, tampil "Menunggu sinkron", dan ikut
  dihitung di kartu/grafik (`lib/offlineSummary.js`). Sinkronisasi berjalan otomatis saat online, satu per satu:
  sukses = dihapus dari antrean; 4xx = ditandai gagal (alasan ditampilkan, bisa dibuang); gagal terhubung/5xx = tetap menunggu
  dan dicoba lagi. Edit, hapus, filter, dan unggah struk membutuhkan internet.
- **Logout** membersihkan semua data lokal, juga saat offline (dengan konfirmasi bila ada transaksi yang belum tersinkron).

## Dasbor

Kartu, grafik, dan daftar berasal dari satu request `GET /api/summary` dan berubah tanpa reload saat filter diterapkan.
Total Saldo = saldo saat ini (hanya dompet terpilih bila ada), tidak terpengaruh tanggal. Grafik batang pengeluaran per
kategori dimuat malas dan punya tabel "Lihat data grafik" untuk pembaca layar.
