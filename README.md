# SakuKuRata

Web pencatat keuangan pribadi (Final Project Pemrograman Web, tema T3 Financial Tracker).
Backend PHP 8.1+ (tanpa framework, PDO + MySQL), database MySQL 8 / MariaDB 10.5+, frontend React + Vite + Tailwind CSS v4 + Recharts, dan PWA yang bisa dipasang serta tetap berjalan offline (antrean transaksi di IndexedDB).

Fitur utama: login/registrasi, dompet (tunai, bank, e-wallet), kategori pemasukan/pengeluaran, transaksi dengan filter, ringkasan Dasbor (kartu, grafik pengeluaran per kategori, transaksi terbaru), **foto struk**, serta **mode offline**.

## Tautan dan lampiran

| Item | Tautan / keterangan |
|---|---|
| URL aplikasi online | https://sakukurata.site.je |
| Video demo | https://drive.google.com/file/d/13611PpRDlvSTcCvE0OyC4Ioxn0ZLX41y/view?usp=sharing |
| Laporan PDF | [docs/Laporan-SakuKuRata.pdf](docs/Laporan-SakuKuRata.pdf) |

## Struktur repositori

```
SakuKuRata/
├── backend/
│   ├── public/          <- document root: index.php, .htaccess, hasil build frontend (index.html, assets/, sw.js, manifest)
│   ├── src/
│   │   ├── Core/        Env, Database, Request, Response, Router, RouteParams, Session, Validator, Cors, ErrorHandler, HttpException
│   │   ├── Middleware/  AuthMiddleware, CsrfMiddleware
│   │   ├── Controllers/ Health, Auth, Wallet, Category, Transaction, Receipt, Summary
│   │   ├── Services/    aturan bisnis (Auth, Wallet, Category, Transaction, TransactionFilters, Summary, Receipt, ReceiptStorage)
│   │   ├── Repositories/ query SQL (User, Wallet, Category, Transaction)
│   │   ├── bootstrap.php, routes.php
│   ├── storage/receipts/ foto struk (di luar document root, dilayani lewat API terotorisasi)
│   └── .env.example
├── database/            schema.sql, seed.sql
├── frontend/            React + Vite + Tailwind (lihat frontend/README.md)
├── postman/             koleksi + environment + fixtures untuk uji API
├── docs/                Laporan-SakuKuRata.pdf
├── package.json         script `npm run test:api` (Newman)
├── .htaccess            cadangan SPA/rewrite bila document root tidak bisa diubah ke backend/public
└── .gitignore
```

## ERD

```mermaid
erDiagram
    USERS ||--o{ WALLETS : "memiliki"
    USERS ||--o{ CATEGORIES : "memiliki"
    USERS ||--o{ TRANSACTIONS : "mencatat"
    WALLETS ||--o{ TRANSACTIONS : "dipakai"
    CATEGORIES ||--o{ TRANSACTIONS : "mengelompokkan"

    USERS {
        int id PK
        varchar name
        varchar email UK
        varchar password_hash
        datetime created_at
        datetime updated_at
    }
    WALLETS {
        int id PK
        int user_id FK
        varchar name
        enum type "cash|bank|ewallet"
        bigint initial_balance
        datetime created_at
        datetime updated_at
    }
    CATEGORIES {
        int id PK
        int user_id FK
        varchar name
        enum type "income|expense"
        datetime created_at
        datetime updated_at
    }
    TRANSACTIONS {
        int id PK
        int user_id FK
        int wallet_id FK
        int category_id FK
        bigint amount
        date transaction_date
        varchar note
        varchar receipt_path
        char client_uuid
        datetime created_at
        datetime updated_at
    }
```

Catatan ERD:

- `wallets` unik `(user_id, name)`; `categories` unik `(user_id, type, name)`; `transactions` unik `(user_id, client_uuid)` (NULL boleh berulang).
- FK komposit `transactions(wallet_id, user_id) -> wallets(id, user_id)` dan `transactions(category_id, user_id) -> categories(id, user_id)` dengan `ON DELETE RESTRICT` mencegah transaksi memakai dompet/kategori milik user lain dan mencegah dompet/kategori terhapus saat masih dipakai.
- **Tidak ada kolom saldo.** `WalletRepository` menghitung `balance = initial_balance + total_income - total_expense` dari tabel transaksi (dompet tanpa transaksi tetap muncul lewat `LEFT JOIN`), sehingga tidak membutuhkan hak `CREATE VIEW` di hosting.
- Jenis transaksi (`income`/`expense`) diambil dari kategori; `transactions.amount` selalu positif.
- `receipt_path` hanya menyimpan nama file acak; file aslinya ada di `backend/storage/receipts/` (di luar web root).

