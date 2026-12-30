<?php
/**
 * Hardening for a headless install. WordPress is an admin-only backend: the public never sees its theme,
 * and anonymous visitors can reach only the read-only pa/v1 routes.
 */

defined( 'ABSPATH' ) || exit;

if ( ! defined( 'DISALLOW_FILE_EDIT' ) ) {
	define( 'DISALLOW_FILE_EDIT', true );
}

final class PA_Security {

	const MAX_FAILS   = 5;
	const LOCK_WINDOW = 900; // 15 minutes.

	public static function init(): void {
		// XML-RPC and pingbacks: common brute-force and DDoS amplification vectors.
		add_filter( 'xmlrpc_enabled', '__return_false' );
		add_filter( 'xmlrpc_methods', '__return_empty_array' );
		add_filter( 'wp_headers', array( __CLASS__, 'strip_headers' ) );
		add_filter( 'pings_open', '__return_false', 20 );

		// Version leaks.
		remove_action( 'wp_head', 'wp_generator' );
		add_filter( 'the_generator', '__return_empty_string' );

		// Application passwords are not needed by the frontend.
		add_filter( 'wp_is_application_passwords_available', '__return_false' );

		// Comments are off site-wide.
		add_filter( 'comments_open', '__return_false', 20 );
		add_filter( 'comments_array', '__return_empty_array', 10 );

		// REST lockdown for anonymous users.
		add_filter( 'rest_authentication_errors', array( __CLASS__, 'restrict_rest' ), 99 );
		add_filter( 'rest_endpoints', array( __CLASS__, 'hide_user_endpoints' ) );

		// User enumeration via ?author=N and the login screen.
		add_action( 'template_redirect', array( __CLASS__, 'headless_redirect' ), 0 );
		add_filter( 'login_errors', static fn() => 'Invalid login details.' );

		// Brute-force throttling.
		add_filter( 'authenticate', array( __CLASS__, 'check_lock' ), 30, 3 );
		add_action( 'wp_login_failed', array( __CLASS__, 'record_failure' ) );
		add_action( 'wp_login', array( __CLASS__, 'clear_failures' ) );

		// Uploads: no SVG / executable types.
		add_filter( 'upload_mimes', array( __CLASS__, 'mimes' ) );

		// Security headers for wp-admin and wp-login.
		add_action( 'send_headers', array( __CLASS__, 'headers' ) );
		add_action( 'admin_init', array( __CLASS__, 'headers' ) );
		add_action( 'login_init', array( __CLASS__, 'headers' ) );
	}

	public static function strip_headers( array $headers ): array {
		unset( $headers['X-Pingback'] );
		return $headers;
	}

	/**
	 * Anonymous requests may only hit pa/v1. Logged-in editors keep the full API for the block editor.
	 */
	public static function restrict_rest( $result ) {
		if ( null !== $result || is_user_logged_in() ) {
			return $result;
		}
		$route = isset( $GLOBALS['wp']->query_vars['rest_route'] ) ? (string) $GLOBALS['wp']->query_vars['rest_route'] : '';
		if ( '' === $route && isset( $_SERVER['REQUEST_URI'] ) ) {
			$path  = (string) wp_parse_url( esc_url_raw( wp_unslash( $_SERVER['REQUEST_URI'] ) ), PHP_URL_PATH );
			$route = (string) preg_replace( '#^.*?/' . preg_quote( rest_get_url_prefix(), '#' ) . '#', '', $path );
		}
		if ( 0 === strpos( '/' . ltrim( $route, '/' ), '/' . PA_Rest::NS . '/' ) ) {
			return $result;
		}
		return new WP_Error( 'rest_forbidden', 'Not available.', array( 'status' => 401 ) );
	}

	public static function hide_user_endpoints( array $endpoints ): array {
		if ( is_user_logged_in() ) {
			return $endpoints;
		}
		foreach ( array_keys( $endpoints ) as $route ) {
			if ( 0 === strpos( $route, '/wp/v2/users' ) ) {
				unset( $endpoints[ $route ] );
			}
		}
		return $endpoints;
	}

	/**
	 * The WordPress theme is never shown to visitors; send them to the real site instead.
	 */
	public static function headless_redirect(): void {
		if ( is_admin() || wp_doing_ajax() || ( defined( 'REST_REQUEST' ) && REST_REQUEST ) ) {
			return;
		}
		// Any address can carry ?robots=1 or ?preview=true, so neither may fall through to WordPress for visitors.
		if ( is_robots() ) {
			do_action( 'do_robots' );
			exit;
		}
		if ( is_preview() ) {
			if ( ! is_user_logged_in() ) {
				auth_redirect();
			}
			return;
		}
		// The CMS's own home address opens the dashboard (or the login screen), not the public site.
		$path = (string) wp_parse_url( isset( $_SERVER['REQUEST_URI'] ) ? wp_unslash( $_SERVER['REQUEST_URI'] ) : '/', PHP_URL_PATH ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- only compared.
		if ( '/' === $path || '' === $path ) {
			nocache_headers();
			wp_safe_redirect( admin_url(), 302, 'PA Headless' );
			exit;
		}
		$target = defined( 'PA_FRONTEND_URL' ) ? untrailingslashit( PA_FRONTEND_URL ) : '';
		if ( '' === $target ) {
			status_header( 404 );
			nocache_headers();
			exit;
		}
		wp_redirect( $target . '/', 301, 'PA Headless' ); // phpcs:ignore WordPress.Security.SafeRedirect.wp_redirect_wp_redirect -- constant destination.
		exit;
	}

	public static function client_ip(): string {
		$ip = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '';
		// Only trust Cloudflare's header when the origin is locked to Cloudflare IPs.
		if ( defined( 'PA_TRUST_CF_IP' ) && PA_TRUST_CF_IP && isset( $_SERVER['HTTP_CF_CONNECTING_IP'] ) ) {
			$ip = sanitize_text_field( wp_unslash( $_SERVER['HTTP_CF_CONNECTING_IP'] ) );
		}
		return filter_var( $ip, FILTER_VALIDATE_IP ) ? $ip : '0.0.0.0';
	}

	private static function lock_key(): string {
		return 'pa_login_' . md5( self::client_ip() );
	}

	public static function check_lock( $user, $username, $password ) {
		if ( (int) get_transient( self::lock_key() ) >= self::MAX_FAILS ) {
			return new WP_Error( 'pa_locked', 'Too many attempts. Try again in 15 minutes.' );
		}
		return $user;
	}

	public static function record_failure(): void {
		$key = self::lock_key();
		set_transient( $key, (int) get_transient( $key ) + 1, self::LOCK_WINDOW );
	}

	public static function clear_failures(): void {
		delete_transient( self::lock_key() );
	}

	public static function mimes( array $mimes ): array {
		return array(
			'jpg|jpeg|jpe' => 'image/jpeg',
			'png'          => 'image/png',
			'gif'          => 'image/gif',
			'webp'         => 'image/webp',
			'avif'         => 'image/avif',
			'pdf'          => 'application/pdf',
			'mp4|m4v'      => 'video/mp4',
			'webm'         => 'video/webm',
			'glb'          => 'model/gltf-binary',
		);
	}

	public static function headers(): void {
		if ( headers_sent() ) {
			return;
		}
		header( 'X-Content-Type-Options: nosniff' );
		header( 'X-Frame-Options: SAMEORIGIN' );
		header( 'Referrer-Policy: strict-origin-when-cross-origin' );
		header( 'Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()' );
		if ( is_ssl() ) {
			header( 'Strict-Transport-Security: max-age=31536000; includeSubDomains' );
		}
	}
}

PA_Security::init();
