<?php
/**
 * Turns WordPress data into the compact JSON the frontend consumes.
 * Everything leaving this file is plain data: text is decoded, HTML is passed through wp_kses_post.
 */

defined( 'ABSPATH' ) || exit;

final class PA_Serialize {

	/** Image sizes offered to the frontend srcset, smallest first. */
	const SIZES = array( 'pa_640', 'pa_1280', 'pa_1920', 'pa_2560', 'pa_3840' );

	public static function text( $value ): string {
		return html_entity_decode( wp_strip_all_tags( (string) $value ), ENT_QUOTES | ENT_HTML5, 'UTF-8' );
	}

	public static function html( $value ): string {
		return wp_kses_post( (string) $value );
	}

	/** Split a "lines" field into non-empty trimmed lines. */
	public static function lines( $value ): array {
		$lines = preg_split( '/\r\n|\r|\n/', (string) $value );
		return array_values( array_filter( array_map( 'trim', $lines ), 'strlen' ) );
	}

	/** Split each line by "|" into columns. */
	public static function rows( $value, int $columns = 2 ): array {
		$out = array();
		foreach ( self::lines( $value ) as $line ) {
			$parts = array_map( 'trim', explode( '|', $line, $columns ) );
			$out[] = array_pad( $parts, $columns, '' );
		}
		return $out;
	}

	/**
	 * Copy for the dedicated pages; empty fields fall back to the homepage section copy
	 * (same rules as pagesFrom() in app/lib/seed-adapter.js).
	 */
	public static function pages( array $s ): array {
		$fallback = array(
			'services' => array( 'services_title', 'services_intro', 'All services' ),
			'ai'       => array( 'ai_title', 'ai_intro', 'AI solutions' ),
			'work'     => array( 'projects_title', 'projects_intro', 'All work' ),
			'labs'     => array( 'labs_title', 'labs_intro', 'All labs projects' ),
			'about'    => array( 'about_heading', 'headline', 'More about me' ),
			'insights' => array( 'blog_title', 'blog_intro', 'All insights' ),
			'certifications' => array( 'certs_title', 'certs_intro', 'All certifications' ),
		);
		$out = array();
		foreach ( $fallback as $name => list( $title_key, $intro_key, $more ) ) {
			$field = static fn( string $suffix ) => self::text( $s[ "page_{$name}_{$suffix}" ] ?? '' );
			$title = $field( 'title' ) ?: self::text( $s[ $title_key ] ?? '' );
			$out[ $name ] = array(
				'title'          => $title,
				'intro'          => $field( 'intro' ) ?: self::text( $s[ $intro_key ] ?? '' ),
				'seoTitle'       => $field( 'seo_title' ) ?: str_replace( '*', '', $title ),
				'seoDescription' => $field( 'seo_description' ),
				'moreLabel'      => $field( 'more' ) ?: $more,
			);
		}
		return $out;
	}

	public static function csv( $value ): array {
		return array_values( array_filter( array_map( 'trim', explode( ',', (string) $value ) ), 'strlen' ) );
	}

	/**
	 * Image payload with a responsive srcset up to 4K.
	 */
	public static function image( $attachment_id ): ?array {
		$id = absint( $attachment_id );
		if ( ! $id || 'attachment' !== get_post_type( $id ) ) {
			return null;
		}
		$full = wp_get_attachment_image_src( $id, 'full' );
		if ( ! $full ) {
			return null;
		}
		$srcset = array();
		$seen   = array();
		foreach ( self::SIZES as $size ) {
			$src = wp_get_attachment_image_src( $id, $size );
			if ( $src && ! empty( $src[3] ) && ! isset( $seen[ $src[1] ] ) ) {
				$srcset[]         = array( 'url' => $src[0], 'width' => (int) $src[1] );
				$seen[ $src[1] ] = true;
			}
		}
		if ( ! isset( $seen[ $full[1] ] ) ) {
			$srcset[] = array( 'url' => $full[0], 'width' => (int) $full[1] );
		}
		$thumb = wp_get_attachment_image_src( $id, 'pa_placeholder' );

		return array(
			'id'          => $id,
			'url'         => $full[0],
			'width'       => (int) $full[1],
			'height'      => (int) $full[2],
			'alt'         => self::text( get_post_meta( $id, '_wp_attachment_image_alt', true ) ),
			'srcset'      => $srcset,
			'placeholder' => $thumb ? $thumb[0] : null,
		);
	}

