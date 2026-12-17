<?php

namespace EasyDialogs;

use DateTimeImmutable;
use WP_Post;

final class FrontendRenderer
{
    /**
     * @var WP_Post[]|null
     */
    private ?array $active_dialogs = null;

    /**
     * @var array<int, string>
     */
    private array $rendered_content = array();

    public function enqueue_assets(): void
    {
        $dialogs = $this->get_active_dialogs();

        if (array() === $dialogs) {
            return;
        }

        $this->prime_rendered_content($dialogs);

        $script_basename = 'easy-dialogs.min.js';
        $style_basename  = 'easy-dialogs.min.css';
        $script_path     = plugin_dir_path(EASY_DIALOGS_FILE) . 'dist/' . $script_basename;
        $style_path      = plugin_dir_path(EASY_DIALOGS_FILE) . 'dist/' . $style_basename;
        $asset           = Plugin::asset_metadata('easy-dialogs.min.asset.php');

        if (file_exists($script_path)) {
            wp_enqueue_script(
                'easy-dialogs',
                Plugin::asset_url($script_basename),
                $asset['dependencies'],
                $asset['version'],
                true
            );
        }

        if (file_exists($style_path)) {
            wp_enqueue_style(
                'easy-dialogs',
                Plugin::asset_url($style_basename),
                array(),
                Plugin::asset_version($style_basename)
            );
        }
    }

    /**
     * Stop Cookiebot's automatic blocking from holding back the dialog script.
     *
     * @param array<string, string|bool> $attributes
     * @return array<string, string|bool>
     */
    public function exempt_script_from_cookiebot(array $attributes): array
    {
        if ('easy-dialogs-js' === ($attributes['id'] ?? '')) {
            $attributes['data-cookieconsent'] = 'ignore';
        }

        return $attributes;
    }

    /**
     * Keep WP Rocket's Remove Unused CSS from stripping the dialog stylesheet.
     *
     * Used here instead of rocket_rucss_safelist, which only applies when used
     * CSS is generated and so misses dialogs that start showing after that.
     */
    public function exempt_stylesheet_from_rucss(mixed $exclusions): array
    {
        $exclusions   = (array) $exclusions;
        $exclusions[] = '/easy-dialogs/dist/easy-dialogs.min.css';

        return $exclusions;
    }

    /**
     * Let dialogs open without waiting for the visitor to interact when
     * WP Rocket's Delay JavaScript Execution is on.
     */
    public function exempt_script_from_delay_js(mixed $exclusions): array
    {
        $exclusions   = (array) $exclusions;
        $exclusions[] = '/easy-dialogs/dist/easy-dialogs.min.js';

        return $exclusions;
    }

    public function render_dialogs(): void
    {
        $dialogs = $this->get_active_dialogs();

        if (array() === $dialogs) {
            return;
        }

        echo '<div id="easy-dialogs-root" hidden>';

        foreach ($dialogs as $dialog) {
            setup_postdata($dialog);
            $this->render_dialog($dialog);
        }

        echo '</div>';

        wp_reset_postdata();
    }

    /**
     * @return WP_Post[]
     */
    private function get_active_dialogs(): array
    {
        if (null !== $this->active_dialogs) {
            return $this->active_dialogs;
        }

        if (is_admin() || wp_doing_ajax() || is_feed()) {
            $this->active_dialogs = array();

            return $this->active_dialogs;
        }

        $dialogs = get_posts(
            array(
                'post_type'        => PostType::POST_TYPE,
                'post_status'      => 'publish',
                'numberposts'      => -1,
                'orderby'          => array(
                    'menu_order' => 'ASC',
                    'date'       => 'ASC',
                ),
                'suppress_filters' => false,
            )
        );

        $this->active_dialogs = array_values(
            array_filter(
                $dialogs,
                array($this, 'is_dialog_active')
            )
        );

        return $this->active_dialogs;
    }

    private function is_dialog_active(WP_Post $dialog): bool
    {
        if (! $this->is_within_schedule($dialog)) {
            return false;
        }

        $page_scope = (string) get_post_meta($dialog->ID, Meta::PAGE_SCOPE, true);

        if ('some' !== $page_scope) {
            return true;
        }

        $page_paths = (string) get_post_meta($dialog->ID, Meta::PAGE_PATHS, true);

        if ('' === trim($page_paths)) {
            return false;
        }

        $matches_path = PathMatcher::matches_any(PathMatcher::current_request_path(), $page_paths);
        $exclude      = (bool) get_post_meta($dialog->ID, Meta::EXCLUDE_PATHS, true);

        return $exclude ? ! $matches_path : $matches_path;
    }

