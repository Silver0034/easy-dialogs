<?php

namespace EasyDialogs;

final class Meta
{
    public const START_DATE           = '_easy_dialog_start_date';
    public const END_DATE             = '_easy_dialog_end_date';
    public const WIDTH                = '_easy_dialog_width';
    public const FREQUENCY            = '_easy_dialog_frequency';
    public const PAGE_SCOPE           = '_easy_dialog_page_scope';
    public const PAGE_PATHS           = '_easy_dialog_page_paths';
    public const EXCLUDE_PATHS        = '_easy_dialog_exclude_matching_paths';
    public const SHOW_CLOSE_ICON      = '_easy_dialog_show_close_icon';
    public const DELAY_SECONDS        = '_easy_dialog_delay_seconds';

    public function register(): void
    {
        register_post_meta(
            PostType::POST_TYPE,
            self::START_DATE,
            array(
                'type'              => 'string',
                'single'            => true,
                'default'           => '',
                'sanitize_callback' => array($this, 'sanitize_date'),
                'auth_callback'     => array($this, 'can_edit_dialogs'),
                'show_in_rest'      => array(
                    'schema' => array(
                        'type'    => 'string',
                        'default' => '',
                    ),
                ),
            )
        );

        register_post_meta(
            PostType::POST_TYPE,
            self::END_DATE,
            array(
                'type'              => 'string',
                'single'            => true,
                'default'           => '',
                'sanitize_callback' => array($this, 'sanitize_date'),
                'auth_callback'     => array($this, 'can_edit_dialogs'),
                'show_in_rest'      => array(
                    'schema' => array(
                        'type'    => 'string',
                        'default' => '',
                    ),
                ),
            )
        );

        register_post_meta(
            PostType::POST_TYPE,
            self::WIDTH,
            array(
                'type'              => 'string',
                'single'            => true,
                'default'           => '',
                'sanitize_callback' => array($this, 'sanitize_width'),
                'auth_callback'     => array($this, 'can_edit_dialogs'),
                'show_in_rest'      => array(
                    'schema' => array(
                        'type'    => 'string',
                        'default' => '',
                    ),
                ),
            )
        );

        register_post_meta(
            PostType::POST_TYPE,
            self::FREQUENCY,
            array(
                'type'              => 'string',
                'single'            => true,
                'default'           => 'always',
                'sanitize_callback' => array($this, 'sanitize_frequency'),
                'auth_callback'     => array($this, 'can_edit_dialogs'),
                'show_in_rest'      => array(
                    'schema' => array(
                        'type'    => 'string',
                        'default' => 'always',
                    ),
                ),
            )
        );

        register_post_meta(
            PostType::POST_TYPE,
            self::PAGE_SCOPE,
            array(
                'type'              => 'string',
                'single'            => true,
                'default'           => 'all',
                'sanitize_callback' => array($this, 'sanitize_page_scope'),
                'auth_callback'     => array($this, 'can_edit_dialogs'),
                'show_in_rest'      => array(
                    'schema' => array(
                        'type'    => 'string',
                        'default' => 'all',
                    ),
                ),
            )
        );

        register_post_meta(
            PostType::POST_TYPE,
            self::PAGE_PATHS,
            array(
                'type'              => 'string',
                'single'            => true,
                'default'           => '',
                'sanitize_callback' => array($this, 'sanitize_page_paths'),
                'auth_callback'     => array($this, 'can_edit_dialogs'),
                'show_in_rest'      => array(
                    'schema' => array(
                        'type'    => 'string',
                        'default' => '',
                    ),
                ),
            )
        );

        register_post_meta(
            PostType::POST_TYPE,
            self::EXCLUDE_PATHS,
            array(
                'type'              => 'boolean',
                'single'            => true,
                'default'           => false,
                'sanitize_callback' => array($this, 'sanitize_boolean'),
                'auth_callback'     => array($this, 'can_edit_dialogs'),
                'show_in_rest'      => array(
                    'schema' => array(
                        'type'    => 'boolean',
                        'default' => false,
                    ),
                ),
            )
        );

        register_post_meta(
            PostType::POST_TYPE,
            self::SHOW_CLOSE_ICON,
            array(
                'type'              => 'boolean',
                'single'            => true,
                'default'           => true,
                'sanitize_callback' => array($this, 'sanitize_boolean'),
                'auth_callback'     => array($this, 'can_edit_dialogs'),
                'show_in_rest'      => array(
                    'schema' => array(
                        'type'    => 'boolean',
                        'default' => true,
                    ),
                ),
            )
        );

        register_post_meta(
            PostType::POST_TYPE,
            self::DELAY_SECONDS,
            array(
                'type'              => 'integer',
                'single'            => true,
                'default'           => 0,
                'sanitize_callback' => array($this, 'sanitize_delay_seconds'),
                'auth_callback'     => array($this, 'can_edit_dialogs'),
                'show_in_rest'      => array(
                    'schema' => array(
                        'type'    => 'integer',
                        'default' => 0,
                    ),
                ),
            )
        );
    }

    public function can_edit_dialogs(bool $allowed, string $meta_key, int $post_id): bool
    {
        unset($allowed, $meta_key);

        return current_user_can('edit_post', $post_id);
    }

    public function sanitize_boolean(mixed $value): bool
    {
        return rest_sanitize_boolean($value);
    }

    public function sanitize_date(mixed $value): string
    {
        if (! is_string($value)) {
            return '';
        }

        $value = trim($value);

        if ('' === $value) {
            return '';
        }

        return 1 === preg_match('/^\d{4}-\d{2}-\d{2}$/', $value) ? $value : '';
    }

    public function sanitize_delay_seconds(mixed $value): int
    {
        return max(0, absint($value));
    }

    public function sanitize_frequency(mixed $value): string
    {
        return 'once' === $value ? 'once' : 'always';
    }

    public function sanitize_page_paths(mixed $value): string
    {
        if (! is_string($value)) {
            return '';
        }

        $lines      = preg_split('/\r\n|\r|\n/', $value) ?: array();
        $normalized = array();

        foreach ($lines as $line) {
            $line = trim((string) $line);

            if ('' === $line) {
                continue;
            }

            $normalized[] = PathMatcher::normalize_pattern($line);
        }

        $normalized = array_values(array_unique($normalized));

        return implode("\n", $normalized);
    }

    public function sanitize_page_scope(mixed $value): string
    {
        return 'some' === $value ? 'some' : 'all';
    }

    public function sanitize_width(mixed $value): string
    {
        if (! is_string($value)) {
            return '';
        }

        $value = trim($value);

        if ('' === $value) {
            return '';
        }

        return 1 === preg_match('/^-?(?:\d+|\d*\.\d+)(px|%|em|rem|vw|vh|svw|svh|lvw|lvh|dvw|dvh)$/', $value) ? $value : '';
    }
}
