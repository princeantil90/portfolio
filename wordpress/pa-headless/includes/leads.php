<?php
/**
 * Signed lead intake. Only the frontend (holding PA_SHARED_SECRET) can create leads:
 * bot checks (Turnstile, honeypot, timing, rate limits) run at the edge before the request reaches here,
 * and the HMAC signature + timestamp + replay cache stop anyone calling this endpoint directly.
 */

defined( 'ABSPATH' ) || exit;

final class PA_Leads {

	const MAX_BODY  = 16384;
	const MAX_SKEW  = 300;
	const FIELDS    = array( 'name', 'email', 'company', 'website', 'platform', 'budget', 'timeline', 'message', 'source', 'quiz', 'country' );
	const LIST_KEYS = array( 'projectTypes' );

	public static function init(): void {
		add_action( 'rest_api_init', array( __CLASS__, 'route' ) );
		add_filter( 'manage_pa_lead_posts_columns', array( __CLASS__, 'columns' ) );
		add_action( 'manage_pa_lead_posts_custom_column', array( __CLASS__, 'column' ), 10, 2 );
	}

	public static function route(): void {
		register_rest_route(
			PA_Rest::NS,
			'/leads',
			array(
				'methods'             => 'POST',
				'callback'            => array( __CLASS__, 'create' ),
				'permission_callback' => array( __CLASS__, 'verify_signature' ),
			)
		);
	}

	/**
	 * Constant-time HMAC check over "timestamp.body", with a freshness window and replay protection.
	 */
	public static function verify_signature( WP_REST_Request $request ) {
		$secret = pa_shared_secret();
		if ( '' === $secret ) {
			return new WP_Error( 'pa_not_configured', 'Lead intake is not configured.', array( 'status' => 503 ) );
		}
		$body = (string) $request->get_body();
		$ts   = (string) $request->get_header( 'x-pa-timestamp' );
		$sig  = (string) $request->get_header( 'x-pa-signature' );

		if ( strlen( $body ) > self::MAX_BODY || ! ctype_digit( $ts ) || abs( time() - (int) $ts ) > self::MAX_SKEW ) {
			return new WP_Error( 'pa_forbidden', 'Forbidden.', array( 'status' => 403 ) );
		}
		$expected = 'sha256=' . hash_hmac( 'sha256', $ts . '.' . $body, $secret );
		if ( ! hash_equals( $expected, $sig ) ) {
			return new WP_Error( 'pa_forbidden', 'Forbidden.', array( 'status' => 403 ) );
		}
		$replay_key = 'pa_sig_' . md5( $sig );
		if ( get_transient( $replay_key ) ) {
			return new WP_Error( 'pa_replay', 'Duplicate request.', array( 'status' => 409 ) );
		}
		set_transient( $replay_key, 1, self::MAX_SKEW * 2 );
		return true;
	}

	/**
	 * Sanitise a decoded payload into a flat, safe lead record. Public for unit testing.
	 */
	public static function clean( array $input ): array {
		$lead = array();
		foreach ( self::FIELDS as $key ) {
			$value        = isset( $input[ $key ] ) && is_scalar( $input[ $key ] ) ? (string) $input[ $key ] : '';
			$lead[ $key ] = 'message' === $key
				? mb_substr( sanitize_textarea_field( $value ), 0, 5000 )
				: mb_substr( sanitize_text_field( $value ), 0, 300 );
		}
		$lead['email']   = sanitize_email( $lead['email'] );
		$lead['website'] = esc_url_raw( $lead['website'], array( 'http', 'https' ) );
		$types           = isset( $input['projectTypes'] ) && is_array( $input['projectTypes'] ) ? $input['projectTypes'] : array();
		$lead['projectTypes'] = implode( ', ', array_slice( array_map( 'sanitize_text_field', array_filter( $types, 'is_scalar' ) ), 0, 10 ) );
		$utm = isset( $input['utm'] ) && is_array( $input['utm'] ) ? $input['utm'] : array();
		foreach ( array( 'source', 'medium', 'campaign', 'term', 'content' ) as $k ) {
			$lead[ 'utm_' . $k ] = isset( $utm[ $k ] ) && is_scalar( $utm[ $k ] ) ? mb_substr( sanitize_text_field( (string) $utm[ $k ] ), 0, 120 ) : '';
		}
		// Strip anything that could be abused for header injection in notification emails.
		$lead['name'] = str_replace( array( "\r", "\n", '%0a', '%0d' ), ' ', $lead['name'] );
		return $lead;
	}

