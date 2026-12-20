<?php
declare(strict_types=1);

// Front controller:
//  - /api/*  -> REST API (router di src/routes.php)
//  - path lain yang bukan file hasil build -> index.html (SPA React, refresh tidak 404)
$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$isApi = $uriPath === '/api' || str_starts_with($uriPath, '/api/');

// Server bawaan PHP (`php -S ... public/index.php`): biarkan file statis hasil build dilayani apa adanya.
if (PHP_SAPI === 'cli-server' && !$isApi) {
    $real = realpath(__DIR__ . $uriPath);
    if (
        $uriPath !== '/'
        && $real !== false
        && is_file($real)
        && str_starts_with($real, __DIR__ . DIRECTORY_SEPARATOR)
        && basename($real) !== 'index.php'
    ) {
        return false;
    }
}

// Cadangan SPA untuk server yang meneruskan semua request non-file ke index.php (mis. try_files ... /index.php).
// Path yang tampak seperti aset (berekstensi / di bawah /assets/) tidak diganti index.html.
if (!$isApi) {
    $index = __DIR__ . '/index.html';
    $looksLikeAsset = str_starts_with($uriPath, '/assets/')
        || preg_match('/\.[A-Za-z0-9]+$/', basename($uriPath)) === 1;
    if (is_file($index) && !$looksLikeAsset) {
        header('Content-Type: text/html; charset=utf-8');
        header('Cache-Control: no-cache');
        header('X-Content-Type-Options: nosniff');
        readfile($index);
        exit;
    }
}

require __DIR__ . '/../src/bootstrap.php';

use SakuKuRata\Core\Request;
use SakuKuRata\Core\Router;

$router = new Router();
(require __DIR__ . '/../src/routes.php')($router);
$router->dispatch(Request::fromGlobals());
