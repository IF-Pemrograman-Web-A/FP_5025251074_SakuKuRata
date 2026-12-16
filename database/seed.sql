-- SakuKuRata - data contoh. Jalankan SETELAH schema.sql:
--   mysql -u root -p sakukurata < database/seed.sql
-- Akun demo: demo@sakukurata.test / password123
-- Aman dijalankan ulang: data demo lama dihapus dulu (hanya milik akun demo).

SET NAMES utf8mb4;

-- Bersihkan data demo (urutan: anak dulu, karena FK RESTRICT)
DELETE t FROM transactions t JOIN users u ON u.id = t.user_id WHERE u.email = 'demo@sakukurata.test';
DELETE w FROM wallets      w JOIN users u ON u.id = w.user_id WHERE u.email = 'demo@sakukurata.test';
DELETE c FROM categories   c JOIN users u ON u.id = c.user_id WHERE u.email = 'demo@sakukurata.test';
DELETE FROM users WHERE email = 'demo@sakukurata.test';

-- Akun demo (password: password123, bcrypt)
INSERT INTO users (name, email, password_hash)
VALUES ('Pengguna Demo', 'demo@sakukurata.test', '$2y$10$8b8Qk/Bn94/T7SF./7iueOHl8kyEP/aH/eTQM64Y9LfdVjrLegdue');
SET @uid = LAST_INSERT_ID();

-- 3 dompet
INSERT INTO wallets (user_id, name, type, initial_balance) VALUES
    (@uid, 'Dompet Tunai', 'cash',    500000),
    (@uid, 'BCA Tabungan', 'bank',   5000000),
    (@uid, 'GoPay',        'ewallet', 350000);

-- 10 kategori (3 pemasukan, 7 pengeluaran)
INSERT INTO categories (user_id, name, type) VALUES
    (@uid, 'Gaji',            'income'),
    (@uid, 'Freelance',       'income'),
    (@uid, 'Hadiah',          'income'),
    (@uid, 'Makan & Minuman', 'expense'),
    (@uid, 'Transportasi',    'expense'),
    (@uid, 'Belanja',         'expense'),
    (@uid, 'Tagihan',         'expense'),
    (@uid, 'Hiburan',         'expense'),
    (@uid, 'Kesehatan',       'expense'),
    (@uid, 'Pendidikan',      'expense');

-- 20 transaksi (November - pertengahan Desember 2026). Dompet & kategori dicari lewat nama.
INSERT INTO transactions (user_id, wallet_id, category_id, amount, transaction_date, note)
SELECT @uid, w.id, c.id, s.amount, s.tdate, s.note
FROM (
              SELECT 'BCA Tabungan' AS wallet_name, 'Gaji' AS category_name, 6500000 AS amount, DATE('2026-11-01') AS tdate, 'Gaji bulan November' AS note
    UNION ALL SELECT 'BCA Tabungan', 'Tagihan',          450000, DATE('2026-11-03'), 'Bayar kos'
    UNION ALL SELECT 'Dompet Tunai', 'Makan & Minuman',   28000, DATE('2026-11-04'), 'Makan siang warteg'
    UNION ALL SELECT 'GoPay',        'Transportasi',      22000, DATE('2026-11-05'), 'Ojek online ke kampus'
    UNION ALL SELECT 'BCA Tabungan', 'Tagihan',          175000, DATE('2026-11-08'), 'Internet bulanan'
    UNION ALL SELECT 'GoPay',        'Hiburan',           54000, DATE('2026-11-10'), 'Langganan streaming'
    UNION ALL SELECT 'BCA Tabungan', 'Freelance',       1200000, DATE('2026-11-12'), 'Proyek desain logo'
    UNION ALL SELECT 'Dompet Tunai', 'Belanja',          85000, DATE('2026-11-15'), 'Alat tulis dan fotokopi'
    UNION ALL SELECT 'BCA Tabungan', 'Pendidikan',      350000, DATE('2026-11-18'), 'Buku referensi pemrograman'
    UNION ALL SELECT 'GoPay',        'Makan & Minuman',   46000, DATE('2026-11-21'), 'Kopi dan roti bareng teman'
    UNION ALL SELECT 'Dompet Tunai', 'Kesehatan',         32000, DATE('2026-11-24'), 'Vitamin dan obat flu'
    UNION ALL SELECT 'BCA Tabungan', 'Hadiah',           250000, DATE('2026-11-27'), 'Hadiah ulang tahun dari kakak'
    UNION ALL SELECT 'BCA Tabungan', 'Gaji',            6500000, DATE('2026-12-01'), 'Gaji bulan Desember'
    UNION ALL SELECT 'BCA Tabungan', 'Tagihan',          450000, DATE('2026-12-03'), 'Bayar kos'
    UNION ALL SELECT 'Dompet Tunai', 'Makan & Minuman',   35000, DATE('2026-12-05'), 'Makan malam nasi goreng'
    UNION ALL SELECT 'GoPay',        'Transportasi',      27000, DATE('2026-12-07'), 'Ojek online pulang'
    UNION ALL SELECT 'BCA Tabungan', 'Belanja',          420000, DATE('2026-12-09'), 'Sepatu olahraga'
    UNION ALL SELECT 'GoPay',        'Hiburan',           75000, DATE('2026-12-12'), 'Tiket nonton bioskop'
    UNION ALL SELECT 'Dompet Tunai', 'Makan & Minuman',   24000, DATE('2026-12-14'), 'Sarapan bubur ayam'
    UNION ALL SELECT 'BCA Tabungan', 'Freelance',        800000, DATE('2026-12-15'), 'Revisi desain landing page'
) AS s
JOIN wallets    w ON w.user_id = @uid AND w.name = s.wallet_name
JOIN categories c ON c.user_id = @uid AND c.name = s.category_name;
