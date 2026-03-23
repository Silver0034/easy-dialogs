<?php

namespace EasyDialogs;

use WP_Post;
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
                'supports'            => array('title', 'editor', 'revisions', 'custom-fields'),
            )
        );
    }

    public function prevent_public_access(): void
    {
        if (is_admin()) {
            return;
        }

        if (is_singular(self::POST_TYPE) || is_post_type_archive(self::POST_TYPE)) {
            $this->send_404();

            return;
        }

        $post_id = get_queried_object_id();

        if ($post_id && self::POST_TYPE === get_post_type($post_id)) {
            $this->send_404();

            return;
        }

        foreach (array('p', 'page_id') as $query_var) {
            $direct_post_id = absint(get_query_var($query_var));

            if ($direct_post_id && self::POST_TYPE === get_post_type($direct_post_id)) {
                $this->send_404();

                return;
            }
        }

        $queried_object = get_queried_object();

        if (! $queried_object instanceof WP_Post || self::POST_TYPE !== $queried_object->post_type) {
            return;
        }

        $this->send_404();
    }

    public function exclude_from_search_queries(WP_Query $query): void
    {
        if (is_admin() || ! $query->is_main_query() || ! $query->is_search()) {
            return;
        }

        $post_type = $query->get('post_type');

        if (empty($post_type)) {
            return;
        }

        $searchable_post_types = array_values(
            array_diff(
                get_post_types(
                    array(
                        'exclude_from_search' => false,
                    ),
                    'names'
                ),
                array(self::POST_TYPE)
            )
        );

        if ('any' === $post_type || self::POST_TYPE === $post_type) {
            $query->set('post_type', $searchable_post_types);

            return;
        }

        if (! is_array($post_type)) {
            return;
        }

        $query->set(
            'post_type',
            array_values(array_diff($post_type, array(self::POST_TYPE)))
        );
    }

    private function send_404(): void
    {
        global $wp_query;

        if ($wp_query instanceof WP_Query) {
            $wp_query->set_404();
        }

        status_header(404);
        nocache_headers();

        $template = get_404_template();

        if ('' !== $template) {
            include $template;

            exit;
        }

        wp_die(esc_html__('Not found.', 'easy-dialogs'), '', array('response' => 404));
    }
}