	public static function create( WP_REST_Request $request ): WP_REST_Response {
		$data = json_decode( (string) $request->get_body(), true );
		if ( ! is_array( $data ) ) {
			return new WP_REST_Response( array( 'ok' => false, 'error' => 'invalid_json' ), 400 );
		}
		$lead = self::clean( $data );
		if ( ! is_email( $lead['email'] ) || '' === $lead['message'] ) {
			return new WP_REST_Response( array( 'ok' => false, 'error' => 'invalid' ), 422 );
		}

		$post_id = wp_insert_post(
			array(
				'post_type'   => 'pa_lead',
				'post_status' => 'private',
				'post_title'  => sprintf( '%s — %s', $lead['name'] ?: $lead['email'], $lead['projectTypes'] ?: 'Enquiry' ),
			),
			true
		);
		if ( is_wp_error( $post_id ) ) {
			return new WP_REST_Response( array( 'ok' => false ), 500 );
		}
		foreach ( $lead as $key => $value ) {
			update_post_meta( $post_id, '_pa_lead_' . $key, $value );
		}

		// Leads the site already emailed (sent while WordPress was not connected) are only stored.
		if ( empty( $data['notified'] ) ) {
			self::notify( $lead, (int) $post_id );
		}
		return new WP_REST_Response( array( 'ok' => true ), 201 );
	}

	private static function notify( array $lead, int $post_id ): void {
		$to = PA_Settings::get( 'lead_notify_email', get_option( 'admin_email' ) );
		$lines = array();
		foreach ( $lead as $key => $value ) {
			if ( '' !== $value ) {
				$lines[] = ucfirst( str_replace( '_', ' ', $key ) ) . ': ' . $value;
			}
		}
		$lines[] = '';
		$lines[] = 'Open in WordPress: ' . admin_url( 'post.php?post=' . $post_id . '&action=edit' );

		wp_mail(
			$to,
			'New project enquiry: ' . ( $lead['name'] ?: $lead['email'] ),
			implode( "\n", $lines ),
			array( 'Reply-To: ' . $lead['email'] )
		);

		// Optional confirmation, max one per address per day so the form can't be used to spam third parties.
		if ( PA_Settings::get( 'lead_autoreply', 0 ) ) {
			$key = 'pa_ar_' . md5( strtolower( $lead['email'] ) );
			if ( ! get_transient( $key ) ) {
				set_transient( $key, 1, DAY_IN_SECONDS );
				$name = PA_Settings::get( 'name', get_bloginfo( 'name' ) );
				wp_mail(
					$lead['email'],
					PA_Settings::get( 'lead_success_title', 'Thanks for getting in touch' ),
					PA_Settings::get( 'lead_success_body', 'Thanks for your message. I will reply shortly.' ) . "\n\n— " . $name
				);
			}
		}
	}

	public static function render_admin_box( WP_Post $post ): void {
		echo '<table class="widefat striped"><tbody>';
		foreach ( array_merge( self::FIELDS, array( 'projectTypes', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content' ) ) as $key ) {
			$value = get_post_meta( $post->ID, '_pa_lead_' . $key, true );
			if ( '' === $value ) {
				continue;
			}
			$display = 'email' === $key
				? '<a href="' . esc_url( 'mailto:' . $value ) . '">' . esc_html( $value ) . '</a>'
				: nl2br( esc_html( $value ) );
			printf( '<tr><th style="width:160px">%s</th><td>%s</td></tr>', esc_html( ucfirst( str_replace( '_', ' ', $key ) ) ), wp_kses_post( $display ) );
		}
		echo '</tbody></table>';
	}

	public static function columns( array $columns ): array {
		return array(
			'cb'          => $columns['cb'] ?? '',
			'title'       => 'Lead',
			'pa_email'    => 'Email',
			'pa_platform' => 'Platform',
			'pa_budget'   => 'Budget',
			'pa_source'   => 'Source',
			'date'        => 'Received',
		);
	}

	public static function column( string $column, int $post_id ): void {
		$map = array( 'pa_email' => 'email', 'pa_platform' => 'platform', 'pa_budget' => 'budget', 'pa_source' => 'utm_source' );
		if ( isset( $map[ $column ] ) ) {
			echo esc_html( (string) get_post_meta( $post_id, '_pa_lead_' . $map[ $column ], true ) );
		}
	}
}

PA_Leads::init();
