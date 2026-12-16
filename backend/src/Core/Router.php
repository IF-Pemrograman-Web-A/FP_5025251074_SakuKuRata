<?php
declare(strict_types=1);

namespace SakuKuRata\Core;

/** Router minimal: method + path (mendukung {param}), middleware global dan per-route. */
final class Router
{
    /** @var list<array{method:string, regex:string, handler:array{0:class-string,1:string}, middleware:list<class-string>}> */
    private array $routes = [];
    /** @var list<class-string> */
    private array $globalMiddleware = [];

    /** @param list<class-string> $middleware */
    public function useGlobal(array $middleware): void
    {
        $this->globalMiddleware = $middleware;
    }

    /**
     * @param array{0:class-string,1:string} $handler  [ControllerClass::class, 'method']
     * @param list<class-string> $middleware
     */
    public function add(string $method, string $path, array $handler, array $middleware = []): void
    {
        $regex = '#^' . preg_replace('#\{(\w+)\}#', '(?P<$1>[^/]+)', $path) . '$#';
        $this->routes[] = [
            'method' => strtoupper($method),
            'regex' => $regex,
            'handler' => $handler,
            'middleware' => $middleware,
        ];
    }

    public function dispatch(Request $request): never
    {
        $allowed = [];
        foreach ($this->routes as $route) {
            if (!preg_match($route['regex'], $request->path, $m)) {
                continue;
            }
            if ($route['method'] !== $request->method) {
                $allowed[] = $route['method'];
                continue;
            }
            $params = array_filter($m, 'is_string', ARRAY_FILTER_USE_KEY);
            foreach ([...$this->globalMiddleware, ...$route['middleware']] as $middleware) {
                $middleware::handle($request);
            }
            [$class, $action] = $route['handler'];
            (new $class())->$action($request, $params);
            exit; // handler seharusnya sudah mengirim Response
        }

        if ($allowed !== []) {
            header('Allow: ' . implode(', ', array_unique($allowed)));
            Response::error('Metode HTTP tidak diizinkan untuk endpoint ini.', 405);
        }
        Response::error('Endpoint tidak ditemukan.', 404);
    }
}
