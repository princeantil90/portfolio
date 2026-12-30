<?php
/**
 * WP-CLI: `wp pa seed [--force] [--only=<keys>]` imports seed/seed.json so every word on the site is editable from day one.
 */

defined( 'ABSPATH' ) || exit;

final class PA_CLI {

	/**
	 * Import starter content. Existing items (matched by title) are skipped unless --force.
	 *
	 * ## OPTIONS
	 *
	 * [--force]
	 * : Overwrite settings and update existing items.
	 *
	 * [--only=<keys>]
	 * : Comma-separated settings keys. Writes just those settings from the seed, overwriting their
	 * current values, and leaves every other setting, page, project and post untouched.
	 *
	 * ## EXAMPLES
	 *
	 *     wp pa seed --only=hero_story,site_title
	 *
	 * @param array $args       Positional args.
	 * @param array $assoc_args Flags.
	 */
	public function seed( array $args, array $assoc_args ): void {
		$force = ! empty( $assoc_args['force'] );
		$file  = PA_HEADLESS_DIR . 'seed/seed.json';
		$data  = json_decode( (string) file_get_contents( $file ), true ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
		if ( ! is_array( $data ) ) {
			WP_CLI::error( 'seed.json is missing or invalid.' );
		}

		$existing = PA_Settings::all();

		if ( ! empty( $assoc_args['only'] ) ) {
			$keys    = array_filter( array_map( 'trim', explode( ',', (string) $assoc_args['only'] ) ) );
			$unknown = array_diff( $keys, array_keys( $data['settings'] ) );
			if ( $unknown ) {
				WP_CLI::error( 'Not in seed.json: ' . implode( ', ', $unknown ) );
			}
			// sanitize() merges into the stored settings, so only the picked keys change.
			$picked = array_intersect_key( $data['settings'], array_flip( $keys ) );
			update_option( PA_Settings::OPTION, PA_Settings::sanitize( $picked ) );
			WP_CLI::success( 'Updated ' . implode( ', ', array_keys( $picked ) ) . '. Nothing else changed.' );
			return;
		}
		$settings = $force ? $data['settings'] : array_merge( $data['settings'], array_filter( $existing, static fn( $v ) => '' !== $v ) );
		foreach ( (array) ( $data['settings_files'] ?? array() ) as $key => $file_spec ) {
			if ( $force || empty( $existing[ $key ] ) ) {
				$attachment = self::import_image( (string) $file_spec['file'], 0, (string) ( $file_spec['alt'] ?? '' ) );
				if ( $attachment ) {
					$settings[ $key ] = $attachment;
				}
			}
		}
		update_option( PA_Settings::OPTION, PA_Settings::sanitize( $settings ) );
		WP_CLI::log( 'Settings imported.' );

		foreach ( $data as $post_type => $items ) {
			if ( in_array( $post_type, array( 'settings', 'settings_files' ), true ) || ! post_type_exists( $post_type ) ) {
				continue;
			}
			$created = 0;
			foreach ( $items as $item ) {
				$found = get_posts(
					array(
						'post_type'      => $post_type,
						'title'          => $item['title'],
						'post_status'    => 'any',
						'posts_per_page' => 1,
						'fields'         => 'ids',
					)
				);
				if ( $found && ! $force ) {
					continue;
				}
				$postarr = array(
					'ID'           => $found[0] ?? 0,
					'post_type'    => $post_type,
					// Starter blog posts arrive as drafts: review them before they go out under your name.
					'post_status'  => 'post' === $post_type ? 'draft' : 'publish',
					'post_title'   => $item['title'],
					'post_content' => $item['content'] ?? '',
					'post_excerpt' => $item['excerpt'] ?? '',
					'post_name'    => $item['slug'] ?? '',
					'menu_order'   => (int) ( $item['menu_order'] ?? 0 ),
				);
				// Keep the original publish date of seeded posts (seed dates are UTC ISO 8601).
				if ( ! empty( $item['date'] ) && false !== strtotime( (string) $item['date'] ) ) {
					$postarr['post_date_gmt'] = gmdate( 'Y-m-d H:i:s', strtotime( (string) $item['date'] ) );
					$postarr['post_date']     = get_date_from_gmt( $postarr['post_date_gmt'] );
				}
				$id = wp_insert_post( wp_slash( $postarr ), true );
				if ( is_wp_error( $id ) ) {
					WP_CLI::warning( $id->get_error_message() );
					continue;
				}
				if ( ! empty( $item['screenshot_file'] ) ) {
					$attachment = self::import_image( (string) $item['screenshot_file'], $id, $item['title'] . ' storefront' );
					if ( $attachment ) {
						$item['meta']['screenshot'] = $attachment;
					}
				}
				if ( 'post' === $post_type && ! empty( $item['categories'] ) ) {
					$term_ids = array();
					foreach ( (array) $item['categories'] as $name ) {
						$term = term_exists( $name, 'category' ) ?: wp_insert_term( $name, 'category' );
						if ( is_array( $term ) ) {
							$term_ids[] = (int) $term['term_id'];
						} elseif ( is_numeric( $term ) ) {
							$term_ids[] = (int) $term;
						}
					}
					wp_set_post_categories( $id, array_filter( $term_ids ) );
				}
				if ( 'post' === $post_type && ! empty( $item['featured'] ) ) {
					stick_post( $id );
				}
				$fields = array();
				foreach ( PA_Post_Types::fields_for( $post_type ) as $field ) {
					$fields[ $field['key'] ] = $field;
				}
				foreach ( (array) ( $item['meta'] ?? array() ) as $key => $value ) {
					if ( isset( $fields[ $key ] ) ) {
						update_post_meta( $id, PA_Post_Types::META_PREFIX . $key, PA_Fields::sanitize( $fields[ $key ], $value ) );
					}
				}
				++$created;
			}
			WP_CLI::log( sprintf( '%s: %d imported.', $post_type, $created ) );
		}
		PA_Rest::flush();
		WP_CLI::success( 'Seed complete.' );
	}

	/**
	 * Copy an image bundled in seed/ into the media library (once) and return its attachment ID.
	 */
	private static function import_image( string $relative, int $parent, string $alt ): int {
		$source = realpath( PA_HEADLESS_DIR . 'seed/' . $relative );
		$root   = realpath( PA_HEADLESS_DIR . 'seed' );
		if ( ! $source || ! $root || 0 !== strpos( $source, $root . DIRECTORY_SEPARATOR ) || ! is_readable( $source ) ) {
			WP_CLI::warning( "Seed image not found: {$relative}" );
			return 0;
		}
		$existing = get_posts(
			array(
				'post_type'      => 'attachment',
				'meta_key'       => '_pa_seed_file', // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_key
				'meta_value'     => $relative, // phpcs:ignore WordPress.DB.SlowDBQuery.slow_db_query_meta_value
				'posts_per_page' => 1,
				'fields'         => 'ids',
			)
		);
		if ( $existing ) {
			return (int) $existing[0];
		}
		require_once ABSPATH . 'wp-admin/includes/file.php';
		require_once ABSPATH . 'wp-admin/includes/media.php';
		require_once ABSPATH . 'wp-admin/includes/image.php';
		$tmp = wp_tempnam( basename( $source ) );
		copy( $source, $tmp );
		$id = media_handle_sideload( array( 'name' => basename( $source ), 'tmp_name' => $tmp ), $parent );
		if ( is_wp_error( $id ) ) {
			wp_delete_file( $tmp );
			WP_CLI::warning( $id->get_error_message() );
			return 0;
		}
		update_post_meta( $id, '_wp_attachment_image_alt', sanitize_text_field( $alt ) );
		update_post_meta( $id, '_pa_seed_file', $relative );
		return (int) $id;
	}
}

WP_CLI::add_command( 'pa', 'PA_CLI' );
