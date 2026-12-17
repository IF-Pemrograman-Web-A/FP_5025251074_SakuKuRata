<?php
declare(strict_types=1);

namespace SakuKuRata\Core;

/** Membaca parameter path. ID yang tidak valid diperlakukan sama seperti data yang tidak ada (404). */
final class RouteParams
{
    /** @param array<string, string> $params */
    public static function id(array $params, string $notFoundMessage): int
    {
        $raw = $params['id'] ?? '';
        if (!ctype_digit($raw) || strlen($raw) > 10 || (int) $raw < 1) {
            throw new HttpException(404, $notFoundMessage);
        }
        return (int) $raw;
    }
}
