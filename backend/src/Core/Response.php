<?php
declare(strict_types=1);

namespace SakuKuRata\Core;

/**
 * Semua balasan API berbentuk JSON:
 *   sukses: { "success": true,  "message": "...", "data": ... }
 *   gagal : { "success": false, "message": "...", "errors": { "field": "pesan" } }
 */
final class Response
{
    /** @param array<string, mixed> $payload */
    public static function json(array $payload, int $status = 200): never
    {
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        header('X-Content-Type-Options: nosniff');
        echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR);
        exit;
    }

    public static function success(mixed $data = null, string $message = 'OK', int $status = 200): never
    {
        self::json(['success' => true, 'message' => $message, 'data' => $data], $status);
    }

    /** @param array<string, string> $errors */
    public static function error(string $message, int $status = 400, array $errors = []): never
    {
        $payload = ['success' => false, 'message' => $message];
        if ($errors !== []) {
            $payload['errors'] = $errors;
        }
        self::json($payload, $status);
    }

    /**
     * Kirim isi file (mis. foto struk) lalu berhenti. Tidak boleh di-cache oleh browser/proxy bersama
     * karena hanya boleh dilihat pemilik; nosniff mencegah browser menebak tipe lain.
     */
    public static function file(string $path, string $mime, string $downloadName): never
    {
        http_response_code(200);
        header('Content-Type: ' . $mime);
        header('Content-Length: ' . (string) filesize($path));
        header('Content-Disposition: inline; filename="' . $downloadName . '"');
        header('Cache-Control: private, no-store');
        header('X-Content-Type-Options: nosniff');
        readfile($path);
        exit;
    }
}
