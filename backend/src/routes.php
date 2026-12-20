<?php
declare(strict_types=1);

use SakuKuRata\Controllers\AuthController;
use SakuKuRata\Controllers\CategoryController;
use SakuKuRata\Controllers\HealthController;
use SakuKuRata\Controllers\ReceiptController;
use SakuKuRata\Controllers\SummaryController;
use SakuKuRata\Controllers\TransactionController;
use SakuKuRata\Controllers\WalletController;
use SakuKuRata\Core\Router;
use SakuKuRata\Middleware\AuthMiddleware;
use SakuKuRata\Middleware\CsrfMiddleware;

/** Daftar semua endpoint. Selain health dan auth, setiap route WAJIB memakai AuthMiddleware. */
return static function (Router $r): void {
    $auth = [AuthMiddleware::class];

    $r->useGlobal([CsrfMiddleware::class]);

    // Publik
    $r->add('GET', '/api/health', [HealthController::class, 'check']);

    // Auth
    $r->add('POST', '/api/auth/register', [AuthController::class, 'register']);
    $r->add('POST', '/api/auth/login', [AuthController::class, 'login']);
    $r->add('POST', '/api/auth/logout', [AuthController::class, 'logout']);
    $r->add('GET', '/api/auth/me', [AuthController::class, 'me'], $auth);

    // Dompet
    $r->add('GET', '/api/wallets', [WalletController::class, 'index'], $auth);
    $r->add('POST', '/api/wallets', [WalletController::class, 'store'], $auth);
    $r->add('PUT', '/api/wallets/{id}', [WalletController::class, 'update'], $auth);
    $r->add('DELETE', '/api/wallets/{id}', [WalletController::class, 'destroy'], $auth);

    // Kategori
    $r->add('GET', '/api/categories', [CategoryController::class, 'index'], $auth);
    $r->add('POST', '/api/categories', [CategoryController::class, 'store'], $auth);
    $r->add('PUT', '/api/categories/{id}', [CategoryController::class, 'update'], $auth);
    $r->add('DELETE', '/api/categories/{id}', [CategoryController::class, 'destroy'], $auth);

    // Transaksi
    $r->add('GET', '/api/transactions', [TransactionController::class, 'index'], $auth);
    $r->add('POST', '/api/transactions', [TransactionController::class, 'store'], $auth);
    $r->add('PUT', '/api/transactions/{id}', [TransactionController::class, 'update'], $auth);
    $r->add('DELETE', '/api/transactions/{id}', [TransactionController::class, 'destroy'], $auth);

    // Foto struk (hanya pemilik transaksi)
    $r->add('POST', '/api/transactions/{id}/receipt', [ReceiptController::class, 'store'], $auth);
    $r->add('GET', '/api/transactions/{id}/receipt', [ReceiptController::class, 'show'], $auth);
    $r->add('DELETE', '/api/transactions/{id}/receipt', [ReceiptController::class, 'destroy'], $auth);

    // Ringkasan Dasbor
    $r->add('GET', '/api/summary', [SummaryController::class, 'show'], $auth);
};
