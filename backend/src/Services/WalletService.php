<?php
declare(strict_types=1);

namespace SakuKuRata\Services;

use PDOException;
use SakuKuRata\Core\HttpException;
use SakuKuRata\Core\Validator;
use SakuKuRata\Repositories\WalletRepository;

/** Aturan bisnis dompet: validasi, nama unik per user, hapus ditolak bila dipakai transaksi. */
final class WalletService
{
    public const TYPES = ['cash', 'bank', 'ewallet'];
    private const MAX_INITIAL_BALANCE = 1_000_000_000_000; // Rp 1 triliun

    public function __construct(private readonly WalletRepository $wallets)
    {
    }

    /** @return array{wallets: list<array<string, mixed>>, total_balance: int} */
    public function list(int $userId): array
    {
        $wallets = $this->wallets->listByUser($userId);
        return [
            'wallets' => $wallets,
            'total_balance' => array_sum(array_column($wallets, 'balance')),
        ];
    }

    /** @param array<string, mixed> $input */
    public function create(int $userId, array $input): array
    {
        [$name, $type, $initial] = $this->validated($input);
        if ($this->wallets->nameExists($userId, $name)) {
            throw $this->duplicateName();
        }
        try {
            $id = $this->wallets->create($userId, $name, $type, $initial);
        } catch (PDOException $e) {
            throw $e->getCode() === '23000' ? $this->duplicateName() : $e;
        }
        return $this->wallets->findOwned($id, $userId) ?? throw $this->notFound();
    }

    /** @param array<string, mixed> $input */
    public function update(int $userId, int $id, array $input): array
    {
        $this->wallets->findOwned($id, $userId) ?? throw $this->notFound();
        [$name, $type, $initial] = $this->validated($input);
        if ($this->wallets->nameExists($userId, $name, $id)) {
            throw $this->duplicateName();
        }
        try {
            $this->wallets->update($id, $userId, $name, $type, $initial);
        } catch (PDOException $e) {
            throw $e->getCode() === '23000' ? $this->duplicateName() : $e;
        }
        return $this->wallets->findOwned($id, $userId) ?? throw $this->notFound();
    }

    public function delete(int $userId, int $id): void
    {
        $this->wallets->findOwned($id, $userId) ?? throw $this->notFound();

        $used = $this->wallets->countTransactions($id);
        if ($used > 0) {
            throw new HttpException(409, "Dompet tidak dapat dihapus karena masih dipakai $used transaksi. Hapus atau pindahkan transaksinya terlebih dahulu.");
        }
        try {
            $this->wallets->delete($id, $userId);
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') { // transaksi baru masuk saat penghapusan (FK RESTRICT)
                throw new HttpException(409, 'Dompet tidak dapat dihapus karena masih dipakai transaksi. Hapus atau pindahkan transaksinya terlebih dahulu.');
            }
            throw $e;
        }
    }

    /**
     * @param array<string, mixed> $input
     * @return array{0: string, 1: string, 2: int}
     */
    private function validated(array $input): array
    {
        (new Validator($input))
            ->required('name', 'Nama dompet')->length('name', 'Nama dompet', 1, 100)
            ->oneOf('type', 'Pilih jenis dompet yang valid (tunai, bank, atau e-wallet).', self::TYPES)
            ->integer('initial_balance', 'Saldo awal', 0, self::MAX_INITIAL_BALANCE)
            ->validate();

        return [trim((string) $input['name']), (string) $input['type'], (int) $input['initial_balance']];
    }

    private function duplicateName(): HttpException
    {
        return new HttpException(422, 'Data yang dikirim tidak valid.', ['name' => 'Nama dompet sudah dipakai. Gunakan nama lain.']);
    }

    private function notFound(): HttpException
    {
        return new HttpException(404, 'Dompet tidak ditemukan.');
    }
}
