<?php

namespace EasyDialogs;

final class Editor
{
    public function enqueue_assets(): void
    {
        $screen = get_current_screen();

        if (! $screen || PostType::POST_TYPE !== $screen->post_type) {
            return;
        }

        $script_basename = 'easy-dialogs-editor.min.js';
        $style_basename  = 'easy-dialogs-editor.min.css';
        $script_path     = plugin_dir_path(EASY_DIALOGS_FILE) . 'dist/' . $script_basename;
        $style_path      = plugin_dir_path(EASY_DIALOGS_FILE) . 'dist/' . $style_basename;
        $asset           = Plugin::asset_metadata('easy-dialogs-editor.min.asset.php');
        $dependencies    = array_values(
            array_unique(
                array_merge(
                    $asset['dependencies'],
                    array(
                        'wp-components',
                        'wp-core-data',
                        'wp-data',
                        'wp-dom-ready',
                        'wp-editor',
                        'wp-element',
                        'wp-i18n',
                        'wp-plugins',
                    )
                )
            )
        );

        if (file_exists($script_path)) {
            wp_enqueue_script(
                'easy-dialogs-editor',
                Plugin::asset_url($script_basename),
                $dependencies,
                $asset['version'],
                true
            );
        }

        if (file_exists($style_path)) {
            wp_enqueue_style(
                'easy-dialogs-editor',
                Plugin::asset_url($style_basename),
                array(),
                Plugin::asset_version($style_basename)
            );
        }
    }
}
