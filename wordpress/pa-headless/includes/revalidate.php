<?php
/**
 * Tells the edge frontend to refresh its content cache whenever something changes in WordPress.
 */

defined( 'ABSPATH' ) || exit;

final class PA_Revalidate {

	private static bool $pending = false;

	public static function init(): void {
		add_action( 'save_post', array( __CLASS__, 'on_post' ), 20, 2 );
		add_action( 'deleted_post', array( __CLASS__, 'queue' ) );
		add_action( 'trashed_post', array( __CLASS__, 'queue' ) );
		add_action( 'edit_attachment', array( __CLASS__, 'queue' ) );
		add_action( 'update_option_' . PA_Settings::OPTION, array( __CLASS__, 'queue' ) );
		add_action( 'add_option_' . PA_Settings::OPTION, array( __CLASS__, 'queue' ) );
		add_action( 'shutdown', array( __CLASS__, 'send' ) );
	}

	public static function on_post( int $post_id, WP_Post $post ): void {
		if ( wp_is_post_revision( $post_id ) || 'pa_lead' === $post->post_type || 'auto-draft' === $post->post_status ) {
			return;
		}
		self::queue();
	}

	public static function queue(): void {
		PA_Rest::flush();
		self::$pending = true;
	}

	/**
	 * One non-blocking signed ping per request, no matter how many things changed.
	 */
	public static function send(): void {
		if ( ! self::$pending || ! defined( 'PA_FRONTEND_URL' ) || '' === pa_shared_secret() ) {
			return;
		}
		self::$pending = false;
		$body = wp_json_encode( array( 'event' => 'content_updated', 'at' => time() ) );
		$ts   = (string) time();
		wp_remote_post(
			untrailingslashit( PA_FRONTEND_URL ) . '/api/revalidate',
			array(
				'timeout'  => 3,
				'blocking' => false,
				'headers'  => array(
					'Content-Type'   => 'application/json',
					'X-PA-Timestamp' => $ts,
					'X-PA-Signature' => 'sha256=' . hash_hmac( 'sha256', $ts . '.' . $body, pa_shared_secret() ),
				),
				'body'     => $body,
			)
		);
	}
}

PA_Revalidate::init();
