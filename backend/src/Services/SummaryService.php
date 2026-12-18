<?php
declare(strict_types=1);

namespace SakuKuRata\Services;

use SakuKuRata\Core\HttpException;
use SakuKuRata\Repositories\CategoryRepository;
use SakuKuRata\Repositories\TransactionRepository;
use SakuKuRata\Repositories\WalletRepository;

/** Ringkasan untuk Dasbor: saldo, pemasukan, pengeluaran, pengeluaran per kategori, dan transaksi terbaru. */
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
     * Filter opsional (query string): wallet_id, from, to (YYYY-MM-DD), serta category_id dan type.
     *
     * - total_balance  = saldo SAAT INI. Semua dompet bila wallet_id kosong, hanya dompet itu bila dipilih.
     *                    Tidak terpengaruh tanggal (from/to) maupun filter lain.
     * - total_income, total_expense, transaction_count, expense_by_category, recent_transactions
     *                    mengikuti SEMUA filter.
     *
     * @param array<string, mixed> $query  filter + limit (1-50, bawaan 10)
     */
    public function summary(int $userId, array $query): array
    {
        $filters = $this->filters->parse($userId, $query);
        $limit = $this->limit($query);

        $totals = $this->transactions->totals($userId, $filters);

        return [
            'total_balance' => $this->currentBalance($userId, $filters['wallet_id']),
            'total_income' => $totals['income'],
            'total_expense' => $totals['expense'],
            'transaction_count' => $totals['count'],
            'expense_by_category' => $this->transactions->expenseByCategory($userId, $filters),
            'recent_transactions' => $this->transactions->list($userId, $filters, $limit),
            'wallet_id' => $filters['wallet_id'],
            'period' => ['from' => $filters['from'], 'to' => $filters['to']],
        ];
    }

    private function currentBalance(int $userId, ?int $walletId): int
    {
        if ($walletId !== null) {
            $wallet = $this->wallets->findOwned($walletId, $userId)
                ?? throw new HttpException(404, 'Dompet tidak ditemukan.', ['wallet_id' => 'Dompet tidak ditemukan.']);
            return (int) $wallet['balance'];
        }
        return (int) array_sum(array_column($this->wallets->listByUser($userId), 'balance'));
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
