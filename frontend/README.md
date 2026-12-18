# Frontend SakuKuRata

React (JavaScript) + Vite + Tailwind CSS v4 + React Router + Recharts. Tema: hijau emerald, latar terang, kartu membulat, font sistem.

## Menjalankan

Syarat: Node.js 20.19+ dan backend sudah berjalan di `http://127.0.0.1:8000` (lihat README utama).

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # hasil build di frontend/dist
```

Vite meneruskan `/api` ke `http://127.0.0.1:8000` (lihat `vite.config.js`), sehingga cookie session satu origin
dengan frontend dan tidak perlu CORS. Untuk deploy, sajikan frontend dan `/api` dari domain yang sama dan arahkan
semua path non-file ke `index.html` (SPA fallback).

## Struktur `src/`

```
lib/        api.js (helper fetch + ApiError), format.js (rupiah/tanggal/persen), validators.js, constants.js,
            filters.js (filter Dasbor), query.js (?a=b), dom.js
api/        auth.js, wallets.js, categories.js, transactions.js, summary.js (pemanggilan endpoint)
context/    AuthContext/AuthProvider (status login dari GET /api/auth/me), ToastContext/ToastProvider
hooks/      useAuth, useToast, useApiResource (muat data + loading/error/reload), usePageTitle
components/
  layout/       AppLayout (skip link, header, menu), AuthLayout, ProtectedRoute, PublicOnlyRoute
  ui/           Modal, ConfirmDialog, Button, TextField, SelectField, MoneyField, Badge, Alert, ErrorPanel,
                EmptyState, Skeleton, PageHeader, FullScreenStatus, Logo, icons   <- dipakai ulang di semua halaman
  dashboard/    DashboardFilters, SummaryCards (+ DashboardSkeleton), ExpenseSection, ExpenseBarChart (Recharts, lazy)
  transactions/ TransactionItem, TransactionFormModal, SetupNotice
  wallets/      WalletCard, WalletFormModal
  categories/   CategoryRow, CategoryFormModal
pages/      LoginPage, RegisterPage, DashboardPage, WalletsPage, CategoriesPage, NotFoundPage
```

## Konvensi

- **Semua request API lewat `lib/api.js`** (`api.get/post/put/patch/delete`): cookie ikut terkirim, body JSON otomatis,
  hasilnya `data` dari balasan, kegagalan berupa `ApiError` (`message`, `status`, `errors` per field).
  Balasan 401 saat sedang login = sesi habis -> pengguna dikembalikan ke `/login` dengan pemberitahuan.
- **Nominal** = bilangan bulat rupiah, tampil lewat `formatRupiah()`. **Tanggal** = `YYYY-MM-DD`, tampil lewat `formatDate()`.
- **Aksesibilitas:** skip link, label di setiap input, error terhubung lewat `aria-describedby`, fokus pindah ke
  input yang salah, fokus keyboard terlihat, judul halaman berbeda per halaman, target sentuh minimal 44px.

## Komponen yang dipakai ulang

- **`Modal`** (elemen `<dialog>` bawaan: fokus terkunci, Esc menutup, fokus kembali ke pemicu). Beri `data-autofocus` pada elemen yang harus difokus pertama.
- **`ConfirmDialog`** pengganti `confirm()`: `open`, `title`, `onConfirm`, `onCancel`, `loading`, `error`. Fokus awal di tombol Batal.
- **`useToast()`** pengganti `alert()`: `toast.success('...')`, `toast.error('...')`, `toast.info('...')`.
- **`useApiResource(fetcher)`**: `{ status, data, error, errorStatus, errorFields, reload, retry }`.
  Data lama dipertahankan saat memuat ulang; fetcher yang berganti (mis. filter) memicu request baru dan membatalkan yang lama.
  `reload()` memuat ulang tanpa status loading (dipakai setelah simpan/hapus).
- Tidak ada `alert`, `confirm`, atau `prompt` bawaan browser di kode aplikasi.

## Dasbor

Semua yang tampil (tiga kartu, grafik, daftar transaksi) berasal dari satu request `GET /api/summary` dan berubah
tanpa reload saat filter diterapkan.

- **Filter:** pilihan dompet + tanggal Dari/Sampai + tombol Terapkan/Reset. Tanggal terbalik ditolak dengan pesan di bawah
  input "Sampai" sebelum request dikirim. Filter yang berlaku diumumkan lewat teks "Filter aktif" (`aria-live`).
- **Total Saldo** = saldo saat ini (hanya dompet terpilih bila ada), tidak terpengaruh tanggal. **Pemasukan**, **Pengeluaran**,
  grafik, dan daftar mengikuti semua filter.
- **Grafik batang** pengeluaran per kategori (Recharts, emerald, tooltip rupiah) dimuat malas sebagai chunk terpisah.
  Tabel "Lihat data grafik" memuat angka yang sama untuk pembaca layar; grafik sendiri punya `aria-label` ringkas.
  Jika belum ada pengeluaran, tampil pesan, bukan grafik kosong.
- Tidak ada hasil -> pesan jelas + tombol Reset filter. Daftar menampilkan 10 transaksi; "Tampilkan lebih banyak" menambah
  10 hingga maksimal 50.
