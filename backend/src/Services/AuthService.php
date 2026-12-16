<?php
declare(strict_types=1);

namespace SakuKuRata\Services;

use PDOException;
use SakuKuRata\Core\HttpException;
use SakuKuRata\Core\Validator;
use SakuKuRata\Repositories\UserRepository;

/** Aturan bisnis autentikasi: validasi, hash password, verifikasi kredensial. */
final class AuthService
{
    /** Hash palsu agar waktu respons login tidak membocorkan apakah email terdaftar. */
    private const DUMMY_HASH = '$2y$10$WQ3Y8LqWDz/n6rgd73BkdutQjpx3XmqRrXzcRKFmihSsLL3EKRk6.';

    public function __construct(private readonly UserRepository $users)
    {
    }

    /**
     * @param array<string, mixed> $input
     * @return array{id:int, name:string, email:string, created_at:string}
     */
    public function register(array $input): array
    {
        (new Validator($input))
            ->required('name', 'Nama')->length('name', 'Nama', 2, 100)
            ->required('email', 'Email')->email('email')->length('email', 'Email', 3, 255)
            ->password('password', 'Password')
            ->validate();

        $name = trim((string) $input['name']);
        $email = strtolower(trim((string) $input['email']));
        $duplicate = new HttpException(422, 'Data yang dikirim tidak valid.', ['email' => 'Email sudah terdaftar.']);

        if ($this->users->findByEmail($email) !== null) {
            throw $duplicate;
        }

        try {
            $id = $this->users->create($name, $email, password_hash((string) $input['password'], PASSWORD_DEFAULT));
        } catch (PDOException $e) {
            if ($e->getCode() === '23000') { // race: email baru saja dipakai
                throw $duplicate;
            }
            throw $e;
        }

        return $this->publicUser($this->users->findById($id) ?? throw new HttpException(500, 'Gagal membuat akun.'));
    }

    /**
     * @param array<string, mixed> $input
     * @return array{id:int, name:string, email:string, created_at:string}
     */
    public function login(array $input): array
    {
        (new Validator($input))
            ->required('email', 'Email')->email('email')
            ->required('password', 'Password')
            ->validate();

        $user = $this->users->findByEmail(strtolower(trim((string) $input['email'])));
        $hash = $user['password_hash'] ?? self::DUMMY_HASH;
        $ok = password_verify((string) $input['password'], $hash);

        if ($user === null || !$ok) {
            throw new HttpException(401, 'Email atau password salah.');
        }
        return $this->publicUser($user);
    }

    /** @return array{id:int, name:string, email:string, created_at:string} */
    public function currentUser(int $id): ?array
    {
        $user = $this->users->findById($id);
        return $user === null ? null : $this->publicUser($user);
    }

    /** @param array<string, mixed> $row */
    private function publicUser(array $row): array
    {
        return [
            'id' => (int) $row['id'],
            'name' => (string) $row['name'],
            'email' => (string) $row['email'],
            'created_at' => (string) $row['created_at'],
        ];
    }
}
