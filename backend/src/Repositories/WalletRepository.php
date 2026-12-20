<?php
declare(strict_types=1);

namespace SakuKuRata\Repositories;

use PDO;

/** Satu-satunya tempat query tabel wallets. Semua query difilter dengan user_id pemilik. */
final class WalletRepository
{
    /** Saldo dihitung langsung dari transaksi: saldo awal + pemasukan - pengeluaran. */
    private const SELECT = 'SELECT w.id, w.name, w.type, w.initial_balance,
            COALESCE(b.total_income, 0) AS total_income,
            COALESCE(b.total_expense, 0) AS total_expense,
            CAST(w.initial_balance + COALESCE(b.total_income, 0) - COALESCE(b.total_expense, 0) AS SIGNED) AS balance,
            (SELECT COUNT(*) FROM transactions t WHERE t.wallet_id = w.id) AS transaction_count,
            w.created_at, w.updated_at
        FROM wallets w
        LEFT JOIN (
            SELECT t.wallet_id,
                   CAST(COALESCE(SUM(CASE WHEN c.type = \'income\' THEN t.amount END), 0) AS SIGNED) AS total_income,
                   CAST(COALESCE(SUM(CASE WHEN c.type = \'expense\' THEN t.amount END), 0) AS SIGNED) AS total_expense
            FROM transactions t
            JOIN categories c ON c.id = t.category_id
            GROUP BY t.wallet_id
        ) b ON b.wallet_id = w.id';

    public function __construct(private readonly PDO $pdo)
    {
    }

    /** @return list<array<string, mixed>> */
    public function listByUser(int $userId): array
    {
        $stmt = $this->pdo->prepare(self::SELECT . ' WHERE w.user_id = ? ORDER BY w.name');
        $stmt->execute([$userId]);
        return array_map([$this, 'normalize'], $stmt->fetchAll());
    }

    /** @return array<string, mixed>|null */
    public function findOwned(int $id, int $userId): ?array
    {
        $stmt = $this->pdo->prepare(self::SELECT . ' WHERE w.id = ? AND w.user_id = ? LIMIT 1');
        $stmt->execute([$id, $userId]);
        $row = $stmt->fetch();
        return $row ? $this->normalize($row) : null;
    }

    public function nameExists(int $userId, string $name, ?int $exceptId = null): bool
    {
        $sql = 'SELECT 1 FROM wallets WHERE user_id = ? AND name = ?';
        $args = [$userId, $name];
        if ($exceptId !== null) {
            $sql .= ' AND id <> ?';
            $args[] = $exceptId;
        }
        $stmt = $this->pdo->prepare($sql . ' LIMIT 1');
        $stmt->execute($args);
        return $stmt->fetchColumn() !== false;
    }

    public function countTransactions(int $walletId): int
    {
        $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM transactions WHERE wallet_id = ?');
        $stmt->execute([$walletId]);
        return (int) $stmt->fetchColumn();
    }

    public function create(int $userId, string $name, string $type, int $initialBalance): int
    {
        $stmt = $this->pdo->prepare('INSERT INTO wallets (user_id, name, type, initial_balance) VALUES (?, ?, ?, ?)');
        $stmt->execute([$userId, $name, $type, $initialBalance]);
        return (int) $this->pdo->lastInsertId();
    }

    public function update(int $id, int $userId, string $name, string $type, int $initialBalance): void
    {
        $stmt = $this->pdo->prepare(
            'UPDATE wallets SET name = ?, type = ?, initial_balance = ? WHERE id = ? AND user_id = ?'
        );
        $stmt->execute([$name, $type, $initialBalance, $id, $userId]);
    }

    public function delete(int $id, int $userId): void
    {
        $stmt = $this->pdo->prepare('DELETE FROM wallets WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $userId]);
    }

    /** @param array<string, mixed> $row */
    private function normalize(array $row): array
    {
        foreach (['id', 'initial_balance', 'total_income', 'total_expense', 'balance', 'transaction_count'] as $key) {
            $row[$key] = (int) $row[$key];
        }
        return $row;
    }
}
