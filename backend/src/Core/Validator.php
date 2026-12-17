<?php
declare(strict_types=1);

namespace SakuKuRata\Core;

/** Validasi input sederhana. Pesan error pertama per field yang dipakai. */
final class Validator
{
    /** @var array<string, string> */
    private array $errors = [];

    /** @param array<string, mixed> $data */
    public function __construct(private readonly array $data)
    {
    }

    private function value(string $field): string
    {
        $v = $this->data[$field] ?? '';
        return is_string($v) ? trim($v) : '';
    }

    /** Jumlah karakter UTF-8; tidak bergantung pada ekstensi mbstring. */
    private static function chars(string $v): int
    {
        return function_exists('mb_strlen') ? mb_strlen($v) : (int) preg_match_all('/./su', $v);
    }

    private function fail(string $field, string $message): void
    {
        $this->errors[$field] ??= $message;
    }

    /** Tanggal kalender valid berformat YYYY-MM-DD (tahun 2000-2100). */
    public static function isValidDate(string $value): bool
    {
        if (preg_match('/^(\d{4})-(\d{2})-(\d{2})$/', $value, $m) !== 1) {
            return false;
        }
        [$y, $mo, $d] = [(int) $m[1], (int) $m[2], (int) $m[3]];
        return $y >= 2000 && $y <= 2100 && checkdate($mo, $d, $y);
    }

    public function required(string $field, string $label): self
    {
        if ($this->value($field) === '') {
            $this->fail($field, "$label wajib diisi.");
        }
        return $this;
    }

    public function email(string $field): self
    {
        $v = $this->value($field);
        if ($v !== '' && filter_var($v, FILTER_VALIDATE_EMAIL) === false) {
            $this->fail($field, 'Format email tidak valid.');
        }
        return $this;
    }

    public function length(string $field, string $label, int $min, int $max): self
    {
        $v = $this->value($field);
        $len = self::chars($v);
        if ($v !== '' && ($len < $min || $len > $max)) {
            $this->fail($field, "$label harus $min sampai $max karakter.");
        }
        return $this;
    }

    /** Password tidak di-trim; bcrypt hanya membaca 72 byte pertama. */
    public function password(string $field, string $label, int $min = 8, int $maxBytes = 72): self
    {
        $v = $this->data[$field] ?? '';
        if (!is_string($v) || $v === '') {
            $this->fail($field, "$label wajib diisi.");
        } elseif (self::chars($v) < $min) {
            $this->fail($field, "$label minimal $min karakter.");
        } elseif (strlen($v) > $maxBytes) {
            $this->fail($field, "$label terlalu panjang (maksimal $maxBytes byte).");
        }
        return $this;
    }

    /** Nilai harus salah satu dari $allowed (perbandingan ketat). */
    public function oneOf(string $field, string $message, array $allowed): self
    {
        $v = $this->data[$field] ?? null;
        if (!is_string($v) || !in_array($v, $allowed, true)) {
            $this->fail($field, $message);
        }
        return $this;
    }

    /**
     * Bilangan bulat (int JSON atau string digit) dalam rentang [$min, $max]. Desimal ditolak.
     * $minMessage (opsional) menggantikan pesan bawaan saat nilai di bawah batas minimal.
     */
    public function integer(string $field, string $label, int $min, int $max, ?string $minMessage = null): self
    {
        $v = $this->data[$field] ?? null;
        if (is_string($v)) {
            $v = trim($v);
        }
        if ($v === null || $v === '') {
            $this->fail($field, "$label wajib diisi.");
            return $this;
        }
        if (is_int($v)) {
            $n = $v;
        } elseif (is_string($v) && preg_match('/^-?\d{1,15}$/', $v) === 1) {
            $n = (int) $v;
        } else {
            $this->fail($field, "$label harus berupa bilangan bulat tanpa desimal.");
            return $this;
        }
        if ($n < $min) {
            $default = $min === 0 ? "$label tidak boleh negatif." : "$label minimal Rp " . number_format($min, 0, ',', '.') . '.';
            $this->fail($field, $minMessage ?? $default);
        } elseif ($n > $max) {
            $this->fail($field, "$label maksimal Rp " . number_format($max, 0, ',', '.') . '.');
        }
        return $this;
    }

    /** ID bilangan bulat >= 1 (int JSON atau string digit). Kosong/salah = $message. */
    public function positiveId(string $field, string $message): self
    {
        $v = $this->data[$field] ?? null;
        $ok = (is_int($v) && $v >= 1)
            || (is_string($v) && preg_match('/^\d{1,10}$/', trim($v)) === 1 && (int) trim($v) >= 1);
        if (!$ok) {
            $this->fail($field, $message);
        }
        return $this;
    }

    /** Tanggal wajib, format YYYY-MM-DD dan benar-benar ada di kalender. */
    public function date(string $field, string $label): self
    {
        $v = $this->value($field);
        if ($v === '') {
            $this->fail($field, "$label wajib diisi.");
        } elseif (!self::isValidDate($v)) {
            $this->fail($field, "$label harus berupa tanggal yang valid (format YYYY-MM-DD).");
        }
        return $this;
    }

    /** Teks opsional: boleh kosong/null, jika diisi harus string dengan panjang maksimal $max. */
    public function optionalText(string $field, string $label, int $max): self
    {
        $v = $this->data[$field] ?? null;
        if ($v === null || $v === '') {
            return $this;
        }
        if (!is_string($v)) {
            $this->fail($field, "$label harus berupa teks.");
        } elseif (self::chars(trim($v)) > $max) {
            $this->fail($field, "$label maksimal $max karakter.");
        }
        return $this;
    }

    /** UUID opsional (format 8-4-4-4-12 heksadesimal). */
    public function optionalUuid(string $field, string $label): self
    {
        $v = $this->data[$field] ?? null;
        if ($v === null || $v === '') {
            return $this;
        }
        if (!is_string($v) || preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $v) !== 1) {
            $this->fail($field, "$label harus berupa UUID yang valid.");
        }
        return $this;
    }

    public function validate(): void
    {
        if ($this->errors !== []) {
            throw new HttpException(422, 'Data yang dikirim tidak valid.', $this->errors);
        }
    }
}