    private function is_within_schedule(WP_Post $dialog): bool
    {
        $now        = current_datetime();
        $start_date = $this->parse_date((string) get_post_meta($dialog->ID, Meta::START_DATE, true));
        $end_date   = $this->parse_date((string) get_post_meta($dialog->ID, Meta::END_DATE, true));

        if ($start_date instanceof DateTimeImmutable && $now < $start_date) {
            return false;
        }

        if ($end_date instanceof DateTimeImmutable && $now >= $end_date) {
            return false;
        }

        return true;
    }

    private function parse_date(string $value): ?DateTimeImmutable
    {
        if ('' === trim($value)) {
            return null;
        }

        $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value, wp_timezone());

        if (! $date instanceof DateTimeImmutable) {
            return null;
        }

        return $date->setTime(0, 0);
    }

    private function render_dialog(WP_Post $dialog): void
    {
        $title           = get_the_title($dialog);
        $content         = $this->get_rendered_content($dialog);
        $width           = (string) get_post_meta($dialog->ID, Meta::WIDTH, true);
        $delay_seconds   = (int) get_post_meta($dialog->ID, Meta::DELAY_SECONDS, true);
        $frequency       = (string) get_post_meta($dialog->ID, Meta::FREQUENCY, true);
        $show_close_icon = (bool) get_post_meta($dialog->ID, Meta::SHOW_CLOSE_ICON, true);
        $close_class     = $show_close_icon
            ? 'easy-dialogs__close'
            : 'easy-dialogs__close easy-dialogs__close--focus-only';
        $aria_label      = '' !== $title ? esc_attr($title) : esc_attr__('Site dialog', 'easy-dialogs');
        $style_attribute = '' !== $width
            ? ' style="--easy-dialog-width: ' . esc_attr($width) . ';"'
            : '';

        echo '<dialog';
        echo ' id="easy-dialog-' . esc_attr((string) $dialog->ID) . '"';
        echo ' class="easy-dialogs__dialog"';
        echo ' data-easy-dialog';
        echo ' data-easy-dialog-id="' . esc_attr((string) $dialog->ID) . '"';
        echo ' data-easy-dialog-delay="' . esc_attr((string) max(0, $delay_seconds)) . '"';
        echo ' data-easy-dialog-show-once="' . esc_attr('once' === $frequency ? '1' : '0') . '"';
        if ('' !== $title) {
            echo ' data-easy-dialog-title="' . esc_attr($title) . '"';
        }
        echo $style_attribute;
        echo ' tabindex="-1"';
        echo ' aria-label="' . $aria_label . '"';
        echo '>';
        echo '<div class="easy-dialogs__inner">';

        echo '<button type="button" class="' . esc_attr($close_class) . '" data-easy-dialog-close aria-label="' . esc_attr__('Close dialog', 'easy-dialogs') . '">';
        echo '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="4"><path d="M24 44c11.046 0 20-8.954 20-20S35.046 4 24 4S4 12.954 4 24s8.954 20 20 20Z"/><path stroke-linecap="round" d="M29.657 18.343L18.343 29.657m0-11.314l11.314 11.314"/></g></svg>';
        echo '</button>';

        echo '<div class="easy-dialogs__content">' . $content . '</div>';
        echo '</div>';
        echo '</dialog>';
    }

    /**
     * @param WP_Post[] $dialogs
     */
    private function prime_rendered_content(array $dialogs): void
    {
        foreach ($dialogs as $dialog) {
            if (isset($this->rendered_content[$dialog->ID])) {
                continue;
            }

            setup_postdata($dialog);
            $this->rendered_content[$dialog->ID] = apply_filters('the_content', $dialog->post_content);
        }

        wp_reset_postdata();
    }

    private function get_rendered_content(WP_Post $dialog): string
    {
        if (! isset($this->rendered_content[$dialog->ID])) {
            setup_postdata($dialog);
            $this->rendered_content[$dialog->ID] = apply_filters('the_content', $dialog->post_content);
            wp_reset_postdata();
        }

        return $this->rendered_content[$dialog->ID];
    }
}
