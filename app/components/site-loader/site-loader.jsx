import { INTRO_LEAVE, INTRO_LONGEST, INTRO_SHORTEST } from './intro';
import styles from './site-loader.module.css';

// The letters of public/favicon.svg, one path each. After a change to the logo, copy them again.
const P =
  'M-76 -205Q-89 -205 -89 -194Q-89 -184 -73 -182L-59 -180Q-39 -177 -29.5 -168.5Q-20 -160 -15 -138L118 436Q120 444 115.5 448.5Q111 453 103 448Q93 443 84 437.5Q75 432 66 426Q57 420 51 422.5Q45 425 45 432Q45 439 55 446Q83 465 113 479Q130 487 134 505L147 562Q152 583 173 583L191 583Q203 583 209 576Q215 569 212 556L205 527Q202 510 218 513Q241 516 262 516Q336 516 383 474Q430 432 430 345Q430 277 405 213.5Q380 150 339 100Q298 50 249 20.5Q200 -9 151 -9Q124 -9 100 2Q85 9 82 -6L52 -138Q47 -160 52.5 -167Q58 -174 77 -177L103 -181Q121 -184 121 -193Q121 -205 104 -205ZM110 115Q92 16 153 16Q188 16 224 45.5Q260 75 291 124.5Q322 174 341 236Q360 298 360 363Q360 430 331 459.5Q302 489 246 489Q196 489 189 455Z';
const A =
  'M539 -9Q503 -9 483 22Q463 53 463 113Q463 170 479 227.5Q495 285 523 337Q551 389 586.5 429Q622 469 661.5 492.5Q701 516 740 516Q759 516 776 508.5Q793 501 804 485Q810 476 816 476Q822 476 828 485Q839 501 846 505.5Q853 510 859 510Q872 510 869 496L780 113Q765 48 800 48Q823 48 841.5 79Q860 110 879 175Q882 186 892 186Q899 186 901 180Q903 174 901 166Q882 72 850 31.5Q818 -9 773 -9Q734 -9 717.5 24Q701 57 714 114L727 169Q729 176 724.5 177Q720 178 717 172Q662 71 619.5 31Q577 -9 539 -9ZM564 42Q588 42 617 71Q646 100 674.5 146Q703 192 727 245Q751 298 765.5 347Q780 396 780 430Q780 491 737 491Q711 491 682 467.5Q653 444 626.5 404Q600 364 578.5 313.5Q557 263 544 208.5Q531 154 531 102Q531 67 539.5 54.5Q548 42 564 42Z';

/**
 * Runs before the first paint. Without scripts or with reduced motion there is no loader. The page
 * is under it from the start and loads as fast as without it. It opens when the first screen has
 * its typefaces and pictures, and stops waiting for them two seconds after the click.
 * <html data-intro> is "" while it stands and "out" while it opens.
 */
export const siteLoaderScript = `(function(){
  var root = document.documentElement;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var from = performance.now();
  var over = false;
  function leave() {
    if (over) return;
    over = true;
    root.dataset.intro = 'out';
    setTimeout(function () { delete root.dataset.intro; }, ${INTRO_LEAVE});
  }
  root.dataset.intro = '';
  setTimeout(leave, Math.max(${INTRO_SHORTEST}, ${INTRO_LONGEST} - from));
  addEventListener('DOMContentLoaded', function () {
    var pictures = Array.from(document.images)
      .filter(function (image) { return image.loading !== 'lazy'; })
      .map(function (image) { return image.decode().catch(function () {}); });
    Promise.all([document.fonts.ready].concat(pictures)).then(function () {
      setTimeout(leave, Math.max(0, ${INTRO_SHORTEST} - performance.now() + from));
    });
  });
})();`;

/**
 * The "pa" seal lands, the name slides out from behind it, then the seal becomes a round window
 * that opens onto the page. Colours follow the visitor's theme.
 */
export function SiteLoader({ name }) {
  const [first, ...rest] = (name || 'Prince Antil').split(' ');

  return (
    <div className={styles.loader} data-site-loader aria-hidden>
      <i className={styles.cover} />
      <div className={styles.scene}>
        {/* The words are drawn by CSS, so the page's own text starts with its content. */}
        <span className={styles.word}>
          <b data-word={first} />
        </span>
        <span className={styles.seal}>
          <svg viewBox="0 0 64 64" focusable="false">
            <defs>
              <clipPath id="site-loader-seal">
                <circle cx="32" cy="32" r="32" />
              </clipPath>
            </defs>
            <circle cx="32" cy="32" r="32" />
            <g clipPath="url(#site-loader-seal)">
              {[P, A].map(letter => (
                <g key={letter} className={styles.letter}>
                  <path
                    d={letter}
                    transform="translate(32 33) scale(0.03431 -0.03431) translate(-406.5 -189)"
                  />
                </g>
              ))}
            </g>
          </svg>
        </span>
        <span className={styles.word}>
          <b data-word={rest.join(' ')} />
        </span>
      </div>
    </div>
  );
}
