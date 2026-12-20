# SakuKuRata

Web pencatat keuangan pribadi (Final Project Pemrograman Web, tema T3 Financial Tracker).
Tahap ini: backend (PHP + PDO + MySQL), database, frontend (React + Vite + Tailwind) dengan login/register, Dompet, Kategori, Transaksi, ringkasan Dasbor dengan filter dan grafik, **foto struk**, serta **PWA yang bisa dipasang dan tetap jalan offline** (antrean transaksi di IndexedDB).

Nama repository: `FP_<NRP1>_<NRP2>_SakuKuRata` di organization `IF-Pemrograman-Web`.

## Struktur

```
SakuKuRata/
├── backend/
│   ├── public/          <- document root (index.php, .htaccess)
│   ├── src/
│   │   ├── Core/        Env, Database, Request, Response, Router, RouteParams, Session, Validator, Cors, ErrorHandler
│   │   ├── Middleware/  AuthMiddleware, CsrfMiddleware
│   │   ├── Controllers/ lapisan HTTP (Health, Auth, Wallet, Category, Transaction, Summary)
│   │   ├── Services/    aturan bisnis (Auth, Wallet, Category, Transaction, Summary, TransactionFilters)
│   │   ├── Repositories/ query SQL (User, Wallet, Category, Transaction)
│   │   ├── bootstrap.php, routes.php
│   ├── storage/receipts/ foto struk (di luar document root, dilayani lewat API terotorisasi)
│   └── .env.example
├── database/            schema.sql, seed.sql
├── frontend/            React + Vite + Tailwind (lihat frontend/README.md)
└── .gitignore
```

## Menjalankan

Syarat: PHP 8.1+ (ekstensi `pdo_mysql`), MySQL 8 / MariaDB 10.5+.

```bash
# 1. Buat database dan user (sekali saja)
mysql -u root -p -e "CREATE DATABASE sakukurata CHARACTER SET utf8mb4;"

# 2. Impor struktur dan data contoh
mysql -u root -p sakukurata < database/schema.sql
mysql -u root -p sakukurata < database/seed.sql

# 3. Konfigurasi
cp backend/.env.example backend/.env      # lalu isi DB_USER dan DB_PASS

# 4. Jalankan server pengembangan
cd backend
C:\xampp\php\php.exe -S 127.0.0.1:8000 -t public public/index.php
```

Cek: <http://127.0.0.1:8000/api/health>. Akun demo: `demo@sakukurata.test` / `password123`.

### Frontend

Di terminal lain (backend harus tetap berjalan):

```bash
cd frontend
npm install
npm run dev        # buka http://localhost:5173
```

Proxy Vite meneruskan `/api` ke `http://127.0.0.1:8000`, jadi tidak ada pengaturan CORS yang perlu diubah.

Di XAMPP/Apache arahkan document root ke `backend/public` (`.htaccess` sudah disediakan, aktifkan `mod_rewrite`).
Di Nginx pakai `try_files $uri /index.php?$query_string;`.

## Endpoint

Balasan selalu JSON: `{ success, message, data }` atau `{ success:false, message, errors:{field:pesan} }`.

