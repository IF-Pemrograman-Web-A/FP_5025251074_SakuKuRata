<?php
declare(strict_types=1);

namespace SakuKuRata\Services;

use SakuKuRata\Core\HttpException;
use SakuKuRata\Core\Validator;
use SakuKuRata\Repositories\CategoryRepository;
use SakuKuRata\Repositories\WalletRepository;

/**
 * Membaca dan memvalidasi filter dari query string (dipakai daftar transaksi dan ringkasan):
 * wallet_id, category_id, type, from, to. Format salah = 422; dompet/kategori bukan milik user = 404.
 */
final class TransactionFilters
{
    public function __construct(
        private readonly WalletRepository $wallets,
        private readonly CategoryRepository $categories
    ) {
    }

    /**
     * @param array<string, mixed> $query
     * @return array{wallet_id: ?int, category_id: ?int, type: ?string, from: ?string, to: ?string}
     */
    public function parse(int $userId, array $query): array
    {
        $filters = ['wallet_id' => null, 'category_id' => null, 'type' => null, 'from' => null, 'to' => null];
        $errors = [];

        foreach (['wallet_id' => 'Filter dompet', 'category_id' => 'Filter kategori'] as $key => $label) {
            $v = $query[$key] ?? null;
            if ($v === null || $v === '') {
                continue;
            }
            if (!is_string($v) || !ctype_digit($v) || strlen($v) > 10 || (int) $v < 1) {
                $errors[$key] = "$label tidak valid.";
            } else {
                $filters[$key] = (int) $v;
            }
        }

        $type = $query['type'] ?? null;
        if ($type !== null && $type !== '') {
            if (!is_string($type) || !in_array($type, CategoryService::TYPES, true)) {
                $errors['type'] = 'Jenis harus income atau expense.';
            } else {
                $filters['type'] = $type;
            }
        }

        foreach (['from' => 'Tanggal awal', 'to' => 'Tanggal akhir'] as $key => $label) {
            $v = $query[$key] ?? null;
            if ($v === null || $v === '') {
                continue;
            }
            if (!is_string($v) || !Validator::isValidDate($v)) {
                $errors[$key] = "$label harus berupa tanggal yang valid (format YYYY-MM-DD).";
            } else {
                $filters[$key] = $v;
            }
        }
        if ($filters['from'] !== null && $filters['to'] !== null && $filters['from'] > $filters['to']) {
            $errors['to'] = 'Tanggal akhir tidak boleh sebelum tanggal awal.';
        }
        if ($errors !== []) {
            throw new HttpException(422, 'Filter yang dikirim tidak valid.', $errors);
        }

        $missing = [];
        if ($filters['wallet_id'] !== null && $this->wallets->findOwned($filters['wallet_id'], $userId) === null) {
            $missing['wallet_id'] = 'Dompet tidak ditemukan.';
        }
        if ($filters['category_id'] !== null && $this->categories->findOwned($filters['category_id'], $userId) === null) {
            $missing['category_id'] = 'Kategori tidak ditemukan.';
        }
        if ($missing !== []) {
            throw new HttpException(404, 'Dompet atau kategori tidak ditemukan.', $missing);
        }
        return $filters;
    }
}
