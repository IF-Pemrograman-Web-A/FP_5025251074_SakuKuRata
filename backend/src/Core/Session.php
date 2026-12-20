<?php
declare(strict_types=1);

namespace SakuKuRata\Core;

/** Pembungkus session PHP (cookie HttpOnly, SameSite, Secure di production). */
final class Session
{
    private static function start(): void
    {
        if (session_status() === PHP_SESSION_ACTIVE) {
            return;
        }
        $lifetime = 60 * 60 * 24 * 7; // 7 hari
        ini_set('session.use_strict_mode', '1');
        ini_set('session.use_only_cookies', '1');
        ini_set('session.gc_maxlifetime', (string) $lifetime);
        session_name(Env::get('SESSION_NAME', 'sakukurata_session'));
        session_set_cookie_params([
            'lifetime' => $lifetime,
            'path' => '/',
            // SESSION_COOKIE_SECURE=true di produksi (HTTPS); bawaan mengikuti APP_ENV.
            'secure' => Env::bool('SESSION_COOKIE_SECURE', Env::get('APP_ENV', 'development') === 'production'),
            'httponly' => true,
            'samesite' => Env::get('SESSION_SAMESITE', 'Lax'),
        ]);
        session_start();
    }

    public static function userId(): ?int
    {
        // Tanpa cookie session, tidak perlu membuat session baru untuk pengunjung anonim.
        if (session_status() !== PHP_SESSION_ACTIVE && !isset($_COOKIE[Env::get('SESSION_NAME', 'sakukurata_session')])) {
            return null;
        }
        self::start();
        $id = $_SESSION['user_id'] ?? null;
        return is_int($id) ? $id : null;
    }

    /** ID user yang sedang login; melempar 401 jika belum login. */
    public static function requireUserId(): int
    {
        return self::userId() ?? throw new HttpException(401, 'Silakan login terlebih dahulu.');
    }

    public static function login(int $userId): void
    {
        self::start();
        session_regenerate_id(true); // cegah session fixation
        $_SESSION['user_id'] = $userId;
    }

    public static function logout(): void
    {
        self::start();
        $_SESSION = [];
        $params = session_get_cookie_params();
        setcookie(session_name(), '', [
            'expires' => time() - 3600,
            'path' => $params['path'],
            'secure' => $params['secure'],
            'httponly' => $params['httponly'],
            'samesite' => $params['samesite'],
        ]);
        session_destroy();
    }
}