| Method | Path | Login | Keterangan |
|---|---|---|---|
| GET | `/api/health` | tidak | Status API dan database (503 jika DB mati) |
| POST | `/api/auth/register` | tidak | Body `name`, `email`, `password` (min 8). Otomatis login |
| POST | `/api/auth/login` | tidak | Body `email`, `password` |
| POST | `/api/auth/logout` | tidak | Menghapus session |
| GET | `/api/auth/me` | **ya** | User yang sedang login |
| GET | `/api/wallets` | **ya** | Daftar dompet + saldo saat ini (`balance`), `total_balance`, jumlah transaksi per dompet |
| POST | `/api/wallets` | **ya** | Body `name`, `type` (`cash`/`bank`/`ewallet`), `initial_balance` (rupiah bulat, 0 sampai 1 triliun) |
| PUT | `/api/wallets/{id}` | **ya** | Ubah `name`, `type`, `initial_balance` (ketiganya wajib) |
| DELETE | `/api/wallets/{id}` | **ya** | 409 bila dompet masih dipakai transaksi |
| GET | `/api/categories` | **ya** | Daftar kategori; saring dengan `?type=income` atau `?type=expense` |
| POST | `/api/categories` | **ya** | Body `name`, `type` (`income`/`expense`) |
| PUT | `/api/categories/{id}` | **ya** | Body `name`; `type` opsional, 409 bila kategori sudah dipakai transaksi |
| DELETE | `/api/categories/{id}` | **ya** | 409 bila kategori masih dipakai transaksi |
| GET | `/api/transactions` | **ya** | Daftar transaksi (terbaru dulu); filter `wallet_id`, `from`, `to` (juga `category_id`, `type`); paginasi `page`, `per_page` (maks 100) |
| POST | `/api/transactions` | **ya** | Body `wallet_id`, `category_id`, `amount` (bulat > 0), `transaction_date` (YYYY-MM-DD), `note` (opsional), `client_uuid` (opsional) |
| PUT | `/api/transactions/{id}` | **ya** | Ubah semua field di atas (kecuali `client_uuid`) |
| DELETE | `/api/transactions/{id}` | **ya** | Hapus transaksi |
| POST | `/api/transactions/{id}/receipt` | **ya** | Unggah/ganti foto struk (`multipart/form-data`, field `receipt`; JPG/PNG/WebP, maks 2 MB). Pemilik saja |
| GET | `/api/transactions/{id}/receipt` | **ya** | Tampilkan gambar struk (`Cache-Control: private, no-store`). 404 bila bukan milik user atau belum ada |
| DELETE | `/api/transactions/{id}/receipt` | **ya** | Hapus foto struk (file ikut dihapus) |
| GET | `/api/summary` | **ya** | Ringkasan Dasbor: `total_balance`, `total_income`, `total_expense`, `transaction_count`, `expense_by_category` (`[{category_id, category_name, total, count}]`, terbesar dulu), `recent_transactions` (`?limit=` 1-50, bawaan 10). Filter opsional `wallet_id`, `from`, `to` (juga `category_id`, `type`) |

Data dompet/kategori hanya milik user di session: id milik user lain dibalas **404** (bukan 403/409), dan nama dompet/kategori tidak membedakan huruf besar-kecil. Endpoint berikutnya wajib memakai `AuthMiddleware` (lihat `src/routes.php`) dan selalu memfilter `user_id` dari session.

Aturan transaksi:
- Dompet dan kategori harus milik user. Jika bukan (atau tidak ada) balasannya **404** dengan `errors.wallet_id` / `errors.category_id`; transaksi milik user lain juga **404**.
- Jenis (pemasukan/pengeluaran) **mengikuti jenis kategori** dan tidak dikirim dari klien. Nominal bilangan bulat rupiah > 0 (maks Rp 1 triliun), tanggal harus ada di kalender (tahun 2000-2100), catatan maksimal 255 karakter.
- `client_uuid` (opsional, unik per user): mengirim UUID yang sama lagi mengembalikan transaksi lama (200) tanpa membuat data ganda. Disiapkan untuk sinkronisasi offline.
- Saldo dompet dan ringkasan selalu dihitung dari transaksi, tidak ada saldo yang disimpan.

Aturan filter (`/api/summary` dan `/api/transactions`):
- `total_balance` adalah **saldo saat ini**: semua dompet, atau hanya dompet itu jika `wallet_id` diisi. **Tidak terpengaruh `from`/`to`.**
- `total_income`, `total_expense`, `transaction_count`, `expense_by_category`, dan daftar transaksi mengikuti **semua** filter (dompet + rentang tanggal; batas tanggal inklusif).
- `from`/`to` berformat `YYYY-MM-DD` dan harus tanggal kalender yang valid (tahun 2000-2100), `from` tidak boleh lebih besar dari `to` (**422** dengan `errors.from`/`errors.to`). Boleh diisi salah satu saja.
- `wallet_id` milik user lain atau tidak ada dibalas **404** (`errors.wallet_id`), tanpa membocorkan data apa pun.

```bash
curl -c jar -H "Content-Type: application/json" \
  -d '{"email":"demo@sakukurata.test","password":"password123"}' http://127.0.0.1:8000/api/auth/login
curl -b jar http://127.0.0.1:8000/api/auth/me
```

