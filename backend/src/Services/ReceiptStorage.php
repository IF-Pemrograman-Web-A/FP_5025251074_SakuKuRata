<?php
declare(strict_types=1);

namespace SakuKuRata\Services;

use SakuKuRata\Core\HttpException;

/**
 * Penyimpanan foto struk di folder privat (di luar document root).
 * Isi file diperiksa dari byte-nya (bukan ekstensi atau Content-Type kiriman klien); hanya JPG, PNG, dan WebP
 * yang diterima. Nama file diacak dan ekstensinya ditentukan dari isi gambar.
 */
final class ReceiptStorage
{
    public const MAX_BYTES = 2 * 1024 * 1024; // 2 MB

    private const EXT_BY_TYPE = [IMAGETYPE_JPEG => 'jpg', IMAGETYPE_PNG => 'png', IMAGETYPE_WEBP => 'webp'];
    private const MIME_BY_EXT = ['jpg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp'];
    private const NAME_PATTERN = '/^[a-f0-9]{32}\.(jpg|png|webp)$/';
    private const FORMATS = 'Gunakan foto JPG, PNG, atau WebP.';

    public function __construct(private readonly string $dir)
    {
    }

    /**
     * Validasi dan simpan satu file dari $_FILES. Mengembalikan nama file acak.
     * @param array<string, mixed> $upload
     */
    public function store(array $upload): string
    {
        switch ($upload['error'] ?? UPLOAD_ERR_NO_FILE) {
            case UPLOAD_ERR_OK:
                break;
            case UPLOAD_ERR_INI_SIZE:
            case UPLOAD_ERR_FORM_SIZE:
                throw $this->tooLarge();
            case UPLOAD_ERR_NO_FILE:
                throw $this->invalid(422, 'Pilih file foto struk terlebih dahulu.');
            case UPLOAD_ERR_PARTIAL:
                throw $this->invalid(422, 'Unggahan terputus sebelum selesai. Silakan coba lagi.');
            default:
                error_log('Receipt upload error code ' . (string) ($upload['error'] ?? '?'));
                throw new HttpException(500, 'Server tidak dapat menyimpan file saat ini. Silakan coba lagi nanti.');
        }

        $tmp = (string) ($upload['tmp_name'] ?? '');
        if ($tmp === '' || !is_uploaded_file($tmp)) {
            throw $this->invalid(422, 'File yang dikirim tidak valid.');
        }

        $size = (int) filesize($tmp);
        if ($size === 0) {
            throw $this->invalid(422, 'File kosong. Pilih foto struk yang benar.');
        }
        if ($size > self::MAX_BYTES) {
            throw $this->tooLarge();
        }

        $ext = $this->detectExtension($tmp);

        if (!is_dir($this->dir) && !mkdir($this->dir, 0750, true) && !is_dir($this->dir)) {
            error_log('Cannot create receipt dir ' . $this->dir);
            throw new HttpException(500, 'Server tidak dapat menyimpan file saat ini. Silakan coba lagi nanti.');
        }

        $name = bin2hex(random_bytes(16)) . '.' . $ext;
        if (!move_uploaded_file($tmp, $this->dir . '/' . $name)) {
            error_log('move_uploaded_file failed for ' . $name);
            throw new HttpException(500, 'Server tidak dapat menyimpan file saat ini. Silakan coba lagi nanti.');
        }
        @chmod($this->dir . '/' . $name, 0640);
        return $name;
    }

    /** Hapus file struk (diam-diam jika tidak ada atau nama tidak sah). */
    public function delete(?string $name): void
    {
        $path = $name === null ? null : $this->path($name);
        if ($path !== null) {
            @unlink($path);
        }
    }

    /** Path file yang aman dibaca, atau null jika nama tidak sah / file tidak ada. */
    public function path(string $name): ?string
    {
        if (preg_match(self::NAME_PATTERN, $name) !== 1) {
            return null;
        }
        $path = $this->dir . '/' . $name;
        return is_file($path) ? $path : null;
    }

    public static function mimeOf(string $name): string
    {
        return self::MIME_BY_EXT[pathinfo($name, PATHINFO_EXTENSION)] ?? 'application/octet-stream';
    }

    /** Tentukan jenis dari isi file; menolak yang bukan gambar JPG/PNG/WebP dengan pesan yang jelas. */
    private function detectExtension(string $file): string
    {
        $info = @getimagesize($file);
        if ($info === false) {
            throw $this->explainNonImage($file);
        }
        $ext = self::EXT_BY_TYPE[$info[2]] ?? null;
        if ($ext === null) {
            throw $this->invalid(422, 'Format gambar ini tidak didukung. ' . self::FORMATS);
        }
        if ($info[0] < 1 || $info[1] < 1) {
            throw $this->invalid(422, 'Gambar tidak valid atau rusak. ' . self::FORMATS);
        }
        // Pemeriksaan kedua lewat fileinfo (jika tersedia): jenis MIME dari isi harus sama
        if (function_exists('finfo_open')) {
            $finfo = finfo_open(FILEINFO_MIME_TYPE);
            $mime = $finfo ? finfo_file($finfo, $file) : false;
            if ($finfo) {
                finfo_close($finfo);
            }
            if ($mime !== false && $mime !== self::MIME_BY_EXT[$ext]) {
                throw $this->invalid(422, 'Isi file tidak sesuai dengan format gambar yang valid. ' . self::FORMATS);
            }
        }
        return $ext;
    }

    private function explainNonImage(string $file): HttpException
    {
        $head = (string) @file_get_contents($file, false, null, 0, 1024);
        $mime = '';
        if (function_exists('finfo_open') && ($finfo = finfo_open(FILEINFO_MIME_TYPE))) {
            $mime = (string) finfo_file($finfo, $file);
            finfo_close($finfo);
        }
        if ($mime === 'image/svg+xml' || stripos($head, '<svg') !== false) {
            return $this->invalid(422, 'File SVG tidak diizinkan karena dapat berisi skrip. ' . self::FORMATS);
        }
        if (str_starts_with($mime, 'text/') || $mime === 'application/json') {
            return $this->invalid(422, 'File teks bukan foto. ' . self::FORMATS);
        }
        if (str_starts_with($mime, 'image/')) {
            return $this->invalid(422, 'Format gambar ini tidak didukung. ' . self::FORMATS);
        }
        return $this->invalid(422, 'File ini bukan gambar yang valid, apa pun ekstensinya. ' . self::FORMATS);
    }

    private function tooLarge(): HttpException
    {
        return $this->invalid(413, 'Ukuran file terlalu besar. Maksimal 2 MB, coba kecilkan fotonya.');
    }

    private function invalid(int $status, string $message): HttpException
    {
        return new HttpException($status, $message, ['receipt' => $message]);
    }
}
