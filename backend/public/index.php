<?php
declare(strict_types=1);

// Front controller: satu-satunya pintu masuk (document root = backend/public).
require __DIR__ . '/../src/bootstrap.php';

use SakuKuRata\Core\Request;
use SakuKuRata\Core\Router;

$router = new Router();
(require __DIR__ . '/../src/routes.php')($router);
$router->dispatch(Request::fromGlobals());
