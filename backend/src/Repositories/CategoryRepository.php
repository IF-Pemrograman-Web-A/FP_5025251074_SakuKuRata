<?php
declare(strict_types=1);

namespace SakuKuRata\Repositories;

use PDO;
use Throwable;

/** Satu-satunya tempat query tabel categories. Semua query difilter dengan user_id pemilik. */
final class CategoryRepository
{
    private const SELECT = 'SELECT c.id, c.name, c.type,
            (SELECT COUNT(*) FROM transactions t WHERE t.category_id = c.id) AS transaction_count,
            c.created_at, c.updated_at
        FROM categories c';

    public function __construct(private readonly PDO $pdo)
    {
    }

    /** Jalankan $work dalam satu transaksi database (rollback otomatis jika melempar exception). */
    public function transactional(callable $work): mixed
    {
        $this->pdo->beginTransaction();
        try {
            $result = $work();
            $this->pdo->commit();
            return $result;
        } catch (Throwable $e) {
            if ($this->pdo->inTransaction()) {
                $this->pdo->rollBack();
            }
            throw $e;
        }
    }

    /** @return list<array<string, mixed>> */
    public function listByUser(int $userId, ?string $type = null): array
    {
        $sql = self::SELECT . ' WHERE c.user_id = ?';
        $args = [$userId];
        if ($type !== null) {
            $sql .= ' AND c.type = ?';
            $args[] = $type;
        }
        $stmt = $this->pdo->prepare($sql . ' ORDER BY c.type, c.name');
        $stmt->execute($args);
        return array_map([$this, 'normalize'], $stmt->fetchAll());
    }

    /** @return array<string, mixed>|null */
    public function findOwned(int $id, int $userId): ?array
    {
        $stmt = $this->pdo->prepare(self::SELECT . ' WHERE c.id = ? AND c.user_id = ? LIMIT 1');
        $stmt->execute([$id, $userId]);
        $row = $stmt->fetch();
        return $row ? $this->normalize($row) : null;
    }

    /** Kunci baris kategori (harus di dalam transaksi) agar jenisnya tidak berubah bersamaan dengan pemakaian baru. */
    public function lockOwned(int $id, int $userId): ?array
    {
        $stmt = $this->pdo->prepare('SELECT id, name, type FROM categories WHERE id = ? AND user_id = ? FOR UPDATE');
        $stmt->execute([$id, $userId]);
        return $stmt->fetch() ?: null;
    }

    public function exists(int $userId, string $name, string $type, ?int $exceptId = null): bool
    {
        $sql = 'SELECT 1 FROM categories WHERE user_id = ? AND type = ? AND name = ?';
        $args = [$userId, $type, $name];
        if ($exceptId !== null) {
            $sql .= ' AND id <> ?';
            $args[] = $exceptId;
        }
        $stmt = $this->pdo->prepare($sql . ' LIMIT 1');
        $stmt->execute($args);
        return $stmt->fetchColumn() !== false;
    }

    public function countTransactions(int $categoryId): int
    {
        $stmt = $this->pdo->prepare('SELECT COUNT(*) FROM transactions WHERE category_id = ?');
        $stmt->execute([$categoryId]);
        return (int) $stmt->fetchColumn();
    }

    public function create(int $userId, string $name, string $type): int
    {
        $stmt = $this->pdo->prepare('INSERT INTO categories (user_id, name, type) VALUES (?, ?, ?)');
        $stmt->execute([$userId, $name, $type]);
        return (int) $this->pdo->lastInsertId();
    }

    public function update(int $id, int $userId, string $name, string $type): void
    {
        $stmt = $this->pdo->prepare('UPDATE categories SET name = ?, type = ? WHERE id = ? AND user_id = ?');
        $stmt->execute([$name, $type, $id, $userId]);
    }

    public function delete(int $id, int $userId): void
    {
        $stmt = $this->pdo->prepare('DELETE FROM categories WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $userId]);
    }

    /** @param array<string, mixed> $row */
    private function normalize(array $row): array
    {
        $row['id'] = (int) $row['id'];
        if (isset($row['transaction_count'])) {
            $row['transaction_count'] = (int) $row['transaction_count'];
        }
        return $row;
    }
}
