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
lib/        api.js (helper fetch + ApiError), format.js, validators.js, constants.js, dom.js
api/        auth.js, wallets.js, categories.js (pemanggilan endpoint)
context/    AuthContext/AuthProvider (status login dari /api/auth/me), ToastContext
hooks/      useAuth, useToast, useApiResource (muat data GET + loading/error/reload), usePageTitle
components/
  layout/     AppLayout (skip link, header, menu), AuthLayout, ProtectedRoute, PublicOnlyRoute
  ui/         Modal, ConfirmDialog, ToastProvider, Button, TextField, SelectField, MoneyField,
              Alert, Badge, Skeleton, EmptyState, PageHeader, FullScreenStatus, Logo, icons
  wallets/    WalletCard, WalletFormModal
  categories/ CategoryRow, CategoryFormModal
pages/      LoginPage, RegisterPage, DashboardPage, WalletsPage, CategoriesPage, NotFoundPage
```

## Komponen yang bisa dipakai ulang

- **`<Modal open onClose title>`**: memakai `<dialog>` native (fokus terkunci, Esc menutup, fokus kembali ke pemicu).
  Isi hanya dirender saat terbuka sehingga state form otomatis ter-reset. Beri `data-autofocus` pada elemen
  yang harus difokus lebih dulu; `dismissible={false}` saat sedang menyimpan.
- **`<ConfirmDialog open title onConfirm onCancel loading error>`**: pengganti `window.confirm`; `error` menampilkan alasan gagal di dalam dialog.
- **`useToast()`**: `toast.success(msg)`, `toast.error(msg)`, `toast.info(msg)`; diumumkan ke pembaca layar, bisa ditutup manual.
- **`useApiResource(fetcher)`**: `{ data, status, error, reload, retry }`; `reload()` menyegarkan daftar tanpa kilatan loading.
- **`<MoneyField>`** (nominal rupiah bulat terformat), **`<SelectField>`**, **`<TextField>`**: berlabel, error terhubung via `aria-describedby`.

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
- **`useApiResource(fetcher)`**: `{ status, data, error, reload, retry }`; `reload()` memuat ulang tanpa mengosongkan daftar.
- Tidak ada `alert`, `confirm`, atau `prompt` bawaan browser di kode aplikasi.
