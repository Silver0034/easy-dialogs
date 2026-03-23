<?php

namespace EasyDialogs;

use WP_Query;

final class PostType
{
    public const POST_TYPE = 'easy-dialog';

    public function register(): void
    {
        register_post_type(
            self::POST_TYPE,
            array(
                'labels' => array(
                    'name'               => __('Easy Dialogs', 'easy-dialogs'),
                    'singular_name'      => __('Easy Dialog', 'easy-dialogs'),
                    'add_new'            => __('Add Dialog', 'easy-dialogs'),
                    'add_new_item'       => __('Add New Dialog', 'easy-dialogs'),
                    'edit_item'          => __('Edit Dialog', 'easy-dialogs'),
                    'new_item'           => __('New Dialog', 'easy-dialogs'),
                    'view_item'          => __('View Dialog', 'easy-dialogs'),
                    'search_items'       => __('Search Dialogs', 'easy-dialogs'),
                    'not_found'          => __('No dialogs found.', 'easy-dialogs'),
                    'not_found_in_trash' => __('No dialogs found in Trash.', 'easy-dialogs'),
                    'menu_name'          => __('Easy Dialogs', 'easy-dialogs'),
                ),
                'public'              => false,
                'publicly_queryable'  => false,
                'exclude_from_search' => true,
                'show_ui'             => true,
                'show_in_menu'        => true,
                'show_in_rest'        => true,
                'show_in_nav_menus'   => false,
                'has_archive'         => false,
                'rewrite'             => false,
                'query_var'           => false,
                'map_meta_cap'        => true,
                'menu_icon'           => 'dashicons-format-chat',
                'supports'            => array('title', 'editor', 'revisions'),
            )
        );
    }

    public function prevent_public_access(): void
    {
        if (is_admin()) {
            return;
        }

        $post_id = get_queried_object_id();

        if (! $post_id || self::POST_TYPE !== get_post_type($post_id)) {
            return;
        }

        global $wp_query;

        if ($wp_query instanceof WP_Query) {
            $wp_query->set_404();
        }

        status_header(404);
        nocache_headers();

        $template = get_404_template();

        if ('' !== $template) {
            include $template;
        }

        exit;
    }
}
