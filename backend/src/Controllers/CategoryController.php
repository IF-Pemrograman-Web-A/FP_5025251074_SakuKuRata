<?php
declare(strict_types=1);

namespace SakuKuRata\Controllers;

use SakuKuRata\Core\Database;
use SakuKuRata\Core\Request;
use SakuKuRata\Core\Response;
use SakuKuRata\Core\RouteParams;
use SakuKuRata\Core\Session;
use SakuKuRata\Repositories\CategoryRepository;
use SakuKuRata\Services\CategoryService;

/** Lapisan HTTP untuk kategori. Semua route-nya dilindungi AuthMiddleware. */
final class CategoryController
{
    private CategoryService $categories;

    public function __construct()
    {
        $this->categories = new CategoryService(new CategoryRepository(Database::connection()));
    }

    /** @param array<string, string> $params  Query opsional: ?type=income|expense */
    public function index(Request $request, array $params = []): never
    {
        $categories = $this->categories->list(Session::requireUserId(), $request->query('type'));
        Response::success(['categories' => $categories], 'OK');
    }

    /** @param array<string, string> $params */
    public function store(Request $request, array $params = []): never
    {
        $category = $this->categories->create(Session::requireUserId(), $request->body());
        Response::success(['category' => $category], 'Kategori berhasil ditambahkan.', 201);
    }

    /** @param array<string, string> $params */
    public function update(Request $request, array $params = []): never
    {
        $id = RouteParams::id($params, 'Kategori tidak ditemukan.');
        $category = $this->categories->update(Session::requireUserId(), $id, $request->body());
        Response::success(['category' => $category], 'Kategori berhasil diperbarui.');
    }

    /** @param array<string, string> $params */
    public function destroy(Request $request, array $params = []): never
    {
        $id = RouteParams::id($params, 'Kategori tidak ditemukan.');
        $this->categories->delete(Session::requireUserId(), $id);
        Response::success(null, 'Kategori berhasil dihapus.');
    }
}