	public static function seo( int $post_id, string $post_type ): array {
		$meta = PA_Post_Types::meta( $post_id, $post_type );
		// Posts written by the Auto Blog Post plugin keep their search title and description in its own fields.
		$auto = static fn( string $key ): string => 'post' === $post_type ? (string) get_post_meta( $post_id, '_autobp_' . $key, true ) : '';
		return array(
			'title'       => self::text( ( $meta['seo_title'] ?? '' ) ?: $auto( 'seo_title' ) ),
			'description' => self::text( ( $meta['seo_description'] ?? '' ) ?: $auto( 'seo_description' ) ),
			'image'       => self::image( $meta['og_image'] ?? 0 ) ?? self::image( get_post_thumbnail_id( $post_id ) ),
			'noindex'     => ! empty( $meta['noindex'] ),
		);
	}

	/** LinkedIn post cards, newest first; posts without a URL are skipped. */
	private static function linkedin_posts(): array {
		$posts = array();
		foreach ( self::query( 'pa_linkedin_post' ) as $p ) {
			$m   = PA_Post_Types::meta( $p->ID, 'pa_linkedin_post' );
			$url = esc_url_raw( (string) $m['url'] );
			if ( ! $url ) {
				continue;
			}
			$posts[] = array(
				'title'   => self::text( get_the_title( $p ) ),
				'url'     => $url,
				'date'    => preg_match( '/^\d{4}-\d{2}-\d{2}$/', (string) $m['posted'] ) ? (string) $m['posted'] : '',
				'excerpt' => self::text( $m['excerpt'] ),
				'tags'    => self::csv( $m['tags'] ),
			);
		}
		usort( $posts, static fn( $a, $b ) => strcmp( $b['date'], $a['date'] ) );
		return $posts;
	}

	public static function query( string $post_type, array $args = array() ): array {
		return get_posts(
			array_merge(
				array(
					'post_type'        => $post_type,
					'post_status'      => 'publish',
					'has_password'     => false,
					'posts_per_page'   => 100,
					'orderby'          => array( 'menu_order' => 'ASC', 'date' => 'DESC' ),
					'no_found_rows'    => true,
					'suppress_filters' => false,
				),
				$args
			)
		);
	}

	public static function project( WP_Post $post, bool $full = false ): array {
		$m      = PA_Post_Types::meta( $post->ID, 'pa_project' );
		$hero   = self::image( get_post_thumbnail_id( $post->ID ) );
		$screen = self::image( $m['device_screen'] ?? 0 ) ?? $hero;
		$data   = array(
			'slug'     => $post->post_name,
			'title'    => self::text( get_the_title( $post ) ),
			'summary'  => self::text( $m['summary'] ?: $post->post_excerpt ),
			'client'   => self::text( $m['client_label'] ),
			'industry' => self::text( $m['industry'] ),
			'platform' => self::text( $m['platform'] ),
			'year'     => self::text( $m['year'] ),
			'role'     => self::text( $m['role'] ),
			'tech'     => self::csv( $m['tech'] ),
			'results'  => array_map( static fn( $r ) => array( 'value' => $r[0], 'label' => $r[1] ), self::rows( $m['results'] ) ),
			'device'   => $m['device'] ?: 'laptop',
			'screen'   => $screen,
			'image'    => $hero,
			'featured' => ! empty( $m['featured'] ),
			'liveUrl'  => (string) $m['live_url'],
			'modified' => get_post_modified_time( 'c', true, $post ),
		);
		if ( $full ) {
			$data['challenge'] = self::text( $m['challenge'] );
			$data['solution']  = self::text( $m['solution'] );
			$data['content']   = self::html( apply_filters( 'the_content', $post->post_content ) );
			$data['gallery']   = array_values( array_filter( array_map( array( __CLASS__, 'image' ), self::csv( $m['gallery'] ) ) ) );
			$data['seo']       = self::seo( $post->ID, 'pa_project' );
		}
		return $data;
	}

