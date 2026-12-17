<?php
declare(strict_types=1);

namespace SakuKuRata\Services;

use SakuKuRata\Core\HttpException;
use SakuKuRata\Repositories\CategoryRepository;
use SakuKuRata\Repositories\TransactionRepository;
use SakuKuRata\Repositories\WalletRepository;

/** Ringkasan untuk Dasbor: saldo, pemasukan, pengeluaran, dan transaksi terbaru. */
final class SummaryService
{
    private const DEFAULT_LIMIT = 10;
    private const MAX_LIMIT = 50;

    private readonly TransactionFilters $filters;

    public function __construct(
        private readonly TransactionRepository $transactions,
        private readonly WalletRepository $wallets,
        CategoryRepository $categories
    ) {
        $this->filters = new TransactionFilters($wallets, $categories);
    }

    /**
     * total_balance = jumlah saldo semua dompet (seluruh waktu: saldo awal + pemasukan - pengeluaran).
     * total_income / total_expense / transaction_count / recent_transactions mengikuti filter
     * opsional (from, to, wallet_id, category_id, type); tanpa filter = seluruh waktu.
     *
     * @param array<string, mixed> $query  filter + limit (1-50, bawaan 10)
     */
    public function summary(int $userId, array $query): array
    {
        $filters = $this->filters->parse($userId, $query);
        $limit = $this->limit($query);

        $balance = array_sum(array_column($this->wallets->listByUser($userId), 'balance'));
        $totals = $this->transactions->totals($userId, $filters);

        return [
            'total_balance' => (int) $balance,
            'total_income' => $totals['income'],
            'total_expense' => $totals['expense'],
            'transaction_count' => $totals['count'],
            'recent_transactions' => $this->transactions->list($userId, $filters, $limit),
            'period' => ['from' => $filters['from'], 'to' => $filters['to']],
        ];
    }

    /** @param array<string, mixed> $query */
    private function limit(array $query): int
    {
        $v = $query['limit'] ?? null;
        if ($v === null || $v === '') {
            return self::DEFAULT_LIMIT;
        }
        if (!is_string($v) || !ctype_digit($v) || strlen($v) > 3 || (int) $v < 1 || (int) $v > self::MAX_LIMIT) {
            throw new HttpException(422, 'Parameter yang dikirim tidak valid.', ['limit' => 'Limit harus antara 1 dan ' . self::MAX_LIMIT . '.']);
        }
        return (int) $v;
    }
}
