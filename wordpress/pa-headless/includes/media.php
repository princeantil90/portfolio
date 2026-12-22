<?php
/**
 * 4K-ready media: responsive sizes up to 3840px, modern formats, tiny blur placeholders.
 */

defined( 'ABSPATH' ) || exit;

add_action(
	'after_setup_theme',
	static function () {
		add_theme_support( 'post-thumbnails' );
		add_image_size( 'pa_placeholder', 32, 32, false );
		add_image_size( 'pa_640', 640, 0, false );
		add_image_size( 'pa_1280', 1280, 0, false );
		add_image_size( 'pa_1920', 1920, 0, false );
		add_image_size( 'pa_2560', 2560, 0, false );
		add_image_size( 'pa_3840', 3840, 0, false );
	}
);

// Keep originals up to 4K instead of WordPress' default 2560px cap.
add_filter( 'big_image_size_threshold', static fn() => 3840 );

// High quality output: generated sizes are already much smaller than the source.
add_filter( 'wp_editor_set_quality', static fn( $quality, $mime ) => 'image/avif' === $mime ? 62 : 82, 10, 2 );

// Generate AVIF (falling back to WebP) for JPEG/PNG uploads when the server's image library supports it.
add_filter(
	'image_editor_output_format',
	static function ( array $formats ) {
		$target = wp_image_editor_supports( array( 'mime_type' => 'image/avif' ) ) ? 'image/avif'
			: ( wp_image_editor_supports( array( 'mime_type' => 'image/webp' ) ) ? 'image/webp' : '' );
		if ( $target ) {
			$formats['image/jpeg'] = $target;
			$formats['image/png']  = $target;
		}
		return $formats;
	}
);