	public static function post( WP_Post $post, bool $full = false ): array {
		$cats = get_the_category( $post->ID );
		$data = array(
			'slug'        => $post->post_name,
			'title'       => self::text( get_the_title( $post ) ),
			'excerpt'     => self::text( has_excerpt( $post ) ? $post->post_excerpt : wp_trim_words( $post->post_content, 32 ) ),
			'date'        => get_post_time( 'c', true, $post ),
			'modified'    => get_post_modified_time( 'c', true, $post ),
			'image'       => self::image( get_post_thumbnail_id( $post->ID ) ),
			'readingTime' => max( 1, (int) ceil( str_word_count( wp_strip_all_tags( $post->post_content ) ) / 230 ) ),
			'categories'  => array_values(
				array_map(
					static fn( $c ) => array(
						'name' => self::text( $c->name ),
						'slug' => $c->slug,
					),
					array_filter( is_array( $cats ) ? $cats : array(), static fn( $c ) => 'uncategorized' !== $c->slug )
				)
			),
			'featured'    => is_sticky( $post->ID ),
		);
		if ( $full ) {
			$data['content'] = self::html( apply_filters( 'the_content', $post->post_content ) );
			$data['seo']     = self::seo( $post->ID, 'post' );
		}
		return $data;
	}

	public static function page( WP_Post $post ): array {
		return array(
			'slug'     => $post->post_name,
			'title'    => self::text( get_the_title( $post ) ),
			'content'  => self::html( apply_filters( 'the_content', $post->post_content ) ),
			'modified' => get_post_modified_time( 'c', true, $post ),
			'seo'      => self::seo( $post->ID, 'page' ),
		);
	}

