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

    public function validate(): void
    {
        if ($this->errors !== []) {
            throw new HttpException(422, 'Data yang dikirim tidak valid.', $this->errors);
        }
    }
}
