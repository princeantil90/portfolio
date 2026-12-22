<?php
/**
 * Plugin Name:       PA Headless Portfolio
 * Description:       Turns WordPress into the headless CMS for the Prince Antil portfolio: content types, site settings, secure lead intake, cache revalidation and hardening.
 * Version:           1.0.0
 * Requires at least: 6.5
 * Requires PHP:      8.1
 * Author:            Prince Antil
 * License:           GPL-2.0-or-later
 * Text Domain:       pa-headless
 *
 * Secrets live in wp-config.php, never in the database:
 *   define( 'PA_FRONTEND_URL', 'https://princeantil.com' );
 *   define( 'PA_SHARED_SECRET', '<64+ random chars, same value as the frontend env>' );
 *   define( 'PA_READ_TOKEN', '<optional: require a bearer token for content reads>' );
 */

defined( 'ABSPATH' ) || exit;

define( 'PA_HEADLESS_VERSION', '1.0.0' );
define( 'PA_HEADLESS_DIR', plugin_dir_path( __FILE__ ) );

require_once PA_HEADLESS_DIR . 'includes/class-fields.php';
require_once PA_HEADLESS_DIR . 'includes/schema.php';
require_once PA_HEADLESS_DIR . 'includes/post-types.php';
require_once PA_HEADLESS_DIR . 'includes/settings.php';
require_once PA_HEADLESS_DIR . 'includes/serializers.php';
require_once PA_HEADLESS_DIR . 'includes/rest.php';
require_once PA_HEADLESS_DIR . 'includes/leads.php';
require_once PA_HEADLESS_DIR . 'includes/revalidate.php';
require_once PA_HEADLESS_DIR . 'includes/security.php';
require_once PA_HEADLESS_DIR . 'includes/media.php';

if ( defined( 'WP_CLI' ) && WP_CLI ) {
	require_once PA_HEADLESS_DIR . 'includes/cli.php';
}

register_activation_hook(
	__FILE__,
	static function () {
		PA_Post_Types::register();
		flush_rewrite_rules();
	}
);

register_deactivation_hook( __FILE__, 'flush_rewrite_rules' );

/**
 * Shared secret helper. Returns empty string when not configured so callers fail closed.
 */
function pa_shared_secret(): string {
	return ( defined( 'PA_SHARED_SECRET' ) && is_string( PA_SHARED_SECRET ) && strlen( PA_SHARED_SECRET ) >= 32 )
		? PA_SHARED_SECRET
		: '';
}
