<?php

/**
 * Plugin Name: Easy Dialogs
 * Description: Manage private, conditionally rendered dialogs with block editor content.
 * Version: 0.2.0
 * Requires at least: 6.9.4
 * Requires PHP: 8.2
 * Author: Jacob Lodes
 * Text Domain: easy-dialogs
 */

if (! defined('ABSPATH')) {
    exit;
}

define('EASY_DIALOGS_FILE', __FILE__);
define('EASY_DIALOGS_VERSION', '0.2.0');

require_once __DIR__ . '/src/php/PathMatcher.php';
require_once __DIR__ . '/src/php/PostType.php';
require_once __DIR__ . '/src/php/Meta.php';
require_once __DIR__ . '/src/php/Editor.php';
require_once __DIR__ . '/src/php/FrontendRenderer.php';
require_once __DIR__ . '/src/php/Plugin.php';

EasyDialogs\Plugin::boot();