## Endpoint API

Semua balasan JSON:

- Sukses: `{ "success": true, "message": "...", "data": ... }`
- Gagal: `{ "success": false, "message": "...", "errors": { "field": "pesan" } }` (errors hanya untuk error validasi/field)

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
| PUT | `/api/categories/{id}` | **ya** | Body `name`; `type` opsional, 409 bila jenis diubah setelah kategori dipakai transaksi |
| DELETE | `/api/categories/{id}` | **ya** | 409 bila kategori masih dipakai transaksi |
| GET | `/api/transactions` | **ya** | Daftar transaksi (terbaru dulu); filter `wallet_id`, `category_id`, `type`, `from`, `to`; paginasi `page`, `per_page` (maks 100) |
| POST | `/api/transactions` | **ya** | Body `wallet_id`, `category_id`, `amount` (bulat > 0), `transaction_date` (YYYY-MM-DD), `note` (opsional), `client_uuid` (opsional) |
| PUT | `/api/transactions/{id}` | **ya** | Ubah semua field di atas (kecuali `client_uuid`) |
| DELETE | `/api/transactions/{id}` | **ya** | Hapus transaksi (file struknya ikut dihapus) |
| POST | `/api/transactions/{id}/receipt` | **ya** | Unggah/ganti foto struk (`multipart/form-data`, field `receipt`; JPG/PNG/WebP, maks 2 MB). Pemilik saja |
| GET | `/api/transactions/{id}/receipt` | **ya** | Tampilkan gambar struk (`Cache-Control: private, no-store`). 404 bila bukan milik user atau belum ada |
| DELETE | `/api/transactions/{id}/receipt` | **ya** | Hapus foto struk (file ikut dihapus) |
| GET | `/api/summary` | **ya** | Ringkasan Dasbor: `total_balance`, `total_income`, `total_expense`, `transaction_count`, `expense_by_category` (`[{category_id, category_name, total, count}]`, terbesar dulu), `recent_transactions` (`?limit=` 1-50, bawaan 10). Filter opsional `wallet_id`, `category_id`, `type`, `from`, `to` |

Aturan penting:

- Data dompet/kategori/transaksi hanya milik user di session. ID milik user lain atau tidak ada selalu dibalas **404** (bukan 403/409), tanpa membocorkan data.
- Request pengubah data (POST/PUT/DELETE) wajib `Content-Type: application/json` atau header `X-Requested-With` (pertahanan CSRF); unggah struk memakai `X-Requested-With`.
- `client_uuid` yang sama untuk user yang sama mengembalikan transaksi lama (200) tanpa membuat data ganda.
- Aturan filter (`/api/summary` dan `/api/transactions`):
  - `total_balance` adalah **saldo saat ini** (semua dompet, atau hanya dompet terpilih); tidak terpengaruh `from`/`to`.
  - `total_income`, `total_expense`, `transaction_count`, `expense_by_category`, dan daftar transaksi mengikuti semua filter (batas tanggal inklusif).
  - Format tanggal salah / `from` > `to` = 422; `wallet_id`/`category_id` milik user lain/tidak ada = 404.
- Aturan transaksi: dompet & kategori harus milik user; nominal bilangan bulat rupiah > 0 (maks Rp 1 triliun); tanggal kalender valid tahun 2000-2100; `note` maks 255 karakter.

Contoh cepat dengan curl:

```bash
curl -c jar -H "Content-Type: application/json" \
  -d '{"email":"demo@sakukurata.test","password":"password123"}' http://127.0.0.1:8000/api/auth/login
curl -b jar http://127.0.0.1:8000/api/auth/me
```

## Menjalankan aplikasi

Syarat: PHP 8.1+ dengan ekstensi `pdo_mysql` (disarankan juga `fileinfo`), MySQL 8 / MariaDB 10.5+, Node.js 20.19+ untuk frontend.

### 1. Database

