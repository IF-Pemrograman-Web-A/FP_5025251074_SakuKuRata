# Frontend SakuKuRata

React (JavaScript) + Vite + Tailwind CSS v4 + React Router. Tema: hijau emerald, latar terang, kartu membulat, font sistem.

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
lib/        api.js (helper fetch + ApiError), format.js (rupiah/tanggal), validators.js, constants.js, dom.js
api/        auth.js, wallets.js, categories.js, transactions.js, summary.js (pemanggilan endpoint)
context/    AuthContext/AuthProvider (status login dari GET /api/auth/me), ToastContext/ToastProvider
hooks/      useAuth, useToast, useApiResource (muat data + loading/error/reload), usePageTitle
components/
  layout/       AppLayout (skip link, header, menu), AuthLayout, ProtectedRoute, PublicOnlyRoute
  ui/           Modal, ConfirmDialog, Button, TextField, SelectField, MoneyField, Badge, Alert, ErrorPanel,
                EmptyState, Skeleton, PageHeader, FullScreenStatus, Logo, icons   <- dipakai ulang di semua halaman
  dashboard/    SummaryCards (+ DashboardSkeleton)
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
- **`useApiResource(fetcher)`**: `{ status, data, error, reload, retry }`; `reload()` memuat ulang tanpa mengosongkan daftar
  (dipakai Dasbor setelah simpan/hapus agar kartu dan daftar langsung berubah tanpa reload halaman).
- Tidak ada `alert`, `confirm`, atau `prompt` bawaan browser di kode aplikasi.

## Dasbor

Tiga kartu (Total Saldo, Pemasukan, Pengeluaran) dan daftar transaksi terbaru berasal dari satu request `GET /api/summary`.
Form transaksi memakai daftar dompet dan kategori (dikelompokkan per jenis); bila salah satunya kosong, modal dan
halaman menampilkan arahan menuju `/dompet` atau `/kategori`.
