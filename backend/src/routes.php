<?php
declare(strict_types=1);

use SakuKuRata\Controllers\AuthController;
use SakuKuRata\Controllers\HealthController;
use SakuKuRata\Core\Router;
use SakuKuRata\Middleware\AuthMiddleware;
use SakuKuRata\Middleware\CsrfMiddleware;

/**
 * Daftar semua endpoint. Endpoint selain health dan auth WAJIB memakai AuthMiddleware, contoh nanti:
 *   $r->add('GET', '/api/wallets', [WalletController::class, 'index'], [AuthMiddleware::class]);
 */
return static function (Router $r): void {
    $r->useGlobal([CsrfMiddleware::class]);

    // Publik
    $r->add('GET', '/api/health', [HealthController::class, 'check']);

    // Auth
    $r->add('POST', '/api/auth/register', [AuthController::class, 'register']);
    $r->add('POST', '/api/auth/login', [AuthController::class, 'login']);
    $r->add('POST', '/api/auth/logout', [AuthController::class, 'logout']);
    $r->add('GET', '/api/auth/me', [AuthController::class, 'me'], [AuthMiddleware::class]);
};