Di XAMPP/Laragon, `mysql` mungkin belum ada di PATH. Contoh memakai XAMPP:

```bash
# Buat database kosong (sekali saja)
C:\xampp\mysql\bin\mysql.exe -u root -p -e "CREATE DATABASE sakukurata CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Impor struktur lalu data contoh (urutan wajib)
C:\xampp\mysql\bin\mysql.exe -u root -p sakukurata < database/schema.sql
C:\xampp\mysql\bin\mysql.exe -u root -p sakukurata < database/seed.sql
```

Bisa juga lewat phpMyAdmin: buat database `sakukurata`, lalu Import `database/schema.sql`, kemudian Import `database/seed.sql`.

Data contoh berisi akun demo `demo@sakukurata.test` / `password123` dengan 3 dompet, 10 kategori, dan 20 transaksi (November–Desember 2026).

### 2. Backend

```bash
cp backend/.env.example backend/.env   # lalu isi DB_USER, DB_PASS, dan setelan lain
cd backend
php -S 127.0.0.1:8000 -t public public/index.php
```

Cek <http://127.0.0.1:8000/api/health>. Jika `php` belum ada di PATH (umum di Windows/XAMPP), panggil path PHP terpasang, mis. `C:\xampp\php\php.exe -S 127.0.0.1:8000 -t public public/index.php`. Alternatifnya jalankan lewat Apache XAMPP dengan document root diarahkan ke `backend/public` dan `mod_rewrite` aktif.

Isi `.env` penting:

- `APP_ENV=production` dan `APP_DEBUG=false` saat produksi.
- `SESSION_COOKIE_SECURE=true` di produksi (wajib HTTPS).
- `CORS_ALLOWED_ORIGINS` boleh dikosongkan bila frontend dan API satu domain (disarankan), karena proxy Vite sudah meneruskan `/api`.

### 3. Frontend (mode pengembangan)

Di terminal lain, dengan backend tetap berjalan:

```bash
cd frontend
npm install
npm run dev        # buka http://localhost:5173
```

Vite meneruskan `/api` ke `http://127.0.0.1:8000` (lihat `frontend/vite.config.js`), jadi cookie session satu origin dengan frontend dan tidak perlu mengubah CORS.

### 4. Build produksi (frontend masuk ke `backend/public`)

```bash
cd frontend
npm run build      # hasil: ../backend/public/index.html, assets/, icons/, sw.js, manifest.webmanifest
npm run preview    # pratinjau http://localhost:4173 (build + proxy /api)
```

`npm run build` menulis hasil build ke `backend/public` dengan `emptyOutDir: false`, sehingga `index.php` dan `.htaccess` tidak terhapus. Setelah build, seluruh aplikasi (frontend + API) dapat dilayani satu domain dari document root `backend/public`; aturan SPA dan `/api` sudah ada di `backend/public/.htaccess` (file `.htaccess` di root disediakan sebagai cadangan bila document root tidak bisa diubah). Untuk produksi HTTPS, isi `SESSION_COOKIE_SECURE=true` di `backend/.env` dan aktifkan blok redirect HTTPS yang tersedia (masih terkomentar) di `backend/public/.htaccess`.

## Uji API dengan Postman + Newman

Berkas uji ada di folder `postman/`:

- `postman/SakuKuRata.postman_collection.json` — **10 folder, 68 request, 72 test case** otomatis.
- `postman/SakuKuRata.local.postman_environment.json` — environment lokal (`baseUrl = http://127.0.0.1:8000`).
- `postman/fixtures/struk-uji.png` — gambar PNG kecil valid untuk uji unggah struk.
- `postman/fixtures/bukan-gambar.txt` — file teks untuk uji penolakan struk.

Cakupan: health check, register/login/logout dan akses tanpa login, CRUD dompet/kategori/transaksi, validasi input, kartu ringkasan, filter dompet/kategori/tanggal/limit, grafik pengeluaran per kategori, unggah/unduh/tolak/hapus foto struk, penolakan hapus data yang masih dipakai (409), `client_uuid` tidak membuat data ganda, serta isolasi data antar pengguna (404).

Cara menjalankan:

```bash
# dari root project; backend harus berjalan di http://127.0.0.1:8000 dan database sudah diimpor
npm install          # memasang Newman di root project
npm run test:api     # = newman run postman/SakuKuRata.postman_collection.json -e postman/SakuKuRata.local.postman_environment.json
```

