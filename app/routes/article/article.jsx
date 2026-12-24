import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { track } from '~/components/analytics';
import { Button } from '~/components/button';
import { Heading } from '~/components/heading';
import { Icon } from '~/components/icon';
import { Image } from '~/components/image';
import { Monogram } from '~/components/monogram';
import { PostCard, PostCover } from '~/components/post-card';
import { Prose } from '~/components/prose';
import { Section } from '~/components/section';
import { imageProps } from '~/lib/image';
import { serializeJsonLd } from '~/lib/seo';
import { formatDate } from '~/utils/date';
import styles from './article.module.css';

function useActiveHeading(toc) {
  const [active, setActive] = useState(toc[0]?.id);
  useEffect(() => {
    if (!toc.length || typeof IntersectionObserver === 'undefined') return;
    const headings = toc.map(item => document.getElementById(item.id)).filter(Boolean);
    const observer = new IntersectionObserver(
      entries => {
        const visible = entries.filter(entry => entry.isIntersecting);
        if (visible.length) setActive(visible[0].target.id);
      },
      { rootMargin: '-96px 0px -70% 0px' }
    );
    headings.forEach(heading => observer.observe(heading));
    return () => observer.disconnect();
  }, [toc]);
  return active;
}

function TableOfContents({ toc, active }) {
  return (
    <ol className={styles.toc}>
      {toc.map(item => (
        <li key={item.id} data-level={item.level}>
          <a href={`#${item.id}`} aria-current={active === item.id ? 'location' : undefined}>
            {item.text}
          </a>
        </li>
      ))}
    </ol>
  );
}

function Share({ url, title }) {
  const [copied, setCopied] = useState(false);
  // The device share sheet (phones, some desktops). Checked after hydration so server and client match.
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare(typeof navigator !== 'undefined' && typeof navigator.share === 'function'), []);

  const shareNative = async () => {
    try {
      await navigator.share({ title, url });
      track('share', { method: 'device', content_type: 'article' });
    } catch {
      // Dismissed by the visitor: nothing to do.
    }
  };
  const text = encodeURIComponent(title);
  const link = encodeURIComponent(url);
  const targets = [
    { label: 'LinkedIn', icon: 'linkedin', href: `https://www.linkedin.com/sharing/share-offsite/?url=${link}` },
    { label: 'X', icon: 'x', href: `https://x.com/intent/post?url=${link}&text=${text}` },
    { label: 'WhatsApp', icon: 'whatsapp', href: `https://wa.me/?text=${text}%20${link}` },
    { label: 'Email', icon: 'mail', href: `mailto:?subject=${text}&body=${link}` },
  ];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      track('share', { method: 'copy_link', content_type: 'article' });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className={styles.share}>
      <span className={styles.shareLabel}>Share</span>
      {targets.map(target => (
        <a
          key={target.label}
          className={styles.shareButton}
          href={target.href}
          target={target.icon === 'mail' ? undefined : '_blank'}
          rel="noopener noreferrer"
          aria-label={`Share on ${target.label}`}
          onClick={() => track('share', { method: target.label, content_type: 'article' })}
        >
          <Icon icon={target.icon} size={18} />
        </a>
      ))}
      {canShare && (
        <button type="button" className={styles.shareButton} onClick={shareNative} aria-label="Share via your device">
          <Icon icon="share" size={18} />
        </button>
      )}
      <button type="button" className={styles.shareButton} onClick={copy} aria-label="Copy link">
        <Icon icon={copied ? 'check' : 'link'} size={18} />
      </button>
      <span className={styles.copied} role="status" aria-live="polite">
        {copied ? 'Link copied' : ''}
      </span>
    </div>
  );
}

export function Article({ post, toc, author, blogTitle, url, jsonLd }) {
  const active = useActiveHeading(toc);
  const avatar = imageProps(author.avatar, '56px');
  const updated = post.modified && post.date && post.modified.slice(0, 10) > post.date.slice(0, 10);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
      <div className={styles.progress} aria-hidden />
      <Section as="article" className={styles.article}>
        <header className={styles.header}>
          <nav className={styles.crumbs} aria-label="Breadcrumb">
            <RouterLink to="/insights">{blogTitle}</RouterLink>
            {post.categories?.[0] && (
              <>
                <Icon icon="chevron-right" size={14} />
                <RouterLink to={`/insights?category=${post.categories[0].slug}`}>{post.categories[0].name}</RouterLink>
              </>
            )}
          </nav>
          <Heading level={1} as="h1" className={styles.title}>
            {post.title}
          </Heading>
          {post.excerpt && <p className={styles.dek}>{post.excerpt}</p>}
          <div className={styles.byline}>
            <span className={styles.avatar}>
              {avatar ? <Image {...avatar} alt="" /> : <Monogram />}
            </span>
            <span className={styles.bylineText}>
              <strong>{author.name}</strong>
              <span>
                {post.date && <time dateTime={post.date}>{formatDate(post.date)}</time>}
                {updated && <> · Updated {formatDate(post.modified)}</>}
                {' · '}
                {post.readingTime} min read
              </span>
            </span>
          </div>
        </header>

        <PostCover post={post} priority className={styles.cover} sizes="(max-width: 1200px) 100vw, 1200px" />

        <div className={styles.layout}>
          <aside className={styles.aside}>
            {toc.length > 1 && (
              <nav aria-label="On this page" className={styles.tocDesktop}>
                <p className={styles.asideTitle}>
                  <Icon icon="list" size={16} /> On this page
                </p>
                <TableOfContents toc={toc} active={active} />
              </nav>
            )}
            <Share url={url} title={post.title} />
          </aside>

          <div className={styles.main}>
            {toc.length > 1 && (
              <details className={styles.tocMobile}>
                <summary>
                  <Icon icon="list" size={16} /> On this page
                </summary>
                <nav aria-label="On this page">
                  <TableOfContents toc={toc} active={active} />
                </nav>
              </details>
            )}

            <Prose html={post.content} className={styles.prose} />

            {post.categories?.length > 0 && (
              <ul className={styles.tags} aria-label="Topics">
                {post.categories.map(cat => (
                  <li key={cat.slug}>
                    <RouterLink to={`/insights?category=${cat.slug}`}>{cat.name}</RouterLink>
                  </li>
                ))}
              </ul>
            )}

            <div className={styles.mobileShare}>
              <Share url={url} title={post.title} />
            </div>

            <section className={styles.author} aria-label="About the author">
              <span className={styles.authorAvatar}>
                {avatar ? <Image {...avatar} alt="" /> : <Monogram />}
              </span>
              <div className={styles.authorText}>
                <p className={styles.authorName}>
                  Written by <strong>{author.name}</strong>
                </p>
                <p className={styles.authorBio}>{author.headline}</p>
                <div className={styles.authorActions}>
                  <Button href="/contact" iconEnd="arrow-right" iconHoverShift data-track="cta_article_author">
                    Work with me
                  </Button>
                  {author.linkedin && (
                    <Button ghost href={author.linkedin} icon="linkedin">
                      Follow
                    </Button>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>

        {post.related?.length > 0 && (
          <section className={styles.related} aria-labelledby="related-title">
            <Heading level={4} as="h2" id="related-title" className={styles.relatedTitle}>
              Keep reading
            </Heading>
            <div className={styles.relatedGrid}>
              {post.related.map(item => (
                <PostCard key={item.slug} post={item} />
              ))}
            </div>
          </section>
        )}
      </Section>
    </>
  );
}
