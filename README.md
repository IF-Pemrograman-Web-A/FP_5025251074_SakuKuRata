# SakuKuRata

Web pencatat keuangan pribadi (Final Project Pemrograman Web, tema T3 Financial Tracker).
Tahap ini: fondasi backend (PHP + PDO + MySQL), database, dan **kerangka frontend** (React + Vite + Tailwind) dengan login/register.

Nama repository: `FP_<NRP1>_<NRP2>_SakuKuRata` di organization `IF-Pemrograman-Web`.

## Struktur

```
SakuKuRata/
├── backend/
│   ├── public/          <- document root (index.php, .htaccess)
│   ├── src/
│   │   ├── Core/        Env, Database, Request, Response, Router, RouteParams, Session, Validator, Cors, ErrorHandler
│   │   ├── Middleware/  AuthMiddleware, CsrfMiddleware
│   │   ├── Controllers/ lapisan HTTP (Health, Auth, Wallet, Category)
│   │   ├── Services/    aturan bisnis (Auth, Wallet, Category)
│   │   ├── Repositories/ query SQL (User, Wallet, Category)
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

Data dompet/kategori hanya milik user di session: id milik user lain dibalas **404** (bukan 403/409), dan nama dompet/kategori tidak membedakan huruf besar-kecil. Endpoint berikutnya wajib memakai `AuthMiddleware` (lihat `src/routes.php`) dan selalu memfilter `user_id` dari session.

```bash
curl -c jar -H "Content-Type: application/json" \
  -d '{"email":"demo@sakukurata.test","password":"password123"}' http://127.0.0.1:8000/api/auth/login
curl -b jar http://127.0.0.1:8000/api/auth/me
```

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
