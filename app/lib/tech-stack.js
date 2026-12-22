import { BRAND_ICONS } from '~/routes/home/brand-icons';

/** Near-black marks (Next.js, GitHub…) take the text colour so they stay visible on dark. */
export const isInk = hex => Math.max(...[1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))) < 70;

/** Tech names (as typed in WordPress) that have a logo, matched by their start. */
const MATCHERS = [
  [/^next\.?js/i, 'nextdotjs'],
  [/^typescript/i, 'typescript'],
  [/^contentful/i, 'contentful'],
  [/^github/i, 'github'],
  [/^pwa/i, 'pwa'],
  [/^graphql/i, 'graphql'],
  [/^cloudflare/i, 'cloudflare'],
  [/^bigcommerce/i, 'bigcommerce'],
  [/^shopify/i, 'shopify'],
  [/^claude/i, 'claude'],
  [/^anthropic/i, 'anthropic'],
  [/^(mcp|model context protocol)/i, 'mcp'],
  [/^react/i, 'react'],
  [/^node/i, 'nodejs'],
  [/^mongo/i, 'mongodb'],
  [/^express/i, 'express'],
  [/^sanity/i, 'sanity'],
  [/^tailwind/i, 'tailwindcss'],
];

/** Pairs each tech name with its logo, or null when there is no logo (it shows as text). */
export function stackOf(tech = []) {
  return tech.map(name => {
    const match = MATCHERS.find(([pattern]) => pattern.test(name.trim()));
    const slug = match?.[1];
    return { name, icon: slug && BRAND_ICONS[slug] ? { slug, ...BRAND_ICONS[slug] } : null };
  });
}
