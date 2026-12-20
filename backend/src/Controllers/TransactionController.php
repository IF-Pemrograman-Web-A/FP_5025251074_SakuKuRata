<?php
declare(strict_types=1);

namespace SakuKuRata\Controllers;

use SakuKuRata\Core\Database;
use SakuKuRata\Core\Request;
use SakuKuRata\Core\Response;
use SakuKuRata\Core\RouteParams;
use SakuKuRata\Core\Session;
use SakuKuRata\Repositories\CategoryRepository;
use SakuKuRata\Repositories\TransactionRepository;
use SakuKuRata\Repositories\WalletRepository;
use SakuKuRata\Services\ReceiptStorage;
use SakuKuRata\Services\TransactionService;

/** Lapisan HTTP untuk transaksi. Semua route-nya dilindungi AuthMiddleware. */
final class TransactionController
{
    private const QUERY_KEYS = ['wallet_id', 'category_id', 'type', 'from', 'to', 'page', 'per_page'];

    private TransactionService $transactions;

    public function __construct()
    {
        $pdo = Database::connection();
        $this->transactions = new TransactionService(
            new TransactionRepository($pdo),
            new WalletRepository($pdo),
            new CategoryRepository($pdo),
            new ReceiptStorage(RECEIPT_DIR)
        );
    }

    /** @param array<string, string> $params  Query: wallet_id, category_id, type, from, to, page, per_page */
    public function index(Request $request, array $params = []): never
    {
        $query = [];
        foreach (self::QUERY_KEYS as $key) {
            $query[$key] = $request->query($key);
        }
        Response::success($this->transactions->list(Session::requireUserId(), $query), 'OK');
    }

    /** @param array<string, string> $params */
    public function store(Request $request, array $params = []): never
    {
        $result = $this->transactions->create(Session::requireUserId(), $request->body());
        if ($result['created']) {
            Response::success(['transaction' => $result['transaction']], 'Transaksi berhasil ditambahkan.', 201);
        }
        // client_uuid yang sama sudah pernah tersimpan: kembalikan data lama, tidak membuat data ganda
        Response::success(['transaction' => $result['transaction']], 'Transaksi ini sudah tersimpan sebelumnya.');
    }

    /** @param array<string, string> $params */
    public function update(Request $request, array $params = []): never
    {
        $id = RouteParams::id($params, 'Transaksi tidak ditemukan.');
        $transaction = $this->transactions->update(Session::requireUserId(), $id, $request->body());
        Response::success(['transaction' => $transaction], 'Transaksi berhasil diperbarui.');
    }

    /** @param array<string, string> $params */
    public function destroy(Request $request, array $params = []): never
    {
        $id = RouteParams::id($params, 'Transaksi tidak ditemukan.');
        $this->transactions->delete(Session::requireUserId(), $id);
        Response::success(null, 'Transaksi berhasil dihapus.');
    }
}
