<?php
declare(strict_types=1);

use SakuKuRata\Core\Cors;
use SakuKuRata\Core\Env;
use SakuKuRata\Core\ErrorHandler;

// Autoloader sederhana: namespace SakuKuRata\Foo\Bar -> src/Foo/Bar.php
spl_autoload_register(static function (string $class): void {
    $prefix = 'SakuKuRata\\';
    if (!str_starts_with($class, $prefix)) {
        return;
    }
    $file = __DIR__ . '/' . str_replace('\\', '/', substr($class, strlen($prefix))) . '.php';
    if (is_file($file)) {
        require $file;
    }
});

define('BACKEND_ROOT', dirname(__DIR__));
define('RECEIPT_DIR', BACKEND_ROOT . '/storage/receipts');

Env::load(BACKEND_ROOT . '/.env');
date_default_timezone_set(Env::get('APP_TIMEZONE', 'Asia/Jakarta'));
ErrorHandler::register();
Cors::handle();
