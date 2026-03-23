<?php

namespace EasyDialogs;

final class PathMatcher
{
    public static function current_request_path(): string
    {
        $request_uri = isset($_SERVER['REQUEST_URI']) ? wp_unslash((string) $_SERVER['REQUEST_URI']) : '/';
        $path        = wp_parse_url($request_uri, PHP_URL_PATH);

        return self::normalize_path(is_string($path) ? $path : '/');
    }

    public static function matches(string $path, string $pattern): bool
    {
        $normalized_path    = self::normalize_path($path);
        $normalized_pattern = self::normalize_pattern($pattern);

        if ('*' === $normalized_pattern) {
            return true;
        }

        $regex = '#^' . str_replace('\\*', '.*', preg_quote($normalized_pattern, '#')) . '$#i';

        return 1 === preg_match($regex, $normalized_path);
    }

    public static function matches_any(string $path, string $patterns): bool
    {
        $lines = preg_split('/\r\n|\r|\n/', $patterns) ?: array();

        foreach ($lines as $line) {
            $line = trim((string) $line);

            if ('' === $line) {
                continue;
            }

            if (self::matches($path, $line)) {
                return true;
            }
        }

        return false;
    }

    public static function normalize_path(string $path): string
    {
        $path = trim($path);

        if ('' === $path) {
            return '/';
        }

        $path = '/' . ltrim($path, '/');
        $path = preg_replace('#/+#', '/', $path) ?: '/';

        if ('/' !== $path) {
            $path = rtrim($path, '/');
        }

        return '' === $path ? '/' : $path;
    }

    public static function normalize_pattern(string $pattern): string
    {
        $pattern = trim($pattern);

        if ('*' === $pattern) {
            return '*';
        }

        return self::normalize_path($pattern);
    }
}
