<?php
declare(strict_types=1);

namespace SakuKuRata\Controllers;

use SakuKuRata\Core\Database;
use SakuKuRata\Core\HttpException;
use SakuKuRata\Core\Request;
use SakuKuRata\Core\Response;
use SakuKuRata\Core\RouteParams;
use SakuKuRata\Core\Session;
use SakuKuRata\Repositories\TransactionRepository;
use SakuKuRata\Services\ReceiptService;
use SakuKuRata\Services\ReceiptStorage;

/** Unggah, tampilkan, dan hapus foto struk. Semua route dilindungi AuthMiddleware dan hanya untuk pemilik transaksi. */
final class ReceiptController
{
    private ReceiptService $receipts;

    public function __construct()
    {
        $this->receipts = new ReceiptService(
            new TransactionRepository(Database::connection()),
            new ReceiptStorage(RECEIPT_DIR)
        );
    }

    /** @param array<string, string> $params  multipart/form-data dengan field "receipt" */
    public function store(Request $request, array $params = []): never
    {
        $id = RouteParams::id($params, 'Transaksi tidak ditemukan.');
        $userId = Session::requireUserId();

        $file = $request->file('receipt');
        if ($file === null) {
            // Body melebihi post_max_size: PHP membuang seluruh isinya sehingga $_FILES kosong.
            // Body multipart yang hanya tidak berisi field "receipt" bukan kasus ini (422 di bawah).
            $limit = self::iniBytes((string) ini_get('post_max_size'));
            if ($limit > 0 && $request->contentLength() > $limit) {
                $message = 'Ukuran file terlalu besar. Maksimal 2 MB, coba kecilkan fotonya.';
                throw new HttpException(413, $message, ['receipt' => $message]);
            }
            $message = 'Pilih file foto struk terlebih dahulu.';
            throw new HttpException(422, $message, ['receipt' => $message]);
        }

        $transaction = $this->receipts->upload($userId, $id, $file);
        Response::success(['transaction' => $transaction], 'Foto struk berhasil diunggah.');
    }

    /** @param array<string, string> $params */
    public function show(Request $request, array $params = []): never
    {
        $id = RouteParams::id($params, 'Transaksi tidak ditemukan.');
        $file = $this->receipts->locate(Session::requireUserId(), $id);
        Response::file($file['path'], $file['mime'], $file['name']);
    }

    /** @param array<string, string> $params */
    public function destroy(Request $request, array $params = []): never
    {
        $id = RouteParams::id($params, 'Transaksi tidak ditemukan.');
        $transaction = $this->receipts->remove(Session::requireUserId(), $id);
        Response::success(['transaction' => $transaction], 'Foto struk berhasil dihapus.');
    }

    /** "8M" / "512K" / "1G" / "1024" -> jumlah byte (0 = tanpa batas). */
    private static function iniBytes(string $value): int
    {
        $value = trim($value);
        if ($value === '' || $value === '0') {
            return 0;
        }
        $number = (int) $value;
        return match (strtolower(substr($value, -1))) {
            'g' => $number * 1024 ** 3,
            'm' => $number * 1024 ** 2,
            'k' => $number * 1024,
            default => $number,
        };
    }
}
