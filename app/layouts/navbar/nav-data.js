const ICONS = {
  linkedin: 'linkedin',
  github: 'github',
  x: 'x',
  twitter: 'x',
  youtube: 'youtube',
  instagram: 'instagram',
  whatsapp: 'whatsapp',
  google: 'map-pin',
};

/** Map a social profile label from the CMS (e.g. "LinkedIn") to an icon. */
export function socialIcon(label = '') {
  const key = label.toLowerCase().replace(/[^a-z]/g, '');
  return ICONS[key] ?? 'link';
}
