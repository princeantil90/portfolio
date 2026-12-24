<?php
/**
 * Single source of truth for every editable field in the CMS.
 * The REST serializers read the same definitions, so adding a field here exposes it end to end.
 */

defined( 'ABSPATH' ) || exit;

final class PA_Schema {

	/**
	 * Fields shared by every public content type for search engines.
	 */
	public static function seo_fields(): array {
		return array(
			array( 'key' => 'seo_title', 'label' => 'SEO title', 'type' => 'text', 'help' => 'Optional. 50–60 characters. Falls back to the title.' ),
			array( 'key' => 'seo_description', 'label' => 'SEO description', 'type' => 'textarea', 'help' => 'Optional. 140–160 characters. Falls back to the summary or excerpt.' ),
			array( 'key' => 'og_image', 'label' => 'Social share image', 'type' => 'image', 'help' => '1200×630 or larger. Falls back to the featured image.' ),
			array( 'key' => 'noindex', 'label' => 'Hide from search engines', 'type' => 'checkbox' ),
		);
	}

	/**
	 * Custom post types and their fields.
	 */
	public static function post_types(): array {
		return array(
			'pa_project'       => array(
				'singular' => 'Project',
				'plural'   => 'Projects',
				'icon'     => 'dashicons-portfolio',
				'public'   => true,
				'slug'     => 'projects',
				'supports' => array( 'title', 'editor', 'thumbnail', 'excerpt', 'page-attributes', 'revisions' ),
				'fields'   => array(
					array( 'key' => 'client_label', 'label' => 'Client (as shown publicly)', 'type' => 'text', 'help' => 'Use an anonymised label unless the client approved being named.' ),
					array( 'key' => 'industry', 'label' => 'Industry', 'type' => 'text' ),
					array( 'key' => 'platform', 'label' => 'Platform', 'type' => 'text', 'help' => 'e.g. Adobe Commerce, BigCommerce Catalyst, Shopify Plus' ),
					array( 'key' => 'year', 'label' => 'Year', 'type' => 'text' ),
					array( 'key' => 'role', 'label' => 'My role', 'type' => 'text' ),
					array( 'key' => 'summary', 'label' => 'One-line summary', 'type' => 'textarea' ),
					array( 'key' => 'challenge', 'label' => 'Challenge', 'type' => 'textarea' ),
					array( 'key' => 'solution', 'label' => 'Solution', 'type' => 'textarea' ),
					array( 'key' => 'results', 'label' => 'Results', 'type' => 'lines', 'help' => 'One per line: value | label   (e.g. 55% | Faster page loads)' ),
					array( 'key' => 'tech', 'label' => 'Tech stack', 'type' => 'text', 'help' => 'Comma separated' ),
					array( 'key' => 'live_url', 'label' => 'Live URL', 'type' => 'url' ),
					array( 'key' => 'device', 'label' => 'Homepage device mockup', 'type' => 'select', 'options' => array( 'laptop' => 'Laptop (3D)', 'phone' => 'Phone (3D)', 'image' => 'Flat image' ) ),
					array( 'key' => 'device_screen', 'label' => 'Screenshot for the device mockup', 'type' => 'image', 'help' => 'Laptop: 2560×1600. Phone: 750×1624. Falls back to the featured image.' ),
					array( 'key' => 'gallery', 'label' => 'Gallery image IDs', 'type' => 'text', 'help' => 'Comma separated attachment IDs, upload at 3840px wide for 4K screens.' ),
					array( 'key' => 'featured', 'label' => 'Feature on homepage', 'type' => 'checkbox' ),
				),
			),
			'pa_service'       => array(
				'singular' => 'Service',
				'plural'   => 'Services',
				'icon'     => 'dashicons-hammer',
				'public'   => false,
				'supports' => array( 'title', 'editor', 'page-attributes', 'revisions' ),
				'fields'   => array(
					array( 'key' => 'icon', 'label' => 'Icon', 'type' => 'select', 'options' => self::icon_options() ),
					array( 'key' => 'summary', 'label' => 'Summary', 'type' => 'textarea' ),
					array( 'key' => 'deliverables', 'label' => 'What you get', 'type' => 'lines', 'help' => 'One item per line' ),
					array( 'key' => 'price_from', 'label' => 'Starting from (optional)', 'type' => 'text', 'help' => 'e.g. From $2,500' ),
					array( 'key' => 'cta_label', 'label' => 'Button label', 'type' => 'text' ),
				),
			),
			'pa_ai_solution'   => array(
				'singular' => 'AI Solution',
				'plural'   => 'AI Solutions',
				'icon'     => 'dashicons-superhero',
				'public'   => false,
				'supports' => array( 'title', 'editor', 'page-attributes', 'revisions' ),
				'fields'   => array(
					array( 'key' => 'icon', 'label' => 'Icon', 'type' => 'select', 'options' => self::icon_options() ),
					array( 'key' => 'summary', 'label' => 'Summary', 'type' => 'textarea' ),
					array( 'key' => 'outcomes', 'label' => 'Business outcomes', 'type' => 'lines', 'help' => 'One per line' ),
					array( 'key' => 'how', 'label' => 'How it works (agent steps)', 'type' => 'lines', 'help' => 'One step per line, shown as an animated agent flow.' ),
					array( 'key' => 'platforms', 'label' => 'Works with', 'type' => 'text', 'help' => 'Comma separated' ),
				),
			),
			'pa_client'        => array(
				'singular' => 'Client',
				'plural'   => 'Client showcase',
				'icon'     => 'dashicons-store',
				'public'   => false,
				'supports' => array( 'title', 'page-attributes', 'revisions' ),
				'fields'   => array(
					array( 'key' => 'url', 'label' => 'Live store URL', 'type' => 'url' ),
					array( 'key' => 'industry', 'label' => 'Industry', 'type' => 'text' ),
					array( 'key' => 'summary', 'label' => 'What they sell', 'type' => 'textarea' ),
					array( 'key' => 'work', 'label' => 'What I did', 'type' => 'textarea', 'help' => 'Your role and the outcome, e.g. "Theme rebuild and subscription checkout; mobile conversion +28%".' ),
					array( 'key' => 'platform', 'label' => 'Platform', 'type' => 'text' ),
					array( 'key' => 'market', 'label' => 'Market', 'type' => 'text', 'help' => 'e.g. Ireland, USA, UAE' ),
					array( 'key' => 'screenshot', 'label' => 'Screenshot (desktop, 2880×1800 ideal)', 'type' => 'image' ),
					array( 'key' => 'accent', 'label' => 'Brand colour', 'type' => 'text', 'help' => 'Hex colour used behind the card, e.g. #c86b4a' ),
					array( 'key' => 'featured', 'label' => 'Show on homepage', 'type' => 'checkbox' ),
				),
			),
			'pa_lab'           => array(
				'singular' => 'Lab project',
				'plural'   => 'Labs',
				'icon'     => 'dashicons-lightbulb',
				'public'   => false,
				'supports' => array( 'title', 'editor', 'page-attributes', 'revisions' ),
				'fields'   => array(
					array( 'key' => 'icon', 'label' => 'Icon', 'type' => 'select', 'options' => self::icon_options() ),
					array( 'key' => 'tagline', 'label' => 'Tagline', 'type' => 'text' ),
					array( 'key' => 'summary', 'label' => 'Summary', 'type' => 'textarea' ),
					array( 'key' => 'status', 'label' => 'Status', 'type' => 'select', 'options' => array( 'building' => 'In development', 'beta' => 'Beta', 'live' => 'Live / released', 'concept' => 'Concept' ) ),
					array( 'key' => 'kind', 'label' => 'Type', 'type' => 'text', 'help' => 'e.g. Magento 2 module, BigCommerce app, Claude Code plugin' ),
					array( 'key' => 'features', 'label' => 'Key features', 'type' => 'lines' ),
					array( 'key' => 'stack', 'label' => 'Stack', 'type' => 'text', 'help' => 'Comma separated' ),
					array( 'key' => 'repo_url', 'label' => 'Source code URL', 'type' => 'url' ),
					array( 'key' => 'demo_url', 'label' => 'Live demo URL', 'type' => 'url' ),
				),
			),
			'pa_experience'    => array(
				'singular' => 'Experience',
				'plural'   => 'Experience',
				'icon'     => 'dashicons-businessman',
				'public'   => false,
				'supports' => array( 'title', 'page-attributes', 'revisions' ),
				'fields'   => array(
					array( 'key' => 'company', 'label' => 'Company', 'type' => 'text' ),
					array( 'key' => 'company_url', 'label' => 'Company URL', 'type' => 'url' ),
					array( 'key' => 'location', 'label' => 'Location', 'type' => 'text' ),
					array( 'key' => 'employment_type', 'label' => 'Type', 'type' => 'text', 'help' => 'e.g. Remote, Contract' ),
					array( 'key' => 'start', 'label' => 'Start', 'type' => 'month' ),
					array( 'key' => 'end', 'label' => 'End (blank = present)', 'type' => 'month' ),
					array( 'key' => 'highlights', 'label' => 'Highlights', 'type' => 'lines' ),
				),
			),
			'pa_certification' => array(
				'singular' => 'Certification',
				'plural'   => 'Certifications',
				'icon'     => 'dashicons-awards',
				'public'   => false,
				'supports' => array( 'title', 'page-attributes' ),
				'fields'   => array(
					array( 'key' => 'issuer', 'label' => 'Issuer', 'type' => 'select', 'options' => array( 'Adobe' => 'Adobe / Magento', 'BigCommerce' => 'BigCommerce', 'Shopify' => 'Shopify', 'Other' => 'Other' ) ),
					array( 'key' => 'issued', 'label' => 'Issued', 'type' => 'month' ),
					array( 'key' => 'expires', 'label' => 'Valid until', 'type' => 'month' ),
					array( 'key' => 'credential_url', 'label' => 'Credential URL', 'type' => 'url' ),
					array( 'key' => 'badge', 'label' => 'Badge image', 'type' => 'image' ),
				),
			),
			'pa_linkedin_post' => array(
				'singular' => 'LinkedIn post',
				'plural'   => 'LinkedIn posts',
				'icon'     => 'dashicons-linkedin',
				'public'   => false,
				'supports' => array( 'title', 'page-attributes' ),
				'fields'   => array(
					array( 'key' => 'url', 'label' => 'Post URL', 'type' => 'url', 'help' => 'From the post menu: Copy link to post.' ),
					array( 'key' => 'posted', 'label' => 'Posted on', 'type' => 'text', 'help' => 'YYYY-MM-DD. Newest posts show first.' ),
					array( 'key' => 'excerpt', 'label' => 'Excerpt', 'type' => 'textarea', 'help' => 'Two or three sentences in your own words; the card links to the full post.' ),
					array( 'key' => 'tags', 'label' => 'Topics', 'type' => 'text', 'help' => 'Comma separated' ),
				),
			),
			'pa_testimonial'   => array(
				'singular' => 'Testimonial',
				'plural'   => 'Testimonials',
				'icon'     => 'dashicons-format-quote',
				'public'   => false,
				'supports' => array( 'title', 'editor', 'thumbnail', 'page-attributes' ),
				'fields'   => array(
					array( 'key' => 'author', 'label' => 'Name', 'type' => 'text' ),
					array( 'key' => 'author_role', 'label' => 'Role & company', 'type' => 'text' ),
					array( 'key' => 'relationship', 'label' => 'How you worked together', 'type' => 'text', 'help' => 'e.g. Managed Prince directly' ),
					array( 'key' => 'date', 'label' => 'Date given', 'type' => 'text', 'help' => 'YYYY-MM-DD' ),
					array( 'key' => 'rating', 'label' => 'Rating (1–5)', 'type' => 'number' ),
					array( 'key' => 'source_url', 'label' => 'Source (LinkedIn / Google review URL)', 'type' => 'url' ),
				),
			),
			'pa_faq'           => array(
				'singular' => 'FAQ',
				'plural'   => 'FAQs',
				'icon'     => 'dashicons-editor-help',
				'public'   => false,
				'supports' => array( 'title', 'editor', 'page-attributes' ),
				'fields'   => array(),
			),
		);
	}

