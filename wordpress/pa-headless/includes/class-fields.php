<?php
/**
 * Minimal, dependency-free field framework used by both post meta boxes and the settings screen.
 *
 * Field definition: [ 'key' => string, 'label' => string, 'type' => string, 'help' => string, 'options' => array ]
 * Types: text, textarea, html, url, email, tel, number, lines, image, checkbox, select, month
 *
 * "lines" fields store one item per line. Items may use " | " to separate columns
 * (for example "55% | Faster load times"). Parsing happens in the serializers.
 */

defined( 'ABSPATH' ) || exit;

final class PA_Fields {

	/**
	 * Sanitize a raw submitted value for a field definition.
	 *
	 * @param array $field Field definition.
	 * @param mixed $raw   Raw value (already wp_unslash()ed).
	 * @return mixed
	 */
	public static function sanitize( array $field, $raw ) {
		$type = $field['type'] ?? 'text';

		switch ( $type ) {
			case 'textarea':
			case 'lines':
				$value = sanitize_textarea_field( (string) $raw );
				return mb_substr( $value, 0, 20000 );
			case 'html':
				return wp_kses_post( (string) $raw );
			case 'url':
				$url = esc_url_raw( trim( (string) $raw ), array( 'http', 'https', 'mailto', 'tel' ) );
				return $url;
			case 'email':
				return sanitize_email( (string) $raw );
			case 'tel':
				return preg_replace( '/[^0-9+\-\s()]/', '', (string) $raw );
			case 'number':
				return is_numeric( $raw ) ? 0 + $raw : '';
			case 'image':
				return absint( $raw );
			case 'checkbox':
				return empty( $raw ) ? 0 : 1;
			case 'select':
				$options = array_keys( $field['options'] ?? array() );
				return in_array( (string) $raw, $options, true ) ? (string) $raw : (string) ( $options[0] ?? '' );
			case 'month':
				return preg_match( '/^\d{4}(-\d{2})?$/', (string) $raw ) ? (string) $raw : '';
			case 'text':
			default:
				return mb_substr( sanitize_text_field( (string) $raw ), 0, 1000 );
		}
	}

	/**
	 * Render a single field row.
	 *
	 * @param array  $field Field definition.
	 * @param mixed  $value Current value.
	 * @param string $name  Input name attribute.
	 */
	public static function render( array $field, $value, string $name ): void {
		$id   = 'pa-' . sanitize_html_class( str_replace( array( '[', ']' ), '-', $name ) );
		$type = $field['type'] ?? 'text';

		echo '<div class="pa-field pa-field--' . esc_attr( $type ) . '">';
		echo '<label for="' . esc_attr( $id ) . '"><strong>' . esc_html( $field['label'] ) . '</strong></label>';

		switch ( $type ) {
			case 'textarea':
			case 'lines':
				printf(
					'<textarea class="large-text code" rows="%d" id="%s" name="%s">%s</textarea>',
					'lines' === $type ? 6 : 4,
					esc_attr( $id ),
					esc_attr( $name ),
					esc_textarea( (string) $value )
				);
				break;
			case 'html':
				wp_editor(
					(string) $value,
					$id,
					array(
						'textarea_name' => $name,
						'textarea_rows' => 8,
						'media_buttons' => true,
						'teeny'         => false,
					)
				);
				break;
			case 'image':
				$image_id = absint( $value );
				$preview  = $image_id ? wp_get_attachment_image_url( $image_id, 'medium' ) : '';
				printf(
					'<div class="pa-image" data-target="%1$s"><img src="%2$s" alt="" style="max-width:220px;height:auto;display:%3$s" /><input type="hidden" id="%1$s" name="%4$s" value="%5$s" /><p><button type="button" class="button pa-image-pick">%6$s</button> <button type="button" class="button-link-delete pa-image-clear">%7$s</button></p></div>',
					esc_attr( $id ),
					esc_url( (string) $preview ),
					$preview ? 'block' : 'none',
					esc_attr( $name ),
					esc_attr( (string) $image_id ),
					esc_html__( 'Choose image', 'pa-headless' ),
					esc_html__( 'Remove', 'pa-headless' )
				);
				break;
			case 'checkbox':
				printf(
					'<p><input type="checkbox" id="%s" name="%s" value="1" %s /></p>',
					esc_attr( $id ),
					esc_attr( $name ),
					checked( (int) $value, 1, false )
				);
				break;
			case 'select':
				printf( '<select id="%s" name="%s">', esc_attr( $id ), esc_attr( $name ) );
				foreach ( (array) ( $field['options'] ?? array() ) as $opt_value => $opt_label ) {
					printf(
						'<option value="%s" %s>%s</option>',
						esc_attr( (string) $opt_value ),
						selected( (string) $value, (string) $opt_value, false ),
						esc_html( (string) $opt_label )
					);
				}
				echo '</select>';
				break;
			default:
				$input_type = in_array( $type, array( 'url', 'email', 'tel', 'number' ), true ) ? $type : 'text';
				printf(
					'<input class="regular-text" style="width:100%%" type="%s" id="%s" name="%s" value="%s" %s />',
					esc_attr( $input_type ),
					esc_attr( $id ),
					esc_attr( $name ),
					esc_attr( (string) $value ),
					'month' === $type ? 'placeholder="YYYY-MM" pattern="\d{4}(-\d{2})?"' : ''
				);
		}

		if ( ! empty( $field['help'] ) ) {
			echo '<p class="description">' . esc_html( $field['help'] ) . '</p>';
		}
		echo '</div>';
	}

	/**
	 * Enqueue the media picker script on screens that render image fields.
	 */
	public static function enqueue_media_picker(): void {
		wp_enqueue_media();
		wp_add_inline_script(
			'jquery-core',
			<<<'JS'
jQuery(function ($) {
  $(document).on('click', '.pa-image-pick', function (e) {
    e.preventDefault();
    var wrap = $(this).closest('.pa-image');
    var frame = wp.media({ title: 'Select image', multiple: false, library: { type: 'image' } });
    frame.on('select', function () {
      var a = frame.state().get('selection').first().toJSON();
      wrap.find('input[type=hidden]').val(a.id);
      var url = (a.sizes && a.sizes.medium) ? a.sizes.medium.url : a.url;
      wrap.find('img').attr('src', url).show();
    });
    frame.open();
  });
  $(document).on('click', '.pa-image-clear', function (e) {
    e.preventDefault();
    var wrap = $(this).closest('.pa-image');
    wrap.find('input[type=hidden]').val('');
    wrap.find('img').attr('src', '').hide();
  });
});
JS
		);
		wp_add_inline_style( 'wp-admin', '.pa-field{margin:0 0 18px}.pa-field label{display:block;margin-bottom:6px}' );
	}
}