## Foto struk

- File disimpan di `backend/storage/receipts/` (di luar document root) dengan **nama acak** (`<32 heksadesimal>.jpg|png|webp`). Tidak ada URL langsung ke folder itu; gambar hanya dilayani lewat `GET /api/transactions/{id}/receipt` setelah login dan hanya untuk pemilik transaksi.
- Isi file diperiksa dari byte-nya (`getimagesize` + `fileinfo`), **bukan** ekstensi atau `Content-Type` kiriman klien. Hanya JPG, PNG, dan WebP sampai **2 MB**. SVG (bisa berisi skrip), teks, GIF/BMP, file kosong, dan file palsu ditolak dengan pesan jelas (422; terlalu besar = 413). Ekstensi file disimpan sesuai isi, bukan nama asli.
- Struk diganti = file lama dihapus; transaksi dihapus = file struknya ikut dihapus. File baru disimpan dulu sebelum yang lama dihapus, sehingga kegagalan di tengah jalan tidak menghilangkan struk yang ada.
- Pengaturan server: `upload_max_filesize` minimal 2M dan `post_max_size` minimal 3M di PHP (bawaan PHP sudah cukup). Di Nginx tambahkan `client_max_body_size 3m;` (bawaannya 1 MB akan menolak unggahan 2 MB).

## Offline dan PWA

- Aplikasi bisa dipasang (manifest + ikon 192x192, 512x512, dan maskable) dan file tampilannya di-cache oleh service worker (`vite-plugin-pwa`). **Request `/api` dan foto struk tidak pernah di-cache**: tidak ada runtime caching, dan alamat `/api/*` dikecualikan dari fallback navigasi.
- Service worker hanya aktif di **HTTPS** (atau `localhost`). Coba lewat `npm run build && npm run preview` (bukan `npm run dev`).
- Data terakhir (profil, ringkasan, transaksi terbaru, dompet, kategori) disimpan per user di IndexedDB. Saat offline, data itu ditampilkan dengan pemberitahuan; filter, ubah/hapus, dan foto struk dinonaktifkan. Internet mati **tidak** melempar pengguna ke login; hanya balasan 401 yang membersihkan data lokal dan meminta login.
- Transaksi baru tanpa struk tetap bisa dicatat offline: disimpan di antrean IndexedDB dengan `client_uuid`, tampil "Menunggu sinkron", dan ikut dihitung di kartu serta grafik. Saat online antrean dikirim satu per satu; UUID yang sudah pernah masuk dijawab server dengan transaksi lama sehingga tidak dobel. Yang ditolak server ditandai gagal dan bisa dibuang.
- **Logout selalu membersihkan semua data lokal** (profil, cache, antrean), juga saat offline.

## Keputusan desain

- **Saldo dompet tidak disimpan.** View `wallet_balances` menghitung `saldo = saldo awal + pemasukan - pengeluaran`.
- **Jenis transaksi diambil dari kategori** (`income`/`expense`); `amount` selalu positif, bilangan bulat rupiah (`BIGINT`).
- **Data hanya milik pemiliknya:** FK komposit `(wallet_id, user_id)` dan `(category_id, user_id)` mencegah transaksi
  memakai dompet/kategori milik user lain, bahkan jika ada bug di aplikasi.
- **`client_uuid`** (boleh NULL, unik per user) disiapkan untuk sinkronisasi offline: kirim ulang UUID yang sama tidak membuat data ganda.
- Dompet/kategori yang masih punya transaksi tidak bisa dihapus (`RESTRICT`); API nanti mengembalikan 409.
- Keamanan: password di-hash (`password_hash`), semua query prepared statement, session cookie `HttpOnly` + `SameSite`
  (+ `Secure` saat `APP_ENV=production`), `session_regenerate_id` saat login, request pengubah data wajib JSON atau
  `X-Requested-With` (anti-CSRF). Rate limiting login belum ada.
- Deploy: sebaiknya frontend dan API satu domain (mis. `/api`) agar cookie `SameSite=Lax` bekerja.

## Penggunaan AI

(Wajib diisi: tuliskan prompt yang dipakai atau tempel link percakapan yang dibagikan.)
