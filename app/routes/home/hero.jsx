import { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router';
import { VisuallyHidden } from '~/components/visually-hidden';
import { srcSetOf } from '~/lib/image';
import { plainTitle, RichTitle } from '~/lib/rich-text';
import { HeroReel, HeroStats, MotionToggle, splitUsps } from './hero-usps';
import styles from './hero.module.css';

const PLATFORMS = [
  'Adobe Commerce',
  'BigCommerce',
  'Shopify Plus',
  'Agentic AI',
  'Claude engineering',
  'Hyvä',
  'MERN stack',
];

const Arrow = () => (
  <svg aria-hidden viewBox="0 0 24 24" className={styles.arrow}>
    <path
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="square"
      d="M7 17 17 7M8 7h9v9"
    />
  </svg>
);

/** Résumé download. Two copies: beside the contact card on wide screens, under the statement on phones; CSS shows one. */
function Resume({ href, place }) {
  return (
    <a
      className={styles.resume}
      data-place={place}
      href={href}
      download
      data-track="resume_download_hero"
    >
      <svg aria-hidden viewBox="0 0 24 24">
        <path
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="square"
          d="M12 4v11m-5-5 5 5 5-5M5 20h14"
        />
      </svg>
      Download résumé
      <span className={styles.resumeMeta}>PDF</span>
    </a>
  );
}

/** Rotates through a few client storefronts; holds still for people who prefer less motion. */
function LatestProject({ clients, paused = false }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (clients.length < 2 || paused) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = setInterval(() => setIndex(i => (i + 1) % clients.length), 3200);
    return () => clearInterval(id);
  }, [clients.length, paused]);

  if (!clients.length) return null;
  const current = clients[index];

  return (
    <RouterLink
      to="/work"
      prefetch="intent"
      className={`${styles.card} ${styles.work}`}
    >
      <VisuallyHidden>Latest project: </VisuallyHidden>
      <span className={styles.shot}>
        {clients.map((client, i) => (
          <img
            key={client.name}
            src={client.screenshot.srcset?.[0]?.url ?? client.screenshot.url}
            srcSet={srcSetOf(client.screenshot)}
            // The square card crops a 16:10 shot with object-fit: cover, so the image is drawn
            // 1.6× wider than the card (210px, 260px on tablets and phones).
            sizes="(max-width: 1040px) 416px, 336px"
            alt=""
            width="420"
            height="263"
            loading={i === 0 ? 'eager' : 'lazy'}
            decoding="async"
            data-on={i === index || undefined}
          />
        ))}
      </span>
      <span className={styles.meta}>
        <b>
          <span aria-hidden>✳ </span>
          {current.name}
        </b>
        {current.platform && <span>/{current.platform}</span>}
      </span>
      <VisuallyHidden>. See all projects</VisuallyHidden>
    </RouterLink>
  );
}

