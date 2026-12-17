<?php
declare(strict_types=1);

namespace SakuKuRata\Controllers;

use SakuKuRata\Core\Database;
use SakuKuRata\Core\Request;
use SakuKuRata\Core\Response;
use SakuKuRata\Core\Session;
use SakuKuRata\Repositories\CategoryRepository;
use SakuKuRata\Repositories\TransactionRepository;
use SakuKuRata\Repositories\WalletRepository;
use SakuKuRata\Services\SummaryService;

final class SummaryController
{
    private const QUERY_KEYS = ['wallet_id', 'category_id', 'type', 'from', 'to', 'limit'];

    private SummaryService $summary;

    public function __construct()
    {
        $pdo = Database::connection();
        $this->summary = new SummaryService(
            new TransactionRepository($pdo),
            new WalletRepository($pdo),
            new CategoryRepository($pdo)
        );
    }

    /** @param array<string, string> $params  Query opsional: from, to, wallet_id, category_id, type, limit */
    public function show(Request $request, array $params = []): never
    {
        $query = [];
        foreach (self::QUERY_KEYS as $key) {
            $query[$key] = $request->query($key);
        }
        Response::success($this->summary->summary(Session::requireUserId(), $query), 'OK');
    }
}
