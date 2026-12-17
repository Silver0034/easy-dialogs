<?php

namespace EasyDialogs;

final class Plugin
{
    private static ?self $instance = null;

    private function __construct(
        private PostType $post_type,
        private Meta $meta,
        private Editor $editor,
        private FrontendRenderer $frontend_renderer,
    ) {}

    public static function boot(): void
    {
        if (null !== self::$instance) {
            return;
        }

        self::$instance = new self(
            new PostType(),
            new Meta(),
            new Editor(),
            new FrontendRenderer(),
        );

        self::$instance->register_hooks();
    }

    public static function asset_metadata(string $basename): array
    {
        $default = array(
            'dependencies' => array(),
            'version'      => EASY_DIALOGS_VERSION,
        );

        $path = plugin_dir_path(EASY_DIALOGS_FILE) . 'dist/' . $basename;

        if (! file_exists($path)) {
            return $default;
        }

        $asset = require $path;

        if (! is_array($asset)) {
            return $default;
        }

        return wp_parse_args($asset, $default);
    }

    public static function asset_url(string $basename): string
    {
        return plugins_url('dist/' . $basename, EASY_DIALOGS_FILE);
    }

    public static function asset_version(string $basename): string
    {
        $path = plugin_dir_path(EASY_DIALOGS_FILE) . 'dist/' . $basename;

        if (! file_exists($path)) {
            return EASY_DIALOGS_VERSION;
        }

        return (string) filemtime($path);
    }

    private function register_hooks(): void
    {
        add_action('init', array($this->post_type, 'register'));
        add_action('init', array($this->meta, 'register'));
        add_action('pre_get_posts', array($this->post_type, 'exclude_from_search_queries'));
        add_action('template_redirect', array($this->post_type, 'prevent_public_access'));
        add_action('enqueue_block_editor_assets', array($this->editor, 'enqueue_assets'));
        add_action('wp_enqueue_scripts', array($this->frontend_renderer, 'enqueue_assets'), 0);
        add_filter('wp_script_attributes', array($this->frontend_renderer, 'exempt_script_from_cookiebot'));
        add_filter('rocket_rucss_external_exclusions', array($this->frontend_renderer, 'exempt_stylesheet_from_rucss'));
        add_filter('rocket_delay_js_exclusions', array($this->frontend_renderer, 'exempt_script_from_delay_js'));
        add_action('wp_footer', array($this->frontend_renderer, 'render_dialogs'), 20);
    }
}
