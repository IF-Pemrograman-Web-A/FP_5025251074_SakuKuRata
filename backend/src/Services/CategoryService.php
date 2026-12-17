<?php
declare(strict_types=1);

namespace SakuKuRata\Services;

use PDOException;
use SakuKuRata\Core\HttpException;
use SakuKuRata\Core\Validator;
use SakuKuRata\Repositories\CategoryRepository;

/**
 * Aturan bisnis kategori: nama unik per user + jenis, jenis terkunci setelah dipakai transaksi,
 * hapus ditolak bila dipakai transaksi.
 */
final class CategoryService
{
    public const TYPES = ['income', 'expense'];
    private const TYPE_MESSAGE = 'Pilih jenis kategori yang valid (pemasukan atau pengeluaran).';

    public function __construct(private readonly CategoryRepository $categories)
    {
    }

    /** @return list<array<string, mixed>> */
    public function list(int $userId, ?string $type = null): array
    {
        if ($type === '') {
            $type = null;
        }
        if ($type !== null && !in_array($type, self::TYPES, true)) {
            throw new HttpException(422, 'Filter tidak valid.', ['type' => self::TYPE_MESSAGE]);
        }
        return $this->categories->listByUser($userId, $type);
    }

    /** @param array<string, mixed> $input */
    public function create(int $userId, array $input): array
    {
        (new Validator($input))
            ->required('name', 'Nama kategori')->length('name', 'Nama kategori', 1, 100)
            ->oneOf('type', self::TYPE_MESSAGE, self::TYPES)
            ->validate();

        $name = trim((string) $input['name']);
        $type = (string) $input['type'];

        if ($this->categories->exists($userId, $name, $type)) {
            throw $this->duplicate();
        }
        try {
            $id = $this->categories->create($userId, $name, $type);
        } catch (PDOException $e) {
            throw $e->getCode() === '23000' ? $this->duplicate() : $e;
        }
        return $this->categories->findOwned($id, $userId) ?? throw $this->notFound();
    }

    /**
     * Ubah nama (dan jenis, hanya jika belum dipakai transaksi).
     * @param array<string, mixed> $input
     */
    public function update(int $userId, int $id, array $input): array
    {
        $validator = (new Validator($input))
            ->required('name', 'Nama kategori')->length('name', 'Nama kategori', 1, 100);
        if (array_key_exists('type', $input)) {
            $validator->oneOf('type', self::TYPE_MESSAGE, self::TYPES);
        }
        $validator->validate();
        $name = trim((string) $input['name']);

        return $this->categories->transactional(function () use ($userId, $id, $input, $name): array {
            $current = $this->categories->lockOwned($id, $userId) ?? throw $this->notFound();
            $type = array_key_exists('type', $input) ? (string) $input['type'] : (string) $current['type'];

            if ($type !== $current['type']) {
                $used = $this->categories->countTransactions($id);
                if ($used > 0) {
                    $message = "Jenis kategori tidak dapat diubah karena sudah dipakai $used transaksi.";
                    throw new HttpException(409, $message, ['type' => $message]);
                }
            }
            if ($this->categories->exists($userId, $name, $type, $id)) {
                throw $this->duplicate();
            }
            try {
                $this->categories->update($id, $userId, $name, $type);
            } catch (PDOException $e) {
                throw $e->getCode() === '23000' ? $this->duplicate() : $e;
            }
            return $this->categories->findOwned($id, $userId) ?? throw $this->notFound();
        });
    }

    public function delete(int $userId, int $id): void
    {
        $this->categories->findOwned($id, $userId) ?? throw $this->notFound();

        $used = $this->categories->countTransactions($id);
        if ($used > 0) {
            throw new HttpException(409, "Kategori tidak dapat dihapus karena masih dipakai $used transaksi. Hapus atau pindahkan transaksinya terlebih dahulu.");
        }
        try {
            $this->categories->delete($id, $userId);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') {
                throw new HttpException(409, 'Kategori tidak dapat dihapus karena masih dipakai transaksi. Hapus atau pindahkan transaksinya terlebih dahulu.');
            }
            throw $e;
        }
    }

    private function duplicate(): HttpException
    {
        return new HttpException(422, 'Data yang dikirim tidak valid.', ['name' => 'Kategori dengan nama dan jenis ini sudah ada.']);
    }

    private function notFound(): HttpException
    {
        return new HttpException(404, 'Kategori tidak ditemukan.');
    }
}
