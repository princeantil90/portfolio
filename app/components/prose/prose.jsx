import { classes } from '~/utils/style';
import styles from './prose.module.css';

const slug = text =>
  text
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z]+;/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);

/**
 * Give every h2/h3 an id (for the table of contents and deep links), and make sure
 * images lazy-load and decode off the main thread. Runs on the server.
 */
export function addHeadingIds(html = '') {
  const used = new Set();
  return html
    .replace(/<(h[23])([^>]*)>([\s\S]*?)<\/\1>/gi, (match, tag, attrs, inner) => {
      if (/\sid=/.test(attrs)) return match;
      let id = slug(inner) || 'section';
      while (used.has(id)) id = `${id}-x`;
      used.add(id);
      return `<${tag}${attrs} id="${id}">${inner}</${tag}>`;
    })
    .replace(/<img(?![^>]*\bloading=)/gi, '<img loading="lazy" decoding="async"')
    .replace(/<iframe(?![^>]*\bloading=)/gi, '<iframe loading="lazy"');
}

export function extractToc(html = '') {
  const items = [];
  const re = /<(h[23])[^>]*\sid="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/gi;
  let match;
  while ((match = re.exec(html))) {
    items.push({
      level: match[1] === 'h2' ? 2 : 3,
      id: match[2],
      text: match[3].replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#8217;/g, '’').trim(),
    });
  }
  return items;
}

/** Renders HTML that was sanitised by WordPress (wp_kses_post) before leaving the CMS. */
export function Prose({ html, className }) {
  return <div className={classes(styles.prose, className)} dangerouslySetInnerHTML={{ __html: html }} />;
}
