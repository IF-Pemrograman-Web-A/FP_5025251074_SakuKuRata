<?php
declare(strict_types=1);

namespace SakuKuRata\Core;

use Throwable;

/** Mengubah semua exception menjadi balasan JSON; detail internal hanya muncul saat APP_DEBUG=true. */
final class ErrorHandler
{
    public static function register(): void
    {
        ini_set('display_errors', '0');
        error_reporting(E_ALL);

        set_error_handler(static function (int $severity, string $message, string $file, int $line): bool {
            if (!(error_reporting() & $severity)) {
                return false;
            }
            throw new \ErrorException($message, 0, $severity, $file, $line);
        });

        set_exception_handler(static function (Throwable $e): void {
            if ($e instanceof HttpException) {
                Response::error($e->getMessage(), $e->status, $e->errors);
            }
            error_log((string) $e);
            $detail = Env::bool('APP_DEBUG') ? ['debug' => $e->getMessage()] : [];
            Response::error('Terjadi kesalahan pada server.', 500, $detail);
        });
    }
}
