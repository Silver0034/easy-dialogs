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

    public function enqueue_assets(): void
    {
        if (array() === $this->get_active_dialogs()) {
            return;
        }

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
        $title_id        = 'easy-dialog-title-' . $dialog->ID;
        $content         = apply_filters('the_content', $dialog->post_content);
        $width           = (string) get_post_meta($dialog->ID, Meta::WIDTH, true);
        $delay_seconds   = (int) get_post_meta($dialog->ID, Meta::DELAY_SECONDS, true);
        $frequency       = (string) get_post_meta($dialog->ID, Meta::FREQUENCY, true);
        $show_close_icon = (bool) get_post_meta($dialog->ID, Meta::SHOW_CLOSE_ICON, true);
        $label_attribute = '' !== $title
            ? ' aria-labelledby="' . esc_attr($title_id) . '"'
            : ' aria-label="' . esc_attr__('Site dialog', 'easy-dialogs') . '"';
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
        echo $style_attribute;
        echo $label_attribute;
        echo '>';
        echo '<div class="easy-dialogs__inner">';

        if ($show_close_icon) {
            echo '<button type="button" class="easy-dialogs__close" data-easy-dialog-close aria-label="' . esc_attr__('Close dialog', 'easy-dialogs') . '">';
            echo '<span aria-hidden="true">&times;</span>';
            echo '</button>';
        }

        if ('' !== $title) {
            echo '<h2 class="easy-dialogs__title" id="' . esc_attr($title_id) . '">' . esc_html($title) . '</h2>';
        }

        echo '<div class="easy-dialogs__content">' . $content . '</div>';
        echo '</div>';
        echo '</dialog>';
    }
}