- Jalankan dari **root project** agar path fixture (`postman/fixtures/...`) ditemukan.
- Jika backend berjalan di alamat lain: `npx newman run postman/SakuKuRata.postman_collection.json -e postman/SakuKuRata.local.postman_environment.json --env-var "baseUrl=http://alamat-lain:8000"`.
- Koleksi membuat dua pengguna uji baru (email unik) setiap run, sehingga bisa diulang tanpa bentrok dengan akun demo. Data uji akan tertinggal di database (gunakan database pengembangan/uji).
- Di aplikasi Postman: Import collection dan environment, pilih environment `SakuKuRata - Lokal`, lalu jalankan koleksi berurutan lewat Collection Runner. Bila request unggah struk meminta file, pilih manual dari `postman/fixtures/`.

### Hasil pengujian API

| Pengujian | Tanggal | Lingkungan | Request lulus/gagal | Test lulus/gagal | Catatan |
|---|---|---|---|---|---|
| `npm run test:api` (Newman) | 20 Desember 2026 | Windows, PHP 8.2.12 (XAMPP), MySQL 8 (XAMPP), Node.js 26.13.0, backend `http://127.0.0.1:8000` | 68 / 0 | 72 / 0 | 10 folder; durasi total 8,1 dtk; rata-rata respons 47 ms (min 12 ms, maks 167 ms) |
| Postman Collection Runner | 21 Desember 2026 | Windows (Postman Desktop), backend `http://127.0.0.1:8000` | 68 / 0 | 72 / 0 | Semua request dan test lulus |

Total yang diharapkan: 68 request dan 72 test case.

## Mode offline dan PWA

Service worker dan PWA hanya aktif pada **HTTPS** atau `localhost` setelah build/preview (bukan `npm run dev`):

1. `cd frontend && npm run build && npm run preview`, buka `http://localhost:4173` (backend tetap berjalan).
2. Login dan biarkan Dasbor termuat. Di DevTools > Application > Service Workers pastikan service worker aktif.
3. Centang **Offline** di tab Network, lalu muat ulang: aplikasi tetap terbuka dengan data terakhir dan pemberitahuan offline.
4. Tambahkan transaksi tanpa foto struk saat offline (tersimpan di antrean IndexedDB, tampil "Menunggu sinkron"); matikan mode Offline, antrean terkirim otomatis dengan `client_uuid` sehingga tidak dobel.
5. Logout selalu membersihkan data lokal (meminta konfirmasi bila ada transaksi offline yang belum tersinkron).

Request `/api` dan foto struk tidak pernah di-cache oleh service worker (`runtimeCaching: []`, `/api/*` dikecualikan dari fallback navigasi). Saat offline, data terakhir dari IndexedDB ditampilkan; filter, ubah/hapus, dan foto struk membutuhkan internet.

## Aksesibilitas dan checklist Lighthouse

Perbaikan yang sudah diterapkan di kode:

- Skip link "Lewati ke konten utama", landmark `<header>`, `<nav>`, `<main>`, dan judul halaman per halaman.
- Semua input/select berlabel (`label for`), error terhubung lewat `aria-describedby` + `aria-invalid`, fokus dipindah ke input tidak valid pertama.
- Modal memakai `<dialog>` native: fokus terkunci di dalam modal, fokus kembali ke pemicu saat ditutup, Esc menutup (kecuali saat proses simpan), latar tidak bisa diklik.
- Semua gambar punya teks `alt`; ikon dekoratif `aria-hidden="true"`.
- Fokus keyboard terlihat (`:focus-visible`), target sentuh tombol minimal 44px, teks kontras (emerald-700/white = 5,48:1; slate-600/white = 7,58:1), border input lebih tegas.
- Tabel data grafik sebagai alternatif pembaca layar, `prefers-reduced-motion` dihormati, tanpa horizontal overflow di layar sempit.

Checklist (sudah diuji pada 20 Desember 2026):

