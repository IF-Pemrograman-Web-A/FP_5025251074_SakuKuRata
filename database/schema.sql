-- SakuKuRata - skema database (MySQL 8 / MariaDB 10.5+)
-- Buat database kosong lebih dulu, lalu jalankan file ini di dalam database tersebut:
--   mysql -u root -p sakukurata < database/schema.sql
-- Aman dijalankan ulang (memakai IF NOT EXISTS), tidak menghapus data.

SET NAMES utf8mb4;

-- ---------------------------------------------------------------
-- users: akun pengguna. Password disimpan sebagai hash (bcrypt).
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name          VARCHAR(100) NOT NULL,
    email         VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------
-- wallets: dompet milik satu user. Saldo awal dalam rupiah bulat.
-- Saldo saat ini TIDAK disimpan, dihitung lewat view wallet_balances.
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS wallets (
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id         INT UNSIGNED NOT NULL,
    name            VARCHAR(100) NOT NULL,
    type            ENUM('cash', 'bank', 'ewallet') NOT NULL,
    initial_balance BIGINT NOT NULL DEFAULT 0,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_wallets_user_name (user_id, name),
    UNIQUE KEY uq_wallets_id_user (id, user_id), -- target FK komposit dari transactions
    CONSTRAINT fk_wallets_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_wallets_initial_balance CHECK (initial_balance >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------
-- categories: kategori milik satu user, berjenis income atau expense.
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
    id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id    INT UNSIGNED NOT NULL,
    name       VARCHAR(100) NOT NULL,
    type       ENUM('income', 'expense') NOT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_categories_user_type_name (user_id, type, name),
    UNIQUE KEY uq_categories_id_user (id, user_id), -- target FK komposit dari transactions
    CONSTRAINT fk_categories_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------
-- transactions: satu catatan pemasukan/pengeluaran.
--  - jenis (income/expense) diambil dari kategori, tidak disimpan ganda
--  - amount selalu positif; arah ditentukan oleh jenis kategori
--  - FK komposit (wallet_id, user_id) dan (category_id, user_id) memastikan
--    dompet & kategori selalu milik user yang sama dengan transaksinya
--  - client_uuid: ID dari klien untuk sinkronisasi offline; boleh NULL,
--    unik per user (NULL boleh berulang)
--  - receipt_path: nama file foto struk di backend/storage/receipts (opsional)
--  - wallet/kategori yang masih punya transaksi tidak bisa dihapus (RESTRICT)
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS transactions (
    id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id          INT UNSIGNED NOT NULL,
    wallet_id        INT UNSIGNED NOT NULL,
    category_id      INT UNSIGNED NOT NULL,
    amount           BIGINT UNSIGNED NOT NULL,
    transaction_date DATE NOT NULL,
    note             VARCHAR(255) NULL,
    receipt_path     VARCHAR(255) NULL,
    client_uuid      CHAR(36) NULL,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_transactions_user_client_uuid (user_id, client_uuid),
    KEY idx_transactions_user_date (user_id, transaction_date),
    KEY idx_transactions_wallet (wallet_id),
    KEY idx_transactions_category (category_id),
    CONSTRAINT fk_transactions_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT fk_transactions_wallet FOREIGN KEY (wallet_id, user_id)
        REFERENCES wallets (id, user_id) ON DELETE RESTRICT,
    CONSTRAINT fk_transactions_category FOREIGN KEY (category_id, user_id)
        REFERENCES categories (id, user_id) ON DELETE RESTRICT,
    CONSTRAINT chk_transactions_amount CHECK (amount > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ---------------------------------------------------------------
-- wallet_balances: saldo = saldo awal + total pemasukan - total pengeluaran.
-- Dompet tanpa transaksi tetap muncul (LEFT JOIN) dengan saldo = saldo awal.
-- ---------------------------------------------------------------
CREATE OR REPLACE VIEW wallet_balances AS
SELECT
    w.id AS wallet_id,
    w.user_id,
    w.initial_balance,
    CAST(COALESCE(SUM(CASE WHEN c.type = 'income'  THEN t.amount END), 0) AS SIGNED) AS total_income,
    CAST(COALESCE(SUM(CASE WHEN c.type = 'expense' THEN t.amount END), 0) AS SIGNED) AS total_expense,
    CAST(
        w.initial_balance
        + COALESCE(SUM(CASE WHEN c.type = 'income'  THEN t.amount END), 0)
        - COALESCE(SUM(CASE WHEN c.type = 'expense' THEN t.amount END), 0)
    AS SIGNED) AS balance
FROM wallets w
LEFT JOIN transactions t ON t.wallet_id = w.id
LEFT JOIN categories c   ON c.id = t.category_id
GROUP BY w.id, w.user_id, w.initial_balance;
