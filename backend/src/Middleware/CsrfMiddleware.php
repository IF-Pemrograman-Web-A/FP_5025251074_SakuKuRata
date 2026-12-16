<?php
declare(strict_types=1);

namespace SakuKuRata\Middleware;

use SakuKuRata\Core\HttpException;
use SakuKuRata\Core\Request;

/**
 * Pertahanan CSRF untuk API berbasis cookie: request yang mengubah data harus
 * berupa JSON atau membawa header X-Requested-With (form lintas situs tidak bisa
 * mengirim keduanya tanpa preflight CORS). Upload multipart nanti cukup kirim X-Requested-With.
 */
final class CsrfMiddleware
{
    public static function handle(Request $request): void
    {
        if (in_array($request->method, ['GET', 'HEAD', 'OPTIONS'], true)) {
            return;
        }
        $isJson = str_starts_with(strtolower($request->header('Content-Type') ?? ''), 'application/json');
        $isAjax = $request->header('X-Requested-With') !== null;
        if (!$isJson && !$isAjax) {
            throw new HttpException(415, 'Gunakan Content-Type: application/json atau header X-Requested-With.');
        }
    }
}