- [x] Semua halaman dapat dioperasikan hanya dengan keyboard (Tab/Shift+Tab/Enter/Space/Esc).
- [x] Modal menutup dengan Esc dan fokus kembali ke tombol pembuka.
- [x] Urutan fokus di modal tidak keluar ke halaman belakang.
- [x] Setiap input memiliki label yang terbaca; pesan error terbaca pembaca layar.
- [x] Semua gambar struk memiliki `alt` yang menjelaskan isinya.
- [x] Zoom browser 200% dan lebar 360px: tidak ada konten terpotong / scroll horizontal.
- [x] Kontras teks dan batas input cukup (cek dengan Lighthouse/axe DevTools).
- [x] `lang="id"` dan judul tab sesuai halaman.

Cara pengujian: Lighthouse dijalankan pada build produksi (`npm run preview`, `http://localhost:4173`) dengan akun demo, sedangkan checklist manual diuji dengan browser headless (login hanya dengan Tab/Enter, modal `Tambah transaksi` dibuka dengan Enter lalu 25 kali Tab dan Esc, cek `scrollWidth` pada lebar 360px dan viewport 640px untuk simulasi zoom 200%, judul tab, `lang="id"`, serta `alt` gambar).

### Hasil Lighthouse Accessibility

Target skor **≥ 90** untuk setiap halaman. Hasil di bawah ini dari Lighthouse 13.9.1 (kategori Accessibility, Microsoft Edge headless) pada 20 Desember 2026.

| Halaman | Perangkat | Skor Accessibility | Tanggal | Catatan / temuan |
|---|---|---|---|---|
| Login | Mobile | 100 | 20 Desember 2026 | Tanpa temuan |
| Dasbor | Mobile | 100 | 20 Desember 2026 | Awalnya 97 (`definition-list` pada kartu ringkasan), sudah diperbaiki |
| Dompet | Mobile | 100 | 20 Desember 2026 | Awalnya 98 (`heading-order`: h3 di kartu dompet), sudah diperbaiki |
| Kategori | Mobile | 100 | 20 Desember 2026 | Tanpa temuan |
| Dasbor | Desktop | 100 | 20 Desember 2026 | Tanpa temuan |
| Halaman 404 | Mobile | 100 | 20 Desember 2026 | Tanpa temuan |

## Keamanan

- Password di-hash dengan `password_hash` (bcrypt); semua query memakai prepared statement.
- Session cookie `HttpOnly`, `SameSite` (bawaan `Lax`), dan `Secure` dikendalikan lewat `SESSION_COOKIE_SECURE=true` di produksi; `session_regenerate_id` saat login.
- Request pengubah data wajib JSON atau `X-Requested-With` (anti-CSRF), kecuali GET/HEAD/OPTIONS.
- Foto struk diperiksa dari isi file (`getimagesize` + `fileinfo` bila ada), hanya JPG/PNG/WebP maks 2 MB, nama file acak di `backend/storage/receipts/` di luar document root, hanya dilayani lewat API terotorisasi dengan `Cache-Control: private, no-store`.
- Source, `database/`, `backend/storage/`, `.env`, dan folder pengembangan ditolak dari web lewat `.htaccess` di root dan `backend/public`.
- Rate limiting login belum diimplementasikan.

## Keputusan desain

- **Saldo dompet tidak disimpan.** `WalletRepository` menghitung `saldo = saldo awal + pemasukan - pengeluaran` langsung dari transaksi.
- **Jenis transaksi diambil dari kategori** (`income`/`expense`); `amount` selalu positif bilangan bulat rupiah (`BIGINT`).
- **Data hanya milik pemiliknya:** FK komposit `(wallet_id, user_id)` dan `(category_id, user_id)` mencegah transaksi memakai dompet/kategori milik user lain, bahkan jika ada bug di aplikasi.
- **`client_uuid`** (boleh NULL, unik per user) mencegah data ganda saat sinkronisasi offline.
- Dompet/kategori yang masih punya transaksi tidak bisa dihapus (`RESTRICT`); API mengembalikan 409.
- **Deploy:** frontend hasil build disalin ke `backend/public` dan dilayani satu domain dengan `/api` agar cookie `SameSite=Lax` bekerja. Untuk produksi HTTPS, aktifkan `SESSION_COOKIE_SECURE=true` di `backend/.env` dan redirect HTTPS di `backend/public/.htaccess`.

## Penggunaan AI

Claude : https://claude.ai/share/05e0897f-48db-40af-a6f0-37c4ccbadf04
