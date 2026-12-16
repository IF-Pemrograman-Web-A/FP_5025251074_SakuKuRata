<?php
declare(strict_types=1);

namespace SakuKuRata\Controllers;

use SakuKuRata\Core\Database;
use SakuKuRata\Core\HttpException;
use SakuKuRata\Core\Request;
use SakuKuRata\Core\Response;
use SakuKuRata\Core\Session;
use SakuKuRata\Repositories\UserRepository;
use SakuKuRata\Services\AuthService;

/** Lapisan HTTP untuk autentikasi: baca request, panggil service, kelola session, kirim JSON. */
final class AuthController
{
    private AuthService $auth;

    public function __construct()
    {
        $this->auth = new AuthService(new UserRepository(Database::connection()));
    }

    /** @param array<string, string> $params */
    public function register(Request $request, array $params = []): never
    {
        $user = $this->auth->register($request->body());
        Session::login($user['id']);
        Response::success(['user' => $user], 'Registrasi berhasil.', 201);
    }

    /** @param array<string, string> $params */
    public function login(Request $request, array $params = []): never
    {
        $user = $this->auth->login($request->body());
        Session::login($user['id']);
        Response::success(['user' => $user], 'Login berhasil.');
    }

    /** @param array<string, string> $params */
    public function logout(Request $request, array $params = []): never
    {
        Session::logout();
        Response::success(null, 'Logout berhasil.');
    }

    /** @param array<string, string> $params */
    public function me(Request $request, array $params = []): never
    {
        $id = Session::userId() ?? throw new HttpException(401, 'Silakan login terlebih dahulu.');
        $user = $this->auth->currentUser($id);
        if ($user === null) { // akun sudah dihapus
            Session::logout();
            throw new HttpException(401, 'Sesi tidak valid. Silakan login kembali.');
        }
        Response::success(['user' => $user], 'OK');
    }
}
