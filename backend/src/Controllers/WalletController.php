<?php
declare(strict_types=1);

namespace SakuKuRata\Controllers;

use SakuKuRata\Core\Database;
use SakuKuRata\Core\Request;
use SakuKuRata\Core\Response;
use SakuKuRata\Core\RouteParams;
use SakuKuRata\Core\Session;
use SakuKuRata\Repositories\WalletRepository;
use SakuKuRata\Services\WalletService;

/** Lapisan HTTP untuk dompet. Semua route-nya dilindungi AuthMiddleware; data selalu milik user di session. */
final class WalletController
{
    private WalletService $wallets;

    public function __construct()
    {
        $this->wallets = new WalletService(new WalletRepository(Database::connection()));
    }

    /** @param array<string, string> $params */
    public function index(Request $request, array $params = []): never
    {
        Response::success($this->wallets->list(Session::requireUserId()), 'OK');
    }

    /** @param array<string, string> $params */
    public function store(Request $request, array $params = []): never
    {
        $wallet = $this->wallets->create(Session::requireUserId(), $request->body());
        Response::success(['wallet' => $wallet], 'Dompet berhasil ditambahkan.', 201);
    }

    /** @param array<string, string> $params */
    public function update(Request $request, array $params = []): never
    {
        $id = RouteParams::id($params, 'Dompet tidak ditemukan.');
        $wallet = $this->wallets->update(Session::requireUserId(), $id, $request->body());
        Response::success(['wallet' => $wallet], 'Dompet berhasil diperbarui.');
    }

    /** @param array<string, string> $params */
    public function destroy(Request $request, array $params = []): never
    {
        $id = RouteParams::id($params, 'Dompet tidak ditemukan.');
        $this->wallets->delete(Session::requireUserId(), $id);
        Response::success(null, 'Dompet berhasil dihapus.');
    }
}
