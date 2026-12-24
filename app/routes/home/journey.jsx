import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Section } from '~/components/section';
import { Icon } from '~/components/icon';
import { journeyStops, roadPath } from '~/lib/journey';
import { SectionHeader } from './sections';
import styles from './journey.module.css';

/**
 * Career roadmap. The road is measured from the pins so it bends to any screen or text size;
 * CSS scroll timelines then draw it and move the portrait along it (no scroll listeners).
 * Without JavaScript the stops sit on a plain line; with reduced motion the road is already drawn.
 */
export function Journey({ site, tone }) {
  const stops = useMemo(() => journeyStops(site), [site]);
  const trackRef = useRef();
  const gradientId = useId();
  const [road, setRoad] = useState(null);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => {
      const box = track.getBoundingClientRect();
      const pins = [...track.querySelectorAll('[data-pin]')].map(pin => {
        const rect = pin.getBoundingClientRect();
        return {
          x: Math.round(rect.left - box.left + rect.width / 2),
          y: Math.round(rect.top - box.top + rect.height / 2),
        };
      });
      // Beside the cards the road starts in the middle, right under the title.
      const start = pins.length && getComputedStyle(track).getPropertyValue('--start').trim() === 'center';
      setRoad({ d: roadPath(pins, start ? Math.round(box.width / 2) : undefined), width: Math.round(box.width), height: Math.round(box.height) });
    };
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [stops]);

  if (!stops.length) return null;
  return (
    <Section as="section" id="journey" className={styles.journey} tone={tone} aria-labelledby="journey-title">
      <SectionHeader
        id="journey-title"
        eyebrow="My journey"
        title="The road *so far*"
        intro={`From my first Magento store in ${stops[0].year} to building with AI agents today.`}
        align="center"
      />
      <div className={styles.track} ref={trackRef} data-ready={road ? true : undefined}>
        {road && (
          <>
            <svg className={styles.road} width={road.width} height={road.height} aria-hidden>
              <defs>
                <linearGradient id={gradientId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={road.height}>
                  {[0, 1, 2, 3, 4].map(i => (
                    <stop key={i} offset={i / 4} style={{ stopColor: `var(--road${i})` }} />
                  ))}
                </linearGradient>
              </defs>
              <path className={styles.surface} d={road.d} />
              <path className={styles.drawn} d={road.d} pathLength="1" stroke={`url(#${gradientId})`} />
              <path className={styles.lane} d={road.d} />
            </svg>
            <span className={styles.traveller} style={{ offsetPath: `path("${road.d}")` }} aria-hidden>
              <img src="/portrait/mono-head-192.webp" alt="" width="52" height="52" />
            </span>
          </>
        )}
        <ol className={styles.stops}>
          {stops.map((stop, index) => (
            <li key={`${stop.date}-${stop.title}`} data-side={index % 2 ? 'right' : 'left'} style={{ '--row': index + 1 }} className={styles.stop}>
              <span className={styles.pin} data-pin aria-hidden />
              <div className={styles.card}>
                {/* The full dates repeat the year, so screen readers hear only one of them. */}
                <p className={styles.year} aria-hidden={stop.when ? true : undefined}>
                  {stop.year}
                </p>
                {stop.when && <p className={styles.when}>{stop.when}</p>}
                <h3 className={styles.title}>{stop.title}</h3>
                {stop.place && <p className={styles.place}>{stop.place}</p>}
                {stop.points.length > 0 && (
                  <ul className={styles.points}>
                    {stop.points.map(point => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                )}
                {stop.earned.length > 0 && (
                  <p className={styles.earned}>
                    <Icon icon="award" size={18} />
                    {`${stop.earned.length} certification${stop.earned.length === 1 ? '' : 's'} earned`}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}

Journey.hasContent = site => Boolean(site.experience?.length);