	public static function icon_options(): array {
		$icons = array( 'cart', 'bolt', 'layers', 'code', 'sparkle', 'robot', 'chat', 'search', 'chart', 'shield', 'cube', 'rocket', 'workflow', 'image', 'mail', 'globe' );
		return array_combine( $icons, array_map( 'ucfirst', $icons ) );
	}

	/**
	 * Settings screen: tabs → fields. Stored in the single `pa_settings` option.
	 */
	public static function settings(): array {
		return array(
			'identity' => array(
				'label'  => 'Identity',
				'fields' => array(
					array( 'key' => 'name', 'label' => 'Full name', 'type' => 'text' ),
					array( 'key' => 'role', 'label' => 'Role', 'type' => 'text' ),
					array( 'key' => 'logo_tagline', 'label' => 'Logo tagline', 'type' => 'text', 'help' => 'Small caps line under your name in the header. Keep it short, e.g. Commerce · AI' ),
					array( 'key' => 'headline', 'label' => 'Professional headline', 'type' => 'textarea' ),
					array( 'key' => 'disciplines', 'label' => 'Rotating disciplines (hero)', 'type' => 'lines', 'help' => 'One per line' ),
					array( 'key' => 'location', 'label' => 'Location', 'type' => 'text' ),
					array( 'key' => 'availability', 'label' => 'Availability badge', 'type' => 'text' ),
					array( 'key' => 'email', 'label' => 'Public email', 'type' => 'email' ),
					array( 'key' => 'phone', 'label' => 'Phone', 'type' => 'tel' ),
					array( 'key' => 'whatsapp', 'label' => 'WhatsApp number (international, digits only)', 'type' => 'tel' ),
					array( 'key' => 'avatar', 'label' => 'Portrait (upload 2400px+ for 4K)', 'type' => 'image' ),
					array( 'key' => 'resume_url', 'label' => 'Resume PDF URL', 'type' => 'url' ),
				),
			),
			'hero'     => array(
				'label'  => 'Hero & About',
				'fields' => array(
					array( 'key' => 'hero_eyebrow', 'label' => 'Hero eyebrow', 'type' => 'text' ),
					array( 'key' => 'hero_story', 'label' => 'Banner USPs', 'type' => 'lines', 'help' => 'One per line: headline | title | detail | logos. Rows whose headline starts with a number (14+, 3×) show as big numbers; the rest flip by in the line above your name, using the title. Logos: comma-separated names (bigcommerce, shopify, mongodb, express, react, nodejs, claude, anthropic, mcp, graphql, cloudflare, pa) or the URL of an uploaded image, such as your Adobe Certified Expert badge.' ),
					array( 'key' => 'hero_title', 'label' => 'Hero statement', 'type' => 'textarea' ),
					array( 'key' => 'hero_subtitle', 'label' => 'Hero supporting text', 'type' => 'textarea' ),
					array( 'key' => 'hero_primary_label', 'label' => 'Primary button label', 'type' => 'text' ),
					array( 'key' => 'hero_primary_url', 'label' => 'Primary button link', 'type' => 'text' ),
					array( 'key' => 'hero_secondary_label', 'label' => 'Secondary button label', 'type' => 'text' ),
					array( 'key' => 'hero_secondary_url', 'label' => 'Secondary button link', 'type' => 'text' ),
					array( 'key' => 'stats', 'label' => 'Headline stats', 'type' => 'lines', 'help' => 'value | label' ),
					array( 'key' => 'about_heading', 'label' => 'About heading', 'type' => 'text' ),
					array( 'key' => 'about_body', 'label' => 'About text', 'type' => 'html' ),
					array( 'key' => 'skills', 'label' => 'Skill groups', 'type' => 'lines', 'help' => 'Group: skill, skill, skill' ),
					array( 'key' => 'process', 'label' => 'How I work (process steps)', 'type' => 'lines', 'help' => 'Step title | description' ),
					array( 'key' => 'promises', 'label' => 'Why work with me (promises)', 'type' => 'lines', 'help' => 'Promise | one sentence. Only promises you keep.' ),
				),
			),
			'pages'    => array(
				'label'  => 'Pages',
				'fields' => array(
					array( 'key' => 'page_services_title', 'label' => 'Services: page title', 'type' => 'text', 'help' => 'Empty uses the homepage section title. Wrap words in *asterisks* for the gold serif accent.' ),
					array( 'key' => 'page_services_intro', 'label' => 'Services: intro', 'type' => 'textarea' ),
					array( 'key' => 'page_services_seo_title', 'label' => 'Services: SEO title', 'type' => 'text', 'help' => 'About 30–45 characters; " | your name" is added automatically. Empty uses the page title.' ),
					array( 'key' => 'page_services_seo_description', 'label' => 'Services: SEO description', 'type' => 'textarea', 'help' => '120–160 characters, unique to this page.' ),
					array( 'key' => 'page_services_more', 'label' => 'Services: homepage link label', 'type' => 'text' ),
					array( 'key' => 'page_ai_title', 'label' => 'AI solutions: page title', 'type' => 'text', 'help' => 'Empty uses the homepage section title. Wrap words in *asterisks* for the gold serif accent.' ),
					array( 'key' => 'page_ai_intro', 'label' => 'AI solutions: intro', 'type' => 'textarea' ),
					array( 'key' => 'page_ai_seo_title', 'label' => 'AI solutions: SEO title', 'type' => 'text', 'help' => 'About 30–45 characters; " | your name" is added automatically. Empty uses the page title.' ),
					array( 'key' => 'page_ai_seo_description', 'label' => 'AI solutions: SEO description', 'type' => 'textarea', 'help' => '120–160 characters, unique to this page.' ),
					array( 'key' => 'page_ai_more', 'label' => 'AI solutions: homepage link label', 'type' => 'text' ),
					array( 'key' => 'page_work_title', 'label' => 'Work: page title', 'type' => 'text', 'help' => 'Empty uses the homepage section title. Wrap words in *asterisks* for the gold serif accent.' ),
					array( 'key' => 'page_work_intro', 'label' => 'Work: intro', 'type' => 'textarea' ),
					array( 'key' => 'page_work_seo_title', 'label' => 'Work: SEO title', 'type' => 'text', 'help' => 'About 30–45 characters; " | your name" is added automatically. Empty uses the page title.' ),
					array( 'key' => 'page_work_seo_description', 'label' => 'Work: SEO description', 'type' => 'textarea', 'help' => '120–160 characters, unique to this page.' ),
					array( 'key' => 'page_work_more', 'label' => 'Work: homepage link label', 'type' => 'text' ),
					array( 'key' => 'page_labs_title', 'label' => 'Labs: page title', 'type' => 'text', 'help' => 'Empty uses the homepage section title. Wrap words in *asterisks* for the gold serif accent.' ),
					array( 'key' => 'page_labs_intro', 'label' => 'Labs: intro', 'type' => 'textarea' ),
					array( 'key' => 'page_labs_seo_title', 'label' => 'Labs: SEO title', 'type' => 'text', 'help' => 'About 30–45 characters; " | your name" is added automatically. Empty uses the page title.' ),
					array( 'key' => 'page_labs_seo_description', 'label' => 'Labs: SEO description', 'type' => 'textarea', 'help' => '120–160 characters, unique to this page.' ),
					array( 'key' => 'page_labs_more', 'label' => 'Labs: homepage link label', 'type' => 'text' ),
					array( 'key' => 'page_about_title', 'label' => 'About: page title', 'type' => 'text', 'help' => 'Empty uses the homepage section title. Wrap words in *asterisks* for the gold serif accent.' ),
					array( 'key' => 'page_about_intro', 'label' => 'About: intro', 'type' => 'textarea' ),
					array( 'key' => 'page_about_seo_title', 'label' => 'About: SEO title', 'type' => 'text', 'help' => 'About 30–45 characters; " | your name" is added automatically. Empty uses the page title.' ),
					array( 'key' => 'page_about_seo_description', 'label' => 'About: SEO description', 'type' => 'textarea', 'help' => '120–160 characters, unique to this page.' ),
					array( 'key' => 'page_about_more', 'label' => 'About: homepage link label', 'type' => 'text' ),
					array( 'key' => 'page_insights_title', 'label' => 'Insights: page title', 'type' => 'text', 'help' => 'Empty uses the homepage section title. Wrap words in *asterisks* for the gold serif accent.' ),
					array( 'key' => 'page_insights_intro', 'label' => 'Insights: intro', 'type' => 'textarea' ),
					array( 'key' => 'page_insights_seo_title', 'label' => 'Insights: SEO title', 'type' => 'text', 'help' => 'About 30–45 characters; " | your name" is added automatically. Empty uses the page title.' ),
					array( 'key' => 'page_insights_seo_description', 'label' => 'Insights: SEO description', 'type' => 'textarea', 'help' => '120–160 characters, unique to this page.' ),
					array( 'key' => 'page_insights_more', 'label' => 'Insights: homepage link label', 'type' => 'text' ),
					array( 'key' => 'page_certifications_title', 'label' => 'Certifications: page title', 'type' => 'text', 'help' => 'Empty uses the homepage section title. Wrap words in *asterisks* for the gold serif accent.' ),
					array( 'key' => 'page_certifications_intro', 'label' => 'Certifications: intro', 'type' => 'textarea' ),
					array( 'key' => 'page_certifications_seo_title', 'label' => 'Certifications: SEO title', 'type' => 'text', 'help' => 'About 30–45 characters; " | your name" is added automatically. Empty uses the page title.' ),
					array( 'key' => 'page_certifications_seo_description', 'label' => 'Certifications: SEO description', 'type' => 'textarea', 'help' => '120–160 characters, unique to this page.' ),
				),
			),
			'sections' => array(
				'label'  => 'Section copy',
				'fields' => array(
					array( 'key' => 'services_title', 'label' => 'Services title', 'type' => 'text' ),
					array( 'key' => 'services_intro', 'label' => 'Services intro', 'type' => 'textarea' ),
					array( 'key' => 'ai_title', 'label' => 'AI section title', 'type' => 'text' ),
					array( 'key' => 'ai_intro', 'label' => 'AI section intro', 'type' => 'textarea' ),
					array( 'key' => 'projects_title', 'label' => 'Projects title', 'type' => 'text' ),
					array( 'key' => 'projects_intro', 'label' => 'Projects intro', 'type' => 'textarea' ),
					array( 'key' => 'clients_title', 'label' => 'Client showcase title', 'type' => 'text' ),
					array( 'key' => 'clients_intro', 'label' => 'Client showcase intro', 'type' => 'textarea' ),
					array( 'key' => 'labs_title', 'label' => 'Labs title', 'type' => 'text' ),
					array( 'key' => 'labs_intro', 'label' => 'Labs intro', 'type' => 'textarea' ),
					array( 'key' => 'process_title', 'label' => 'Process title', 'type' => 'text' ),
					array( 'key' => 'promises_title', 'label' => 'Promises title', 'type' => 'text' ),
					array( 'key' => 'experience_title', 'label' => 'Experience title', 'type' => 'text' ),
					array( 'key' => 'certs_title', 'label' => 'Certifications title', 'type' => 'text' ),
					array( 'key' => 'certs_intro', 'label' => 'Certifications intro', 'type' => 'textarea' ),
					array( 'key' => 'linkedin_title', 'label' => 'LinkedIn posts title', 'type' => 'text' ),
					array( 'key' => 'linkedin_intro', 'label' => 'LinkedIn posts intro', 'type' => 'textarea' ),
					array( 'key' => 'testimonials_title', 'label' => 'Testimonials title', 'type' => 'text' ),
					array( 'key' => 'faq_title', 'label' => 'FAQ title', 'type' => 'text' ),
					array( 'key' => 'blog_title', 'label' => 'Blog title', 'type' => 'text' ),
					array( 'key' => 'blog_intro', 'label' => 'Blog intro', 'type' => 'textarea' ),
					array( 'key' => 'cta_title', 'label' => 'Closing call-to-action title', 'type' => 'text' ),
					array( 'key' => 'cta_body', 'label' => 'Closing call-to-action text', 'type' => 'textarea' ),
					array( 'key' => 'nav', 'label' => 'Navigation', 'type' => 'lines', 'help' => 'Label | /path' ),
					array( 'key' => 'not_found_title', 'label' => '404 title', 'type' => 'text' ),
					array( 'key' => 'not_found_body', 'label' => '404 text', 'type' => 'textarea' ),
				),
			),
			'company'  => array(
				'label'  => 'SharpMonks',
				'fields' => array(
					array( 'key' => 'company_name', 'label' => 'Company name', 'type' => 'text' ),
					array( 'key' => 'company_founded', 'label' => 'Founded (year)', 'type' => 'text' ),
					array( 'key' => 'company_url', 'label' => 'Company website', 'type' => 'url' ),
					array( 'key' => 'company_tagline', 'label' => 'Tagline', 'type' => 'text' ),
					array( 'key' => 'company_body', 'label' => 'How the company and I work together', 'type' => 'textarea' ),
					array( 'key' => 'company_services', 'label' => 'Company capabilities', 'type' => 'lines' ),
					array( 'key' => 'company_logo', 'label' => 'Logo', 'type' => 'image' ),
					array( 'key' => 'company_cta', 'label' => 'Button label', 'type' => 'text' ),
				),
			),
			'leads'    => array(
				'label'  => 'Leads',
				'fields' => array(
					array( 'key' => 'booking_url', 'label' => 'Booking link (Cal.com / Calendly)', 'type' => 'url' ),
					array( 'key' => 'response_time', 'label' => 'Response-time promise', 'type' => 'text' ),
					array( 'key' => 'contact_title', 'label' => 'Contact page title', 'type' => 'text' ),
					array( 'key' => 'contact_intro', 'label' => 'Contact page intro', 'type' => 'textarea' ),
					array( 'key' => 'platforms', 'label' => 'Platform choices', 'type' => 'lines' ),
					array( 'key' => 'project_types', 'label' => 'Project type choices', 'type' => 'lines' ),
					array( 'key' => 'budgets', 'label' => 'Budget choices', 'type' => 'lines' ),
					array( 'key' => 'timelines', 'label' => 'Timeline choices', 'type' => 'lines' ),
					array( 'key' => 'lead_success_title', 'label' => 'Thank-you title', 'type' => 'text' ),
					array( 'key' => 'lead_success_body', 'label' => 'Thank-you text', 'type' => 'textarea' ),
					array( 'key' => 'lead_notify_email', 'label' => 'Send new leads to', 'type' => 'email' ),
					array( 'key' => 'lead_autoreply', 'label' => 'Send the visitor a confirmation email', 'type' => 'checkbox' ),
					array( 'key' => 'quiz_title', 'label' => 'AI readiness check: title', 'type' => 'text' ),
					array( 'key' => 'quiz_intro', 'label' => 'AI readiness check: intro', 'type' => 'textarea' ),
					array( 'key' => 'quiz_questions', 'label' => 'AI readiness check: questions', 'type' => 'lines', 'help' => 'Question | Answer=points ; Answer=points ; Answer=points' ),
					array( 'key' => 'quiz_results', 'label' => 'AI readiness check: results', 'type' => 'lines', 'help' => 'minimum % | title | recommendation' ),
				),
			),
			'seo'      => array(
				'label'  => 'SEO & Local',
				'fields' => array(
					array( 'key' => 'site_url', 'label' => 'Canonical site URL', 'type' => 'url' ),
					array( 'key' => 'site_title', 'label' => 'Homepage title', 'type' => 'text' ),
					array( 'key' => 'default_description', 'label' => 'Default meta description', 'type' => 'textarea' ),
					array( 'key' => 'keywords', 'label' => 'Topics you want to rank for', 'type' => 'lines', 'help' => 'Used in structured data (knowsAbout).' ),
					array( 'key' => 'og_image', 'label' => 'Default social share image (1200×630)', 'type' => 'image' ),
					array( 'key' => 'google_verification', 'label' => 'Google Search Console verification code', 'type' => 'text' ),
					array( 'key' => 'bing_verification', 'label' => 'Bing Webmaster verification code', 'type' => 'text' ),
					array( 'key' => 'meta_domain_verification', 'label' => 'Meta (Facebook) domain verification code', 'type' => 'text', 'help' => 'The content value of the facebook-domain-verification meta tag.' ),
					array( 'key' => 'x_handle', 'label' => 'X (Twitter) handle', 'type' => 'text' ),
					array( 'key' => 'social', 'label' => 'Social profiles', 'type' => 'lines', 'help' => 'Label | https://url   (LinkedIn, GitHub, X, YouTube, Instagram …)' ),
					array( 'key' => 'gbp_url', 'label' => 'Google Business Profile URL', 'type' => 'url' ),
					array( 'key' => 'gbp_review_url', 'label' => 'Google review link', 'type' => 'url' ),
					array( 'key' => 'address_locality', 'label' => 'City', 'type' => 'text' ),
					array( 'key' => 'address_region', 'label' => 'State / region', 'type' => 'text' ),
					array( 'key' => 'address_country', 'label' => 'Country code (ISO, e.g. IN)', 'type' => 'text' ),
					array( 'key' => 'postal_code', 'label' => 'Postal code', 'type' => 'text' ),
					array( 'key' => 'latitude', 'label' => 'Latitude', 'type' => 'text' ),
					array( 'key' => 'longitude', 'label' => 'Longitude', 'type' => 'text' ),
					array( 'key' => 'area_served', 'label' => 'Areas served', 'type' => 'lines' ),
					array( 'key' => 'llms_txt', 'label' => 'Extra notes for AI assistants (llms.txt)', 'type' => 'textarea' ),
				),
			),
			'tracking' => array(
				'label'  => 'Analytics',
				'fields' => array(
					array( 'key' => 'ga4_id', 'label' => 'Google Analytics 4 measurement ID', 'type' => 'text', 'help' => 'G-XXXXXXXXXX' ),
					array( 'key' => 'gtm_id', 'label' => 'Google Tag Manager ID (optional)', 'type' => 'text', 'help' => 'GTM-XXXXXXX' ),
					array( 'key' => 'clarity_id', 'label' => 'Microsoft Clarity ID (optional)', 'type' => 'text' ),
					array( 'key' => 'linkedin_partner_id', 'label' => 'LinkedIn Insight partner ID (optional)', 'type' => 'text' ),
					array( 'key' => 'linkedin_conversion_id', 'label' => 'LinkedIn lead conversion ID (optional)', 'type' => 'text', 'help' => 'From Campaign Manager → Conversions; counted when an enquiry is sent.' ),
					array( 'key' => 'meta_pixel_id', 'label' => 'Meta Pixel ID (optional)', 'type' => 'text' ),
					array( 'key' => 'consent_text', 'label' => 'Cookie consent text', 'type' => 'textarea' ),
				),
			),
		);
	}

	/**
	 * Flat map of every settings field, keyed by field key.
	 */
	public static function settings_fields(): array {
		$out = array();
		foreach ( self::settings() as $tab ) {
			foreach ( $tab['fields'] as $field ) {
				$out[ $field['key'] ] = $field;
			}
		}
		return $out;
	}
}
