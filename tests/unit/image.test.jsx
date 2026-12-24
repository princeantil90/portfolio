import { renderToString } from 'react-dom/server';
import { createRoutesStub } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Image } from '~/components/image';
import { NavToggle } from '~/layouts/navbar/nav-toggle';

describe('server-rendered markup', () => {
  it('eager images carry src and srcset in the HTML, so they load before JavaScript runs', () => {
    const html = renderToString(
      <Image src="/a-1440.webp" srcSet="/a-720.webp 720w, /a-1440.webp 1440w" width={1440} height={900} alt="A" loading="eager" />
    );
    expect(html).toMatch(/<img[^>]*class="[^"]*element[^"]*"[^>]*src="\/a-1440\.webp"/);
    expect(html).toMatch(/srcSet="\/a-720\.webp 720w/i);
  });

  it('other images use native lazy loading, still with a valid src in the HTML', () => {
    const html = renderToString(<Image src="/b.webp" width={10} height={10} alt="B" />);
    expect(html).toMatch(/<img[^>]*element[^>]*src="\/b\.webp"/);
    expect(html).toMatch(/<img[^>]*element[^>]*loading="lazy"/);
  });

  it('the menu button contains only phrasing content (no <div> inside its <span>)', () => {
    const Stub = createRoutesStub([{ path: '/', Component: () => <NavToggle onClick={() => {}} menuOpen={false} /> }]);
    const html = renderToString(<Stub initialEntries={['/']} />);
    expect(html).toContain('aria-label="Menu"');
    expect(html).not.toMatch(/<span[^>]*><div/);
  });
});
