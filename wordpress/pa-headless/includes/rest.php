<?php
/**
 * Read API (namespace pa/v1) consumed by the edge frontend.
 */

defined( 'ABSPATH' ) || exit;

final class PA_Rest {

	const NS        = 'pa/v1';
	const CACHE_KEY = 'pa_site_payload_v1';

	public static function init(): void {
		add_action( 'rest_api_init', array( __CLASS__, 'routes' ) );
	}

	public static function routes(): void {
		$read = array( __CLASS__, 'can_read' );
		$slug = array(
			'slug' => array(
				'required'          => true,
				'sanitize_callback' => 'sanitize_title',
				'validate_callback' => static fn( $v ) => is_string( $v ) && preg_match( '/^[a-z0-9-]{1,200}$/', $v ),
			),
		);

		register_rest_route( self::NS, '/site', array( 'methods' => 'GET', 'callback' => array( __CLASS__, 'site' ), 'permission_callback' => $read ) );
		register_rest_route( self::NS, '/projects/(?P<slug>[a-z0-9-]+)', array( 'methods' => 'GET', 'callback' => array( __CLASS__, 'project' ), 'permission_callback' => $read, 'args' => $slug ) );
		register_rest_route(
			self::NS,
			'/posts',
			array(
				'methods'             => 'GET',
				'callback'            => array( __CLASS__, 'posts' ),
				'permission_callback' => $read,
				'args'                => array(
					'page' => array( 'default' => 1, 'sanitize_callback' => 'absint' ),
				),
			)
		);
		register_rest_route( self::NS, '/posts-index', array( 'methods' => 'GET', 'callback' => array( __CLASS__, 'posts_index' ), 'permission_callback' => $read ) );
		register_rest_route( self::NS, '/posts/(?P<slug>[a-z0-9-]+)', array( 'methods' => 'GET', 'callback' => array( __CLASS__, 'post' ), 'permission_callback' => $read, 'args' => $slug ) );
		register_rest_route( self::NS, '/pages/(?P<slug>[a-z0-9-]+)', array( 'methods' => 'GET', 'callback' => array( __CLASS__, 'page' ), 'permission_callback' => $read, 'args' => $slug ) );
		register_rest_route( self::NS, '/sitemap', array( 'methods' => 'GET', 'callback' => array( __CLASS__, 'sitemap' ), 'permission_callback' => $read ) );
	}

	/**
	 * Reads are public unless PA_READ_TOKEN is defined, in which case a matching bearer token is required.
	 */
	public static function can_read( WP_REST_Request $request ): bool {
		if ( ! defined( 'PA_READ_TOKEN' ) || '' === (string) PA_READ_TOKEN ) {
			return true;
		}
		$header = (string) $request->get_header( 'authorization' );
		return 0 === strpos( $header, 'Bearer ' ) && hash_equals( (string) PA_READ_TOKEN, substr( $header, 7 ) );
	}

	private static function respond( $data, int $status = 200 ): WP_REST_Response {
		$response = new WP_REST_Response( $data, $status );
		// Never cached by a CDN: the frontend keeps its own copy and re-syncs right after each change,
		// so a cached answer here would hand it stale content (deleted posts stayed listed).
		$response->header( 'Cache-Control', 'private, no-store' );
		$response->header( 'X-Robots-Tag', 'noindex' );
		return $response;
	}

	private static function not_found(): WP_REST_Response {
		return self::respond( array( 'error' => 'not_found' ), 404 );
	}

	public static function site(): WP_REST_Response {
		$payload = get_transient( self::CACHE_KEY );
		if ( ! is_array( $payload ) ) {
			$payload = PA_Serialize::site();
			set_transient( self::CACHE_KEY, $payload, DAY_IN_SECONDS );
		}
		return self::respond( $payload );
	}

	private static function find( string $post_type, string $slug ): ?WP_Post {
		$posts = get_posts(
			array(
				'name'           => $slug,
				'post_type'      => $post_type,
				'post_status'    => 'publish',
				'has_password'   => false,
				'posts_per_page' => 1,
				'no_found_rows'  => true,
			)
		);
		return $posts[0] ?? null;
	}

	public static function project( WP_REST_Request $request ): WP_REST_Response {
		$post = self::find( 'pa_project', (string) $request['slug'] );
		return $post ? self::respond( PA_Serialize::project( $post, true ) ) : self::not_found();
	}

	public static function posts( WP_REST_Request $request ): WP_REST_Response {
		$page  = max( 1, min( 500, (int) $request['page'] ) );
		$query = new WP_Query(
			array(
				'post_type'      => 'post',
				'post_status'    => 'publish',
				'has_password'   => false,
				'posts_per_page' => 12,
				'paged'          => $page,
			)
		);
		// WordPress adds pinned posts with a query of its own that ignores has_password.
		$posts = array_filter( $query->posts, static fn( $p ) => '' === $p->post_password );
		return self::respond(
			array(
				'posts'      => array_map( static fn( $p ) => PA_Serialize::post( $p ), array_values( $posts ) ),
				'page'       => $page,
				'totalPages' => (int) $query->max_num_pages,
			)
		);
	}

	/**
	 * Every published post summary in one response, so the edge can filter by category
	 * and paginate without calling WordPress.
	 */
	public static function posts_index(): WP_REST_Response {
		$posts = get_posts(
			array(
				'post_type'      => 'post',
				'post_status'    => 'publish',
				'has_password'   => false,
				'posts_per_page' => 1000,
				'orderby'        => 'date',
				'order'          => 'DESC',
				'no_found_rows'  => true,
			)
		);
		return self::respond( array_map( static fn( $p ) => PA_Serialize::post( $p ), $posts ) );
	}

	public static function post( WP_REST_Request $request ): WP_REST_Response {
		$post = self::find( 'post', (string) $request['slug'] );
		if ( ! $post ) {
			return self::not_found();
		}
		$data            = PA_Serialize::post( $post, true );
		$related         = get_posts(
			array(
				'post_type'      => 'post',
				'post_status'    => 'publish',
				'has_password'   => false,
				'posts_per_page' => 2,
				'post__not_in'   => array( $post->ID ),
				'category__in'   => wp_get_post_categories( $post->ID ),
				'no_found_rows'  => true,
			)
		);
		$data['related'] = array_map( static fn( $p ) => PA_Serialize::post( $p ), $related );
		return self::respond( $data );
	}

	public static function page( WP_REST_Request $request ): WP_REST_Response {
		$post = self::find( 'page', (string) $request['slug'] );
		return $post ? self::respond( PA_Serialize::page( $post ) ) : self::not_found();
	}

	public static function sitemap(): WP_REST_Response {
		$collect = static function ( string $type ): array {
			$out = array();
			foreach ( PA_Serialize::query( $type, array( 'posts_per_page' => 1000, 'fields' => 'all' ) ) as $p ) {
				$meta = PA_Post_Types::meta( $p->ID, $type );
				if ( empty( $meta['noindex'] ) ) {
					$out[] = array(
						'slug'     => $p->post_name,
						'modified' => get_post_modified_time( 'c', true, $p ),
					);
				}
			}
			return $out;
		};
		return self::respond(
			array(
				'projects' => $collect( 'pa_project' ),
				'posts'    => $collect( 'post' ),
				'pages'    => $collect( 'page' ),
			)
		);
	}

	/** Drop the cached site payload. */
	public static function flush(): void {
		delete_transient( self::CACHE_KEY );
	}
}

PA_Rest::init();
