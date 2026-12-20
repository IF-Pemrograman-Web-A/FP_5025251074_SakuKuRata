<?php
declare(strict_types=1);

namespace SakuKuRata\Services;

use PDOException;
use SakuKuRata\Core\HttpException;
use SakuKuRata\Core\Validator;
use SakuKuRata\Repositories\CategoryRepository;
use SakuKuRata\Repositories\TransactionRepository;
use SakuKuRata\Repositories\WalletRepository;

/**
 * Aturan bisnis transaksi: dompet dan kategori wajib milik user, nominal bulat > 0, tanggal valid,
 * jenis mengikuti kategori, client_uuid mencegah data ganda saat sinkronisasi offline.
 */
final class TransactionService
{
    private const MAX_AMOUNT = 1_000_000_000_000; // Rp 1 triliun
    private const MAX_PER_PAGE = 100;

    private readonly TransactionFilters $filters;

    public function __construct(
        private readonly TransactionRepository $transactions,
        private readonly WalletRepository $wallets,
        private readonly CategoryRepository $categories,
        private readonly ?ReceiptStorage $receipts = null
    ) {
        $this->filters = new TransactionFilters($wallets, $categories);
    }

    /**
     * @param array<string, mixed> $query  wallet_id, category_id, type, from, to, page, per_page
     * @return array{transactions: list<array<string, mixed>>, pagination: array<string, int>}
     */
    public function list(int $userId, array $query): array
    {
        $filters = $this->filters->parse($userId, $query);
        $page = $this->intParam($query, 'page', 1, 1, 1_000_000);
        $perPage = $this->intParam($query, 'per_page', 20, 1, self::MAX_PER_PAGE);

        $total = $this->transactions->totals($userId, $filters)['count'];
        $items = $this->transactions->list($userId, $filters, $perPage, ($page - 1) * $perPage);

        return [
            'transactions' => $items,
            'pagination' => [
                'page' => $page,
                'per_page' => $perPage,
                'total' => $total,
                'total_pages' => max(1, (int) ceil($total / $perPage)),
            ],
        ];
    }

    /**
     * @param array<string, mixed> $input
     * @return array{transaction: array<string, mixed>, created: bool}  created=false bila client_uuid sudah pernah tersimpan
     */
    public function create(int $userId, array $input): array
    {
        $data = $this->validated($input);
        $this->resolveOwned($userId, $data['wallet_id'], $data['category_id']);

        if ($data['client_uuid'] !== null) {
            $existing = $this->transactions->findByClientUuid($userId, $data['client_uuid']);
            if ($existing !== null) {
                return ['transaction' => $existing, 'created' => false];
            }
        }

        try {
            $id = $this->transactions->create(
                $userId,
                $data['wallet_id'],
                $data['category_id'],
                $data['amount'],
                $data['date'],
                $data['note'],
                $data['client_uuid']
            );
        } catch (PDOException $e) {
            if ($e->getCode() !== '23000') {
                throw $e;
            }
            // Dua kemungkinan: UUID yang sama baru saja tersimpan, atau dompet/kategori baru saja dihapus.
            $existing = $data['client_uuid'] !== null ? $this->transactions->findByClientUuid($userId, $data['client_uuid']) : null;
            if ($existing !== null) {
                return ['transaction' => $existing, 'created' => false];
            }
            throw new HttpException(404, 'Dompet atau kategori tidak ditemukan.', [
                'wallet_id' => 'Dompet tidak ditemukan.',
                'category_id' => 'Kategori tidak ditemukan.',
            ]);
        }

        return ['transaction' => $this->transactions->findOwned($id, $userId) ?? throw $this->notFound(), 'created' => true];
    }

    /** @param array<string, mixed> $input */
    public function update(int $userId, int $id, array $input): array
    {
        $this->transactions->findOwned($id, $userId) ?? throw $this->notFound();
        $data = $this->validated($input);
        $this->resolveOwned($userId, $data['wallet_id'], $data['category_id']);

        $this->transactions->update($id, $userId, $data['wallet_id'], $data['category_id'], $data['amount'], $data['date'], $data['note']);
        return $this->transactions->findOwned($id, $userId) ?? throw $this->notFound();
    }

    public function delete(int $userId, int $id): void
    {
        $this->transactions->findOwned($id, $userId) ?? throw $this->notFound();
        $receipt = $this->transactions->receiptPathOf($id, $userId);
        $this->transactions->delete($id, $userId);
        $this->receipts?->delete($receipt); // file struk ikut dihapus bersama transaksinya
    }

    /**
     * @param array<string, mixed> $input
     * @return array{wallet_id: int, category_id: int, amount: int, date: string, note: ?string, client_uuid: ?string}
     */
    private function validated(array $input): array
    {
        (new Validator($input))
            ->positiveId('wallet_id', 'Pilih dompet untuk transaksi ini.')
            ->positiveId('category_id', 'Pilih kategori untuk transaksi ini.')
            ->integer('amount', 'Nominal', 1, self::MAX_AMOUNT, 'Nominal harus lebih dari 0.')
            ->date('transaction_date', 'Tanggal')
            ->optionalText('note', 'Catatan', 255)
            ->optionalUuid('client_uuid', 'Client UUID')
            ->validate();

        $note = is_string($input['note'] ?? null) ? trim($input['note']) : '';
        $uuid = is_string($input['client_uuid'] ?? null) && $input['client_uuid'] !== ''
            ? strtolower($input['client_uuid'])
            : null;

        return [
            'wallet_id' => (int) $input['wallet_id'],
            'category_id' => (int) $input['category_id'],
            'amount' => (int) $input['amount'],
            'date' => trim((string) $input['transaction_date']),
            'note' => $note === '' ? null : $note,
            'client_uuid' => $uuid,
        ];
    }

    /** Dompet dan kategori harus milik user; kalau tidak, 404 dengan keterangan per field. */
    private function resolveOwned(int $userId, int $walletId, int $categoryId): void
    {
        $errors = [];
        if ($this->wallets->findOwned($walletId, $userId) === null) {
            $errors['wallet_id'] = 'Dompet tidak ditemukan.';
        }
        if ($this->categories->findOwned($categoryId, $userId) === null) {
            $errors['category_id'] = 'Kategori tidak ditemukan.';
        }
        if ($errors !== []) {
            $message = count($errors) === 2 ? 'Dompet dan kategori tidak ditemukan.' : reset($errors);
            throw new HttpException(404, $message, $errors);
        }
    }

    /** @param array<string, mixed> $query */
    private function intParam(array $query, string $key, int $default, int $min, int $max): int
    {
        $v = $query[$key] ?? null;
        if ($v === null || $v === '') {
            return $default;
        }
        if (!is_string($v) || !ctype_digit($v) || strlen($v) > 9 || (int) $v < $min || (int) $v > $max) {
            throw new HttpException(422, 'Parameter yang dikirim tidak valid.', [$key => "Nilai $key harus antara $min dan $max."]);
        }
        return (int) $v;
    }

    private function notFound(): HttpException
    {
        return new HttpException(404, 'Transaksi tidak ditemukan.');
    }
}
