<?php
declare(strict_types=1);

namespace SakuKuRata\Repositories;

use PDO;

/** Satu-satunya tempat query tabel transactions. Semua query difilter dengan user_id pemilik. */
final class TransactionRepository
{
    /** Jenis (income/expense) selalu diambil dari kategori, tidak disimpan di transaksi. */
    private const SELECT = 'SELECT t.id, t.wallet_id, w.name AS wallet_name, t.category_id, c.name AS category_name,
            c.type AS type, t.amount, t.transaction_date, t.note, t.client_uuid,
            (t.receipt_path IS NOT NULL) AS has_receipt, t.created_at, t.updated_at
        FROM transactions t
        JOIN wallets w ON w.id = t.wallet_id
        JOIN categories c ON c.id = t.category_id';

    public function __construct(private readonly PDO $pdo)
    {
    }

    /**
     * @param array<string, mixed> $f  kunci opsional: wallet_id, category_id, type, from, to
     * @return array{0: string, 1: list<mixed>}
     */
    private function where(int $userId, array $f): array
    {
        $sql = 't.user_id = ?';
        $args = [$userId];
        if (!empty($f['wallet_id'])) {
            $sql .= ' AND t.wallet_id = ?';
            $args[] = (int) $f['wallet_id'];
        }
        if (!empty($f['category_id'])) {
            $sql .= ' AND t.category_id = ?';
            $args[] = (int) $f['category_id'];
        }
        if (!empty($f['type'])) {
            $sql .= ' AND c.type = ?';
            $args[] = (string) $f['type'];
        }
        if (!empty($f['from'])) {
            $sql .= ' AND t.transaction_date >= ?';
            $args[] = (string) $f['from'];
        }
        if (!empty($f['to'])) {
            $sql .= ' AND t.transaction_date <= ?';
            $args[] = (string) $f['to'];
        }
        return [$sql, $args];
    }

    /**
     * Terbaru dulu (tanggal, lalu ID).
     * @param array<string, mixed> $filters
     * @return list<array<string, mixed>>
     */
    public function list(int $userId, array $filters, int $limit, int $offset = 0): array
    {
        [$where, $args] = $this->where($userId, $filters);
        $limit = max(1, $limit);
        $offset = max(0, $offset);
        $stmt = $this->pdo->prepare(
            self::SELECT . " WHERE $where ORDER BY t.transaction_date DESC, t.id DESC LIMIT $limit OFFSET $offset"
        );
        $stmt->execute($args);
        return array_map([$this, 'normalize'], $stmt->fetchAll());
    }

    /**
     * Jumlah transaksi, total pemasukan, dan total pengeluaran untuk filter yang sama.
     * @param array<string, mixed> $filters
     * @return array{count: int, income: int, expense: int}
     */
    public function totals(int $userId, array $filters): array
    {
        [$where, $args] = $this->where($userId, $filters);
        $stmt = $this->pdo->prepare(
            "SELECT COUNT(*) AS cnt,
                    COALESCE(SUM(CASE WHEN c.type = 'income'  THEN t.amount END), 0) AS income,
                    COALESCE(SUM(CASE WHEN c.type = 'expense' THEN t.amount END), 0) AS expense
             FROM transactions t JOIN categories c ON c.id = t.category_id
             WHERE $where"
        );
        $stmt->execute($args);
        $row = $stmt->fetch();
        return ['count' => (int) $row['cnt'], 'income' => (int) $row['income'], 'expense' => (int) $row['expense']];
    }

    /**
     * Total pengeluaran per kategori (terbesar dulu) untuk filter yang sama. Hanya kategori berjenis expense.
     * @param array<string, mixed> $filters
     * @return list<array{category_id: int, category_name: string, total: int, count: int}>
     */
    public function expenseByCategory(int $userId, array $filters): array
    {
        [$where, $args] = $this->where($userId, $filters);
        $stmt = $this->pdo->prepare(
            "SELECT c.id AS category_id, c.name AS category_name, SUM(t.amount) AS total, COUNT(*) AS cnt
             FROM transactions t JOIN categories c ON c.id = t.category_id
             WHERE $where AND c.type = 'expense'
             GROUP BY c.id, c.name
             ORDER BY total DESC, c.name ASC"
        );
        $stmt->execute($args);
        return array_map(static fn (array $row): array => [
            'category_id' => (int) $row['category_id'],
            'category_name' => (string) $row['category_name'],
            'total' => (int) $row['total'],
            'count' => (int) $row['cnt'],
        ], $stmt->fetchAll());
    }

    /** @return array<string, mixed>|null */
    public function findOwned(int $id, int $userId): ?array
    {
        $stmt = $this->pdo->prepare(self::SELECT . ' WHERE t.id = ? AND t.user_id = ? LIMIT 1');
        $stmt->execute([$id, $userId]);
        $row = $stmt->fetch();
        return $row ? $this->normalize($row) : null;
    }

    /** @return array<string, mixed>|null */
    public function findByClientUuid(int $userId, string $uuid): ?array
    {
        $stmt = $this->pdo->prepare(self::SELECT . ' WHERE t.user_id = ? AND t.client_uuid = ? LIMIT 1');
        $stmt->execute([$userId, $uuid]);
        $row = $stmt->fetch();
        return $row ? $this->normalize($row) : null;
    }

    public function create(
        int $userId,
        int $walletId,
        int $categoryId,
        int $amount,
        string $date,
        ?string $note,
        ?string $clientUuid
    ): int {
        $stmt = $this->pdo->prepare(
            'INSERT INTO transactions (user_id, wallet_id, category_id, amount, transaction_date, note, client_uuid)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$userId, $walletId, $categoryId, $amount, $date, $note, $clientUuid]);
        return (int) $this->pdo->lastInsertId();
    }

    public function update(int $id, int $userId, int $walletId, int $categoryId, int $amount, string $date, ?string $note): void
    {
        $stmt = $this->pdo->prepare(
            'UPDATE transactions SET wallet_id = ?, category_id = ?, amount = ?, transaction_date = ?, note = ?
             WHERE id = ? AND user_id = ?'
        );
        $stmt->execute([$walletId, $categoryId, $amount, $date, $note, $id, $userId]);
    }

    /** Nama file struk (bukan path) milik transaksi, atau null bila belum ada. */
    public function receiptPathOf(int $id, int $userId): ?string
    {
        $stmt = $this->pdo->prepare('SELECT receipt_path FROM transactions WHERE id = ? AND user_id = ? LIMIT 1');
        $stmt->execute([$id, $userId]);
        $value = $stmt->fetchColumn();
        return is_string($value) && $value !== '' ? $value : null;
    }

    public function setReceiptPath(int $id, int $userId, ?string $name): void
    {
        $stmt = $this->pdo->prepare('UPDATE transactions SET receipt_path = ? WHERE id = ? AND user_id = ?');
        $stmt->execute([$name, $id, $userId]);
    }

    public function delete(int $id, int $userId): void
    {
        $stmt = $this->pdo->prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $userId]);
    }

    /** @param array<string, mixed> $row */
    private function normalize(array $row): array
    {
        foreach (['id', 'wallet_id', 'category_id', 'amount'] as $key) {
            $row[$key] = (int) $row[$key];
        }
        $row['has_receipt'] = (bool) $row['has_receipt'];
        return $row;
    }
}
