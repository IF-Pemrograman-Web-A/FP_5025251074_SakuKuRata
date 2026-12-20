<?php
declare(strict_types=1);

namespace SakuKuRata\Core;

use JsonException;

final class Request
{
    /** @var array<string, mixed>|null */
    private ?array $body = null;

    public function __construct(
        public readonly string $method,
        public readonly string $path
    ) {
    }

    public static function fromGlobals(): self
    {
        $method = strtoupper($_SERVER['REQUEST_METHOD'] ?? 'GET');
        $path = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
        $path = $path === '/' ? '/' : rtrim($path, '/');
        return new self($method, $path);
    }

    public function header(string $name): ?string
    {
        $key = strtoupper(str_replace('-', '_', $name));
        if ($key === 'CONTENT_TYPE' || $key === 'CONTENT_LENGTH') {
            return $_SERVER[$key] ?? null;
        }
        return $_SERVER['HTTP_' . $key] ?? null;
    }

    /** Nilai query string (?key=value) sebagai string, atau null jika tidak ada. */
    public function query(string $key): ?string
    {
        $value = $_GET[$key] ?? null;
        return is_string($value) ? $value : null;
    }

    /** Satu file unggahan (multipart) dari $_FILES, atau null jika tidak ada / bentuknya tidak wajar. */
    public function file(string $key): ?array
    {
        $file = $_FILES[$key] ?? null;
        if (!is_array($file) || !isset($file['error']) || is_array($file['error'])) {
            return null;
        }
        return $file;
    }

    /** Ukuran body permintaan menurut header Content-Length (0 jika tidak ada). */
    public function contentLength(): int
    {
        return (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
    }

    /** Body JSON sebagai array. Body kosong = array kosong. */
    public function body(): array
    {
        if ($this->body !== null) {
            return $this->body;
        }
        $raw = file_get_contents('php://input') ?: '';
        if (trim($raw) === '') {
            return $this->body = [];
        }
        try {
            $decoded = json_decode($raw, true, 16, JSON_THROW_ON_ERROR);
        } catch (JsonException) {
            throw new HttpException(400, 'Body permintaan harus berupa JSON yang valid.');
        }
        if (!is_array($decoded)) {
            throw new HttpException(400, 'Body permintaan harus berupa objek JSON.');
        }
        return $this->body = $decoded;
    }
}
