import { Suspense, lazy, useRef, useState } from 'react';
import { Button } from '~/components/button';
import { Heading } from '~/components/heading';
import { Image } from '~/components/image';
import { deviceModels } from '~/components/model/device-models';
import { Reveal } from '~/components/reveal';
import { SafeBoundary, supportsWebGL } from '~/components/safe-boundary';
import { Text } from '~/components/text';
import { useInViewport } from '~/hooks';
import { useHydrated } from '~/hooks/useHydrated';
import { imageProps, srcSetOf } from '~/lib/image';
import { isInk, stackOf } from '~/lib/tech-stack';
import styles from './featured-project.module.css';

const VIEW_OPTIONS = { rootMargin: '200px 0px' };

/** Initials for tech that has no published logo (e.g. Adobe Commerce → AC). */
const initials = name =>
  name
    .split(/[\s.+/-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word[0].toUpperCase())
    .join('');

/** One screen tile: the tech's logo in its brand colour (or its initials) above its name. */
function Tile({ name, icon }) {
  return (
    <span data-tile data-logo={icon?.slug}>
      {icon ? (
        <svg viewBox="0 0 24 24" aria-hidden style={isInk(icon.hex) ? undefined : { color: icon.hex }}>
          <path d={icon.path} fill="currentColor" />
        </svg>
      ) : (
        <b aria-hidden>{initials(name)}</b>
      )}
      <span>{name}</span>
    </span>
  );
}

const Model = lazy(() => import('~/components/model').then(module => ({ default: module.Model })));

/** Designed stand-in shown until a real screenshot is uploaded in WordPress. */
function ScreenMock({ project }) {
  return (
    <div className={styles.mock} aria-hidden>
      <div className={styles.mockBar}>
        <span />
        <span />
        <span />
        <em>{project.platform}</em>
      </div>
      <div className={styles.mockBody}>
        <div className={styles.mockHero}>
          <strong>{project.industry || project.platform}</strong>
          <small>{project.client}</small>
        </div>
        <div className={styles.mockGrid}>
          {stackOf(project.tech?.length ? project.tech : ['Commerce', 'Performance', 'AI'])
            .slice(0, 6)
            .map(item => (
              <Tile key={item.name} {...item} />
            ))}
        </div>
      </div>
    </div>
  );
}

export function FeaturedProject({ project, index, headingAs = 'h3' }) {
  const previewRef = useRef();
  const inView = useInViewport(previewRef, true, VIEW_OPTIONS);
  const isHydrated = useHydrated();
  const [modelReady, setModelReady] = useState(false);
  const screen = project.screen;
  const device = project.device === 'phone' ? 'phone' : project.device === 'image' ? 'image' : 'laptop';
  const use3d = Boolean(screen && device !== 'image' && isHydrated && inView && supportsWebGL());
  const number = String(index + 1).padStart(2, '0');
  const href = `/projects/${project.slug}`;

  const flat = screen ? (
    <Image
      className={styles.flat}
      {...imageProps(screen, '(max-width: 1040px) 92vw, 50vw')}
      alt={screen.alt || `${project.title} screenshot`}
    />
  ) : (
    <ScreenMock project={project} />
  );

  return (
    <Reveal as="article" className={styles.project} data-alternate={index % 2 === 1}>
      <div className={styles.details}>
        <p className={styles.meta}>
          <span className={styles.index}>{number}</span>
          {project.platform}
          {project.year && <span className={styles.year}>{project.year}</span>}
        </p>
        <Heading level={3} as={headingAs} className={styles.title}>
          {project.title}
        </Heading>
        <Text as="p" size="l" className={styles.summary}>
          {project.summary}
        </Text>
        {project.results?.length > 0 && (
          <dl className={styles.results}>
            {project.results.slice(0, 3).map(result => (
              <div key={result.label}>
                <dt>{result.label}</dt>
                <dd>{result.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <Button href={href} iconEnd="arrow-right" iconHoverShift ghost data-track="view_case_study">
          View case study
        </Button>
      </div>

      <div className={styles.preview} ref={previewRef} data-device={device}>
        <div className={styles.glow} aria-hidden />
        {use3d ? (
          <SafeBoundary fallback={flat}>
            {!modelReady && <div className={styles.modelPlaceholder}>{flat}</div>}
            <Suspense fallback={null}>
              <div className={styles.model} data-ready={modelReady}>
                <Model
                  alt={screen.alt || project.title}
                  cameraPosition={{ x: 0, y: 0, z: device === 'phone' ? 11.5 : 8 }}
                  showDelay={300}
                  onLoad={() => setModelReady(true)}
                  show={inView}
                  models={[
                    {
                      ...deviceModels[device],
                      texture: {
                        srcSet: srcSetOf(screen),
                        placeholder: screen.placeholder || screen.srcset?.[0]?.url || screen.url,
                        sizes: device === 'phone' ? '30vw' : '(max-width: 1040px) 80vw, 45vw',
                      },
                    },
                  ]}
                />
              </div>
            </Suspense>
          </SafeBoundary>
        ) : (
          flat
        )}
      </div>
    </Reveal>
  );
}
