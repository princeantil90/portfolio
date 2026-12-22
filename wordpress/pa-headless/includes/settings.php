<?php
/**
 * "Portfolio Settings" screen: every global word, link, image and tracking ID on the site.
 */

defined( 'ABSPATH' ) || exit;

final class PA_Settings {

	const OPTION = 'pa_settings';
	const PAGE   = 'pa-settings';

	public static function init(): void {
		add_action( 'admin_menu', array( __CLASS__, 'menu' ) );
		add_action( 'admin_init', array( __CLASS__, 'register' ) );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'assets' ) );
	}

	public static function all(): array {
		$value = get_option( self::OPTION, array() );
		return is_array( $value ) ? $value : array();
	}

	public static function get( string $key, $fallback = '' ) {
		$all = self::all();
		return ( isset( $all[ $key ] ) && '' !== $all[ $key ] ) ? $all[ $key ] : $fallback;
	}

	public static function menu(): void {
		add_menu_page( 'Portfolio Settings', 'Portfolio', 'manage_options', self::PAGE, array( __CLASS__, 'render' ), 'dashicons-admin-site-alt3', 2 );
	}

	public static function register(): void {
		register_setting(
			'pa_settings_group',
			self::OPTION,
			array(
				'type'              => 'array',
				'sanitize_callback' => array( __CLASS__, 'sanitize' ),
				'show_in_rest'      => false,
			)
		);
	}

	/**
	 * Merge the submitted tab into the stored settings, sanitising each value by its field type.
	 * Unknown keys are dropped.
	 */
	public static function sanitize( $input ): array {
		$current = self::all();
		if ( ! is_array( $input ) ) {
			return $current;
		}
		$fields = PA_Schema::settings_fields();
		$tab    = isset( $input['__tab'] ) ? sanitize_key( $input['__tab'] ) : '';
		$tabs   = PA_Schema::settings();

		if ( isset( $tabs[ $tab ] ) ) {
			foreach ( $tabs[ $tab ]['fields'] as $field ) {
				$raw                      = $input[ $field['key'] ] ?? ( 'checkbox' === $field['type'] ? 0 : '' );
				$current[ $field['key'] ] = PA_Fields::sanitize( $field, $raw );
			}
		} else {
			// Programmatic update (seeding): accept known keys only.
			foreach ( $input as $key => $raw ) {
				if ( isset( $fields[ $key ] ) ) {
					$current[ $key ] = PA_Fields::sanitize( $fields[ $key ], $raw );
				}
			}
		}
		return $current;
	}

	public static function assets( string $hook ): void {
		if ( 'toplevel_page_' . self::PAGE === $hook ) {
			PA_Fields::enqueue_media_picker();
		}
	}

	public static function render(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		$tabs = PA_Schema::settings();
		// phpcs:ignore WordPress.Security.NonceVerification.Recommended -- read-only tab switch.
		$active = isset( $_GET['tab'] ) ? sanitize_key( wp_unslash( $_GET['tab'] ) ) : 'identity';
		if ( ! isset( $tabs[ $active ] ) ) {
			$active = 'identity';
		}
		$values = self::all();

		echo '<div class="wrap"><h1>Portfolio Settings</h1>';
		echo '<p>Every change here is pushed to the live site within seconds.</p>';
		echo '<nav class="nav-tab-wrapper">';
		foreach ( $tabs as $slug => $tab ) {
			printf(
				'<a href="%s" class="nav-tab %s">%s</a>',
				esc_url( admin_url( 'admin.php?page=' . self::PAGE . '&tab=' . $slug ) ),
				$slug === $active ? 'nav-tab-active' : '',
				esc_html( $tab['label'] )
			);
		}
		echo '</nav><form method="post" action="options.php" style="max-width:900px;margin-top:20px">';
		settings_fields( 'pa_settings_group' );
		printf( '<input type="hidden" name="%s[__tab]" value="%s" />', esc_attr( self::OPTION ), esc_attr( $active ) );
		foreach ( $tabs[ $active ]['fields'] as $field ) {
			PA_Fields::render( $field, $values[ $field['key'] ] ?? '', self::OPTION . '[' . $field['key'] . ']' );
		}
		submit_button();
		echo '</form></div>';
	}
}

PA_Settings::init();
