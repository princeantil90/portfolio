/** Case-study filters for /work: platform names grouped into a few families. */
const FAMILIES = [
  { id: 'adobe', label: 'Adobe Commerce', test: /adobe|magento|hyv/i },
  { id: 'bigcommerce', label: 'BigCommerce', test: /bigcommerce/i },
  { id: 'shopify', label: 'Shopify', test: /shopify/i },
  { id: 'ai', label: 'AI & tooling', test: /claude|\bai\b|agent/i },
  { id: 'custom', label: 'Headless & custom', test: /./ },
];

/** Family id for a project's platform text; anything unmatched counts as custom. */
export function familyOf(platform = '') {
  return (FAMILIES.find(family => family.test.test(platform)) ?? FAMILIES.at(-1)).id;
}

/** "All" plus every family that has at least one project, in a fixed order, with counts. */
export function filterOptions(projects = []) {
  const counts = new Map();
  for (const project of projects) {
    const id = familyOf(project.platform);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  return [
    { id: 'all', label: 'All', count: projects.length },
    ...FAMILIES.filter(family => counts.has(family.id)).map(({ id, label }) => ({
      id,
      label,
      count: counts.get(id),
    })),
  ];
}

const CATCH_ALL = /^multi-?industry$/i;

/** Unique industries across case studies and client sites, sorted. */
export function industriesOf(site) {
  const names = [...(site.projects ?? []), ...(site.clients ?? [])]
    .map(item => item.industry?.trim())
    .filter(name => name && !CATCH_ALL.test(name));
  return [...new Set(names)].sort((a, b) => a.localeCompare(b));
}
