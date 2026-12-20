<?php
declare(strict_types=1);

namespace SakuKuRata\Services;

use SakuKuRata\Core\HttpException;
use SakuKuRata\Repositories\TransactionRepository;
use Throwable;

/** Aturan bisnis foto struk: hanya pemilik transaksi, satu struk per transaksi, file lama ikut terhapus. */
final class ReceiptService
{
    public function __construct(
        private readonly TransactionRepository $transactions,
        private readonly ReceiptStorage $storage
    ) {
    }

    /**
     * Simpan (atau ganti) struk. File baru disimpan dulu, database diperbarui, baru file lama dihapus,
     * sehingga kegagalan di tengah jalan tidak menghilangkan struk yang sudah ada.
     * @param array<string, mixed> $upload
     * @return array<string, mixed> transaksi terbaru
     */
    public function upload(int $userId, int $transactionId, array $upload): array
    {
        $this->transactions->findOwned($transactionId, $userId) ?? throw $this->notFound();
        $old = $this->transactions->receiptPathOf($transactionId, $userId);

        $new = $this->storage->store($upload);
        try {
            $this->transactions->setReceiptPath($transactionId, $userId, $new);
        } catch (Throwable $e) {
            $this->storage->delete($new);
            throw $e;
        }
        if ($old !== null) {
            $this->storage->delete($old);
        }
        return $this->transactions->findOwned($transactionId, $userId) ?? throw $this->notFound();
    }

    /** @return array{path: string, mime: string, name: string} */
    public function locate(int $userId, int $transactionId): array
    {
        $this->transactions->findOwned($transactionId, $userId) ?? throw $this->notFound();
        $name = $this->transactions->receiptPathOf($transactionId, $userId);
        $path = $name === null ? null : $this->storage->path($name);
        if ($name === null || $path === null) {
            throw new HttpException(404, 'Transaksi ini belum punya foto struk.');
        }
        return ['path' => $path, 'mime' => ReceiptStorage::mimeOf($name), 'name' => 'struk-' . $transactionId . '.' . pathinfo($name, PATHINFO_EXTENSION)];
    }

    /** @return array<string, mixed> transaksi terbaru */
    public function remove(int $userId, int $transactionId): array
    {
        $this->transactions->findOwned($transactionId, $userId) ?? throw $this->notFound();
        $name = $this->transactions->receiptPathOf($transactionId, $userId);
        if ($name === null) {
            throw new HttpException(404, 'Transaksi ini belum punya foto struk.');
        }
        $this->transactions->setReceiptPath($transactionId, $userId, null);
        $this->storage->delete($name);
        return $this->transactions->findOwned($transactionId, $userId) ?? throw $this->notFound();
    }

    private function notFound(): HttpException
    {
        return new HttpException(404, 'Transaksi tidak ditemukan.');
    }
}
