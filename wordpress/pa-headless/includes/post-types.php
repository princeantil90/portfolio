<?php
/**
 * Content types, meta boxes and secure meta saving.
 */

defined( 'ABSPATH' ) || exit;

final class PA_Post_Types {

	const META_PREFIX = '_pa_';

	public static function init(): void {
		add_action( 'init', array( __CLASS__, 'register' ) );
		add_action( 'add_meta_boxes', array( __CLASS__, 'add_meta_boxes' ) );
		add_action( 'save_post', array( __CLASS__, 'save' ), 10, 2 );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'assets' ) );
	}

	public static function register(): void {
		foreach ( PA_Schema::post_types() as $type => $def ) {
			register_post_type(
				$type,
				array(
					'labels'              => array(
						'name'          => $def['plural'],
						'singular_name' => $def['singular'],
						'add_new_item'  => 'Add ' . $def['singular'],
						'edit_item'     => 'Edit ' . $def['singular'],
					),
					'public'              => false,
					'publicly_queryable'  => false,
					'exclude_from_search' => true,
					'show_ui'             => true,
					'show_in_menu'        => true,
					'show_in_rest'        => true, // Block editor; reads are still gated in security.php.
					'menu_icon'           => $def['icon'],
					'supports'            => $def['supports'],
					'has_archive'         => false,
					'rewrite'             => false,
					'hierarchical'        => false,
				)
			);
		}

		// Leads: private, never exposed over REST, created only by the signed intake endpoint.
		register_post_type(
			'pa_lead',
			array(
				'labels'              => array(
					'name'          => 'Leads',
					'singular_name' => 'Lead',
				),
				'public'              => false,
				'publicly_queryable'  => false,
				'exclude_from_search' => true,
				'show_ui'             => true,
				'show_in_menu'        => true,
				'show_in_rest'        => false,
				'menu_icon'           => 'dashicons-email-alt',
				'menu_position'       => 3,
				'supports'            => array( 'title' ),
				'capability_type'     => 'post',
				'capabilities'        => array( 'create_posts' => 'do_not_allow' ),
				'map_meta_cap'        => true,
				'rewrite'             => false,
			)
		);
	}

	/**
	 * Post types that receive the SEO meta box.
	 */
	public static function seo_types(): array {
		return array( 'post', 'page', 'pa_project' );
	}

	public static function add_meta_boxes(): void {
		foreach ( PA_Schema::post_types() as $type => $def ) {
			if ( ! empty( $def['fields'] ) ) {
				add_meta_box( 'pa_fields', $def['singular'] . ' details', array( __CLASS__, 'render_box' ), $type, 'normal', 'high', array( 'fields' => $def['fields'] ) );
			}
		}
		foreach ( self::seo_types() as $type ) {
			add_meta_box( 'pa_seo', 'SEO & sharing', array( __CLASS__, 'render_box' ), $type, 'normal', 'low', array( 'fields' => PA_Schema::seo_fields() ) );
		}
		add_meta_box( 'pa_lead', 'Lead details', array( 'PA_Leads', 'render_admin_box' ), 'pa_lead', 'normal', 'high' );
	}

	public static function render_box( WP_Post $post, array $box ): void {
		wp_nonce_field( 'pa_save_meta', 'pa_meta_nonce' );
		foreach ( $box['args']['fields'] as $field ) {
			$value = get_post_meta( $post->ID, self::META_PREFIX . $field['key'], true );
			PA_Fields::render( $field, $value, 'pa_meta[' . $field['key'] . ']' );
		}
	}

	/**
	 * All field definitions that may be saved for a post type.
	 */
	public static function fields_for( string $post_type ): array {
		$fields = array();
		$types  = PA_Schema::post_types();
		if ( isset( $types[ $post_type ] ) ) {
			$fields = $types[ $post_type ]['fields'];
		}
		if ( in_array( $post_type, self::seo_types(), true ) ) {
			$fields = array_merge( $fields, PA_Schema::seo_fields() );
		}
		return $fields;
	}

	public static function save( int $post_id, WP_Post $post ): void {
		if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
			return;
		}
		if ( wp_is_post_revision( $post_id ) || 'pa_lead' === $post->post_type ) {
			return;
		}
		if ( ! isset( $_POST['pa_meta_nonce'] ) || ! wp_verify_nonce( sanitize_key( wp_unslash( $_POST['pa_meta_nonce'] ) ), 'pa_save_meta' ) ) {
			return;
		}
		if ( ! current_user_can( 'edit_post', $post_id ) ) {
			return;
		}

		// phpcs:ignore WordPress.Security.ValidatedSanitizedInput.InputNotSanitized -- sanitized per field below.
		$submitted = isset( $_POST['pa_meta'] ) && is_array( $_POST['pa_meta'] ) ? wp_unslash( $_POST['pa_meta'] ) : array();

		foreach ( self::fields_for( $post->post_type ) as $field ) {
			$key = $field['key'];
			$raw = $submitted[ $key ] ?? ( 'checkbox' === $field['type'] ? 0 : '' );
			update_post_meta( $post_id, self::META_PREFIX . $key, PA_Fields::sanitize( $field, $raw ) );
		}
	}

	public static function assets( string $hook ): void {
		if ( in_array( $hook, array( 'post.php', 'post-new.php' ), true ) ) {
			PA_Fields::enqueue_media_picker();
		}
	}

	/**
	 * Read every schema field for a post into an associative array.
	 */
	public static function meta( int $post_id, string $post_type ): array {
		$out = array();
		foreach ( self::fields_for( $post_type ) as $field ) {
			$out[ $field['key'] ] = get_post_meta( $post_id, self::META_PREFIX . $field['key'], true );
		}
		return $out;
	}
}

PA_Post_Types::init();
