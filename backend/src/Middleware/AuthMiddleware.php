<?php
declare(strict_types=1);

namespace SakuKuRata\Middleware;

use SakuKuRata\Core\HttpException;
use SakuKuRata\Core\Request;
use SakuKuRata\Core\Session;

/** Pasang di setiap route selain auth/health. Menolak request tanpa session login. */
final class AuthMiddleware
{
    public static function handle(Request $request): void
    {
        if (Session::userId() === null) {
            throw new HttpException(401, 'Silakan login terlebih dahulu.');
        }
    }
}