export function Hero({ id, site }) {
  const { hero, identity, clients = [] } = site;
  const name = identity.name ?? '';
  const [first, ...rest] = name.split(' ');
  const surname = rest.join(' ') || first;
  const titleId = `${id}-title`;
  const usps = splitUsps(hero.story);
  const [paused, setPaused] = useState(false);
  const togglePause = () => setPaused(p => !p);
  const showcase = [...clients]
    .filter(client => client.screenshot)
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, 3);

  return (
    <section
      className={styles.hero}
      id={id}
      aria-labelledby={titleId}
      tabIndex={-1}
      data-paused={paused || undefined}
    >
      <span className={styles.ghost} aria-hidden>
        {surname}
      </span>

      <picture>
        <source
          type="image/avif"
          srcSet="/portrait/mono-640.avif 640w, /portrait/mono-1024.avif 1024w"
          sizes="(max-width: 696px) 160vw, 70vw"
        />
        <img
          className={styles.photo}
          data-portrait
          src="/portrait/mono-1024.webp"
          srcSet="/portrait/mono-640.webp 640w, /portrait/mono-1024.webp 1024w"
          sizes="(max-width: 696px) 160vw, 70vw"
          width="1024"
          height="1536"
          alt={`${name} in a long coat on a snowy street`}
          fetchPriority="high"
          decoding="async"
        />
      </picture>

      <div className={styles.grid} aria-hidden>
        <i data-v style={{ left: 'var(--pad)' }} />
        <i data-v style={{ left: '34%' }} />
        <i data-v style={{ left: '66%' }} />
        <i data-v style={{ left: 'calc(100% - var(--pad))' }} />
        <i data-h style={{ top: 'var(--top)' }} />
        <i data-h style={{ top: '34vh' }} />
        <i data-h style={{ top: '70vh' }} />
        {[
          ['var(--pad)', 'var(--top)'],
          ['34%', 'var(--top)'],
          ['66%', 'var(--top)'],
          ['calc(100% - var(--pad))', 'var(--top)'],
          ['var(--pad)', '34vh'],
          ['calc(100% - var(--pad))', '34vh'],
          ['var(--pad)', '70vh'],
          ['calc(100% - var(--pad))', '70vh'],
        ].map(([left, top]) => (
          <b key={`${left}${top}`} style={{ left, top }} />
        ))}
      </div>

      {(hero.subtitle || identity.resumeUrl) && (
        <div className={styles.statement}>
          {hero.subtitle && (
            <p>
              <RichTitle text={hero.subtitle} />
            </p>
          )}
          {identity.resumeUrl && <Resume href={identity.resumeUrl} place="statement" />}
        </div>
      )}

      <HeroStats items={usps.stats} />

      <div className={styles.name}>
        {usps.reel.length ? (
          <HeroReel items={usps.reel} paused={paused} onTogglePause={togglePause} />
        ) : (
          <>
            <MotionToggle paused={paused} onToggle={togglePause} />
            {hero.eyebrow && <p className={styles.proof}>{hero.eyebrow}</p>}
          </>
        )}
        <h1 id={titleId} className={styles.title}>
          <span className={styles.giant} data-giant aria-hidden>
            {[...first].map((letter, i) => (
              <span key={i} style={{ '--i': i }}>
                {letter}
              </span>
            ))}
          </span>
          <VisuallyHidden>
            {name}: {plainTitle(hero.title)}
          </VisuallyHidden>
        </h1>
      </div>

      <LatestProject clients={showcase} paused={paused} />

      {identity.resumeUrl && <Resume href={identity.resumeUrl} place="card" />}

      <RouterLink
        to="/contact"
        prefetch="intent"
        className={`${styles.card} ${styles.talk}`}
        data-track="cta_hero_card"
      >
        <span className={styles.live} aria-hidden />
        <img src="/portrait/mono-face-160.webp" alt="" width="74" height="74" />
        <span className={styles.talkText}>
          <small>{identity.availability || "Let's talk"}</small>
          <span>
            <strong>{name}</strong>
            <em>{identity.role}</em>
          </span>
        </span>
        <span className={styles.go}>
          <Arrow />
        </span>
      </RouterLink>
    </section>
  );
}

/**
 * Two marquee rows: the headline platforms plus every skill from the CMS, each shown once.
 * Skill groups alternate between the rows so both mix commerce, code and AI.
 */
export function tickerRows(skills = []) {
  const seen = new Set();
  const unique = items =>
    items.filter(item => {
      const key = item.toLowerCase();
      return seen.has(key) ? false : seen.add(key);
    });
  const groups = parity => skills.filter((_, i) => i % 2 === parity).flatMap(group => group.items);
  return [unique([...PLATFORMS, ...groups(1)]), unique(groups(0))].filter(row => row.length);
}

/** Skills ticker under the banner. The list is read once; the moving copy is hidden from screen readers. */
export function Ticker({ site }) {
  return (
    <div className={styles.ticker}>
      <VisuallyHidden as="h2">Platforms and skills I work with</VisuallyHidden>
      {tickerRows(site.skills).map((items, row) => (
        // The duration follows the number of skills, so the rows keep the same calm speed.
        <div key={row} className={styles.track} data-row={row} style={{ '--tick': `${items.length * 4.5}s` }}>
          {[false, true].map(copy => (
            <ul key={String(copy)} aria-hidden={copy || undefined}>
              {items.map(item => (
                <li key={item}>
                  {item}
                  <span aria-hidden>✳</span>
                </li>
              ))}
            </ul>
          ))}
        </div>
      ))}
    </div>
  );
}