	/**
	 * Everything the layout and homepage need, in one response.
	 */
	public static function site(): array {
		$s = PA_Settings::all();
		$t = static fn( string $k ) => self::text( $s[ $k ] ?? '' );

		$quiz = array();
		foreach ( self::rows( $s['quiz_questions'] ?? '', 2 ) as $row ) {
			$answers = array();
			foreach ( array_map( 'trim', explode( ';', $row[1] ) ) as $answer ) {
				if ( preg_match( '/^(.*)=\s*(-?\d+)$/', $answer, $m ) ) {
					$answers[] = array( 'label' => trim( $m[1] ), 'points' => (int) $m[2] );
				}
			}
			if ( $row[0] && $answers ) {
				$quiz[] = array( 'question' => $row[0], 'answers' => $answers );
			}
		}

		$skills = array();
		foreach ( self::lines( $s['skills'] ?? '' ) as $line ) {
			$parts = explode( ':', $line, 2 );
			if ( 2 === count( $parts ) ) {
				$skills[] = array( 'group' => trim( $parts[0] ), 'items' => self::csv( $parts[1] ) );
			}
		}

		return array(
			'identity'     => array(
				'name'         => $t( 'name' ),
				'role'         => $t( 'role' ),
				'tagline'      => $t( 'logo_tagline' ),
				'headline'     => $t( 'headline' ),
				'disciplines'  => self::lines( $s['disciplines'] ?? '' ),
				'location'     => $t( 'location' ),
				'availability' => $t( 'availability' ),
				'email'        => sanitize_email( $s['email'] ?? '' ),
				'phone'        => $t( 'phone' ),
				'whatsapp'     => preg_replace( '/\D/', '', (string) ( $s['whatsapp'] ?? '' ) ),
				'avatar'       => self::image( $s['avatar'] ?? 0 ),
				'resumeUrl'    => (string) ( $s['resume_url'] ?? '' ),
			),
			'hero'         => array(
				'eyebrow'   => $t( 'hero_eyebrow' ),
				'story'     => array_map(
					static fn( $r ) => array(
						'big'     => $r[0],
						'small'   => $r[1],
						'caption' => $r[2],
						'logos'   => array_values(
							array_filter(
								array_map(
									static fn( $logo ) => preg_match( '#^https://#i', $logo ) ? esc_url_raw( $logo ) : sanitize_key( $logo ),
									self::csv( $r[3] )
								)
							)
						),
					),
					self::rows( $s['hero_story'] ?? '', 4 )
				),
				'title'     => $t( 'hero_title' ),
				'subtitle'  => $t( 'hero_subtitle' ),
				'primary'   => array( 'label' => $t( 'hero_primary_label' ), 'url' => $t( 'hero_primary_url' ) ),
				'secondary' => array( 'label' => $t( 'hero_secondary_label' ), 'url' => $t( 'hero_secondary_url' ) ),
			),
			'stats'        => array_map( static fn( $r ) => array( 'value' => $r[0], 'label' => $r[1] ), self::rows( $s['stats'] ?? '' ) ),
			'pages'        => self::pages( $s ),
			'about'        => array(
				'heading' => $t( 'about_heading' ),
				'body'    => self::html( wpautop( $s['about_body'] ?? '' ) ),
			),
			'skills'       => $skills,
			'process'      => array_map( static fn( $r ) => array( 'title' => $r[0], 'body' => $r[1] ), self::rows( $s['process'] ?? '' ) ),
			'promises'     => array_map( static fn( $r ) => array( 'title' => $r[0], 'body' => $r[1] ), self::rows( $s['promises'] ?? '' ) ),
			'sections'     => array_map(
				array( __CLASS__, 'text' ),
				array(
					'servicesTitle'     => $s['services_title'] ?? '',
					'servicesIntro'     => $s['services_intro'] ?? '',
					'aiTitle'           => $s['ai_title'] ?? '',
					'aiIntro'           => $s['ai_intro'] ?? '',
					'projectsTitle'     => $s['projects_title'] ?? '',
					'projectsIntro'     => $s['projects_intro'] ?? '',
					'clientsTitle'      => $s['clients_title'] ?? '',
					'clientsIntro'      => $s['clients_intro'] ?? '',
					'labsTitle'         => $s['labs_title'] ?? '',
					'labsIntro'         => $s['labs_intro'] ?? '',
					'processTitle'      => $s['process_title'] ?? '',
					'promisesTitle'     => $s['promises_title'] ?? '',
					'experienceTitle'   => $s['experience_title'] ?? '',
					'certsTitle'        => $s['certs_title'] ?? '',
					'certsIntro'        => $s['certs_intro'] ?? '',
					'linkedinTitle'     => $s['linkedin_title'] ?? '',
					'linkedinIntro'     => $s['linkedin_intro'] ?? '',
					'testimonialsTitle' => $s['testimonials_title'] ?? '',
					'faqTitle'          => $s['faq_title'] ?? '',
					'blogTitle'         => $s['blog_title'] ?? '',
					'blogIntro'         => $s['blog_intro'] ?? '',
					'ctaTitle'          => $s['cta_title'] ?? '',
					'ctaBody'           => $s['cta_body'] ?? '',
					'notFoundTitle'     => $s['not_found_title'] ?? '',
					'notFoundBody'      => $s['not_found_body'] ?? '',
				)
			),
			'nav'          => array_map( static fn( $r ) => array( 'label' => $r[0], 'href' => $r[1] ), self::rows( $s['nav'] ?? '' ) ),
			'company'      => array(
				'name'     => $t( 'company_name' ),
				'founded'  => $t( 'company_founded' ),
				'url'      => (string) ( $s['company_url'] ?? '' ),
				'tagline'  => $t( 'company_tagline' ),
				'body'     => $t( 'company_body' ),
				'services' => self::lines( $s['company_services'] ?? '' ),
				'logo'     => self::image( $s['company_logo'] ?? 0 ),
				'cta'      => $t( 'company_cta' ),
			),
			'leads'        => array(
				'bookingUrl'   => (string) ( $s['booking_url'] ?? '' ),
				'responseTime' => $t( 'response_time' ),
				'title'        => $t( 'contact_title' ),
				'intro'        => $t( 'contact_intro' ),
				'platforms'    => self::lines( $s['platforms'] ?? '' ),
				'projectTypes' => self::lines( $s['project_types'] ?? '' ),
				'budgets'      => self::lines( $s['budgets'] ?? '' ),
				'timelines'    => self::lines( $s['timelines'] ?? '' ),
				'successTitle' => $t( 'lead_success_title' ),
				'successBody'  => $t( 'lead_success_body' ),
			),
			'quiz'         => array(
				'title'     => $t( 'quiz_title' ),
				'intro'     => $t( 'quiz_intro' ),
				'questions' => $quiz,
				'results'   => array_map( static fn( $r ) => array( 'min' => (int) $r[0], 'title' => $r[1], 'body' => $r[2] ), self::rows( $s['quiz_results'] ?? '', 3 ) ),
			),
			'seo'          => array(
				'siteUrl'            => untrailingslashit( (string) ( $s['site_url'] ?? '' ) ),
				'siteTitle'          => $t( 'site_title' ),
				'description'        => $t( 'default_description' ),
				'keywords'           => self::lines( $s['keywords'] ?? '' ),
				'ogImage'            => self::image( $s['og_image'] ?? 0 ),
				'googleVerification' => $t( 'google_verification' ),
				'bingVerification'   => $t( 'bing_verification' ),
				'metaVerification'   => preg_match( '/^[a-z0-9]{20,40}$/', (string) ( $s['meta_domain_verification'] ?? '' ) ) ? $s['meta_domain_verification'] : '',
				'xHandle'            => $t( 'x_handle' ),
				'llms'               => $t( 'llms_txt' ),
			),
			'social'       => array_map( static fn( $r ) => array( 'label' => $r[0], 'url' => esc_url_raw( $r[1] ) ), self::rows( $s['social'] ?? '' ) ),
			'local'        => array(
				'gbpUrl'      => (string) ( $s['gbp_url'] ?? '' ),
				'reviewUrl'   => (string) ( $s['gbp_review_url'] ?? '' ),
				'locality'    => $t( 'address_locality' ),
				'region'      => $t( 'address_region' ),
				'country'     => $t( 'address_country' ),
				'postalCode'  => $t( 'postal_code' ),
				'latitude'    => $t( 'latitude' ),
				'longitude'   => $t( 'longitude' ),
				'areaServed'  => self::lines( $s['area_served'] ?? '' ),
			),
			'tracking'     => array(
				'ga4'         => preg_match( '/^G-[A-Z0-9]{4,16}$/', (string) ( $s['ga4_id'] ?? '' ) ) ? $s['ga4_id'] : '',
				'gtm'         => preg_match( '/^GTM-[A-Z0-9]{4,12}$/', (string) ( $s['gtm_id'] ?? '' ) ) ? $s['gtm_id'] : '',
				'clarity'     => preg_match( '/^[a-z0-9]{6,16}$/', (string) ( $s['clarity_id'] ?? '' ) ) ? $s['clarity_id'] : '',
				'linkedin'    => preg_match( '/^\d{4,12}$/', (string) ( $s['linkedin_partner_id'] ?? '' ) ) ? $s['linkedin_partner_id'] : '',
				'linkedinConversion' => preg_match( '/^\d{4,12}$/', (string) ( $s['linkedin_conversion_id'] ?? '' ) ) ? $s['linkedin_conversion_id'] : '',
				'metaPixel'   => preg_match( '/^\d{6,20}$/', (string) ( $s['meta_pixel_id'] ?? '' ) ) ? $s['meta_pixel_id'] : '',
				'consentText' => $t( 'consent_text' ),
			),
			'services'     => array_map(
				static function ( WP_Post $p ) {
					$m = PA_Post_Types::meta( $p->ID, 'pa_service' );
					return array(
						'title'        => self::text( get_the_title( $p ) ),
						'icon'         => $m['icon'] ?: 'cart',
						'summary'      => self::text( $m['summary'] ),
						'deliverables' => self::lines( $m['deliverables'] ),
						'priceFrom'    => self::text( $m['price_from'] ),
						'cta'          => self::text( $m['cta_label'] ),
					);
				},
				self::query( 'pa_service' )
			),
			'aiSolutions'  => array_map(
				static function ( WP_Post $p ) {
					$m = PA_Post_Types::meta( $p->ID, 'pa_ai_solution' );
					return array(
						'title'     => self::text( get_the_title( $p ) ),
						'icon'      => $m['icon'] ?: 'sparkle',
						'summary'   => self::text( $m['summary'] ),
						'outcomes'  => self::lines( $m['outcomes'] ),
						'steps'     => self::lines( $m['how'] ),
						'platforms' => self::csv( $m['platforms'] ),
					);
				},
				self::query( 'pa_ai_solution' )
			),
			'projects'     => array_map( array( __CLASS__, 'project' ), self::query( 'pa_project' ) ),
			'clients'      => array_map(
				static function ( WP_Post $p ) {
					$m     = PA_Post_Types::meta( $p->ID, 'pa_client' );
					$color = (string) $m['accent'];
					return array(
						'name'       => self::text( get_the_title( $p ) ),
						'url'        => esc_url_raw( (string) $m['url'] ),
						'industry'   => self::text( $m['industry'] ),
						'summary'    => self::text( $m['summary'] ),
						'work'       => self::text( $m['work'] ),
						'platform'   => self::text( $m['platform'] ),
						'market'     => self::text( $m['market'] ),
						'screenshot' => self::image( (int) $m['screenshot'] ),
						'accent'     => preg_match( '/^#[0-9a-f]{3,8}$/i', $color ) ? $color : '',
						'featured'   => (bool) $m['featured'],
					);
				},
				self::query( 'pa_client' )
			),
			'labs'         => array_map(
				static function ( WP_Post $p ) {
					$m = PA_Post_Types::meta( $p->ID, 'pa_lab' );
					return array(
						'title'    => self::text( get_the_title( $p ) ),
						'icon'     => $m['icon'] ?: 'code',
						'tagline'  => self::text( $m['tagline'] ),
						'summary'  => self::text( $m['summary'] ),
						'status'   => $m['status'] ?: 'building',
						'kind'     => self::text( $m['kind'] ),
						'features' => self::lines( $m['features'] ),
						'stack'    => self::csv( $m['stack'] ),
						'repoUrl'  => (string) $m['repo_url'],
						'demoUrl'  => (string) $m['demo_url'],
					);
				},
				self::query( 'pa_lab' )
			),
			'experience'   => array_map(
				static function ( WP_Post $p ) {
					$m = PA_Post_Types::meta( $p->ID, 'pa_experience' );
					return array(
						'title'      => self::text( get_the_title( $p ) ),
						'company'    => self::text( $m['company'] ),
						'companyUrl' => (string) $m['company_url'],
						'location'   => self::text( $m['location'] ),
						'type'       => self::text( $m['employment_type'] ),
						'start'      => (string) $m['start'],
						'end'        => (string) $m['end'],
						'highlights' => self::lines( $m['highlights'] ),
					);
				},
				self::query( 'pa_experience' )
			),
			'certifications' => array_map(
				static function ( WP_Post $p ) {
					$m = PA_Post_Types::meta( $p->ID, 'pa_certification' );
					return array(
						'title'   => self::text( get_the_title( $p ) ),
						'issuer'  => $m['issuer'] ?: 'Other',
						'issued'  => (string) $m['issued'],
						'expires' => (string) $m['expires'],
						'url'     => (string) $m['credential_url'],
						'badge'   => self::image( $m['badge'] ),
					);
				},
				self::query( 'pa_certification' )
			),
			'testimonials' => array_map(
				static function ( WP_Post $p ) {
					$m = PA_Post_Types::meta( $p->ID, 'pa_testimonial' );
					return array(
						'quote'  => self::text( $p->post_content ),
						'author' => self::text( $m['author'] ?: get_the_title( $p ) ),
						'role'   => self::text( $m['author_role'] ),
						'relationship' => self::text( $m['relationship'] ?? '' ),
						'date'   => self::text( $m['date'] ?? '' ),
						'rating' => max( 0, min( 5, (int) $m['rating'] ) ),
						'url'    => (string) $m['source_url'],
						'image'  => self::image( get_post_thumbnail_id( $p->ID ) ),
					);
				},
				self::query( 'pa_testimonial' )
			),
			'linkedinPosts' => self::linkedin_posts(),
			'faqs'         => array_map(
				static fn( WP_Post $p ) => array(
					'question' => self::text( get_the_title( $p ) ),
					'answer'   => self::text( $p->post_content ),
				),
				self::query( 'pa_faq' )
			),
			'posts'        => array_map( array( __CLASS__, 'post' ), self::query( 'post', array( 'posts_per_page' => 3, 'orderby' => 'date', 'order' => 'DESC' ) ) ),
			'generatedAt'  => gmdate( 'c' ),
		);
	}
}
