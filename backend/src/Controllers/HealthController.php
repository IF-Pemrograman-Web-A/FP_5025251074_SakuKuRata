<?php
declare(strict_types=1);

namespace SakuKuRata\Controllers;

use SakuKuRata\Core\Database;
use SakuKuRata\Core\Request;
use SakuKuRata\Core\Response;
use Throwable;

final class HealthController
{
    /** @param array<string, string> $params */
    public function check(Request $request, array $params = []): never
    {
        $db = 'up';
        try {
            Database::connection()->query('SELECT 1');
        } catch (Throwable $e) {
            error_log('Health check DB error: ' . $e->getMessage());
            $db = 'down';
        }
        $ok = $db === 'up';
        Response::json([
            'success' => $ok,
            'message' => $ok ? 'API berjalan normal.' : 'API berjalan, tetapi database tidak dapat dihubungi.',
            'data' => ['app' => 'SakuKuRata', 'database' => $db, 'time' => date('c')],
        ], $ok ? 200 : 503);
    }
}
