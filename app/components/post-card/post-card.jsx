import { Link as RouterLink } from 'react-router';
import { Icon } from '~/components/icon';
import { Image } from '~/components/image';
import { imageProps } from '~/lib/image';
import { coverFor } from '~/lib/post-covers';
import { classes } from '~/utils/style';
import { formatShortDate } from '~/utils/date';
import styles from './post-card.module.css';

/** Stable hue per post so covers without images still look intentional, not random per render. */
function hueFor(text = '') {
  let hash = 0;
  for (let i = 0; i < text.length; i++) hash = (hash * 31 + text.charCodeAt(i)) | 0;
  return 230 + (Math.abs(hash) % 90); // indigo → violet → magenta band
}

export function PostCover({ post, sizes, className, priority }) {
  const props = imageProps(coverFor(post), sizes);
  if (props) {
    return (
      <Image
        className={classes(styles.cover, styles.photo, className)}
        {...props}
        cover
        alt=""
        loading={priority ? 'eager' : 'lazy'}
        fetchPriority={priority ? 'high' : undefined}
      />
    );
  }
  return (
    <div className={classes(styles.cover, styles.art, className)} style={{ '--hue': hueFor(post.slug) }} aria-hidden>
      <span className={styles.artLabel}>{post.categories?.[0]?.name || 'Insight'}</span>
      <span className={styles.artTitle}>{post.title}</span>
    </div>
  );
}

export function PostCard({ post, variant = 'default', headingLevel = 3, priority }) {
  const Heading = `h${headingLevel}`;
  const featured = variant === 'featured';
  return (
    <article className={styles.card} data-variant={variant}>
      <RouterLink to={`/insights/${post.slug}`} prefetch="intent" className={styles.link}>
        <PostCover
          post={post}
          priority={priority}
          sizes={featured ? '(max-width: 1040px) 100vw, 720px' : '(max-width: 696px) 100vw, (max-width: 1040px) 50vw, 400px'}
        />
        <div className={styles.body}>
          <p className={styles.meta}>
            {post.categories?.[0] && <span className={styles.category}>{post.categories[0].name}</span>}
            {post.date && <time dateTime={post.date}>{formatShortDate(post.date)}</time>}
            <span>
              <Icon icon="clock" size={14} /> {post.readingTime} min
            </span>
          </p>
          <Heading className={styles.title}>{post.title}</Heading>
          {post.excerpt && <p className={styles.excerpt}>{post.excerpt}</p>}
          <span className={styles.more}>
            Read article <Icon icon="arrow-right" size={16} />
          </span>
        </div>
      </RouterLink>
    </article>
  );
}
