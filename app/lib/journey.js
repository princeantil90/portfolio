import { formatMonth } from '~/utils/date';

/**
 * Career stops for the homepage roadmap, oldest first, built from the CMS: every job,
 * the company's founding year, and today. Dated certifications sit on the job they were earned in.
 */
export function journeyStops(site) {
  const jobs = [...(site.experience ?? [])]
    .filter(job => job.start)
    .sort((a, b) => a.start.localeCompare(b.start));
  if (!jobs.length) return [];

  const earned = new Map(jobs.map(job => [job, []]));
  const certs = (site.certifications ?? []).filter(cert => cert.issued);
  for (const cert of [...certs].sort((a, b) => a.issued.localeCompare(b.issued))) {
    const job = jobs.findLast(item => item.start <= cert.issued) ?? jobs[0];
    earned.get(job).push(cert.title);
  }

  const stops = jobs.map(job => ({
    date: job.start,
    year: job.start.slice(0, 4),
    when: `${formatMonth(job.start)} – ${job.end ? formatMonth(job.end) : 'Present'}`,
    title: job.title,
    place: [job.company, job.location].filter(Boolean).join(' · '),
    points: (job.highlights ?? []).slice(0, 2),
    earned: earned.get(job),
  }));

  const { company, identity } = site;
  if (company?.name && company.founded) {
    stops.push({
      date: String(company.founded),
      year: String(company.founded).slice(0, 4),
      title: `Founded ${company.name}`,
      place: company.tagline,
      points: [],
      earned: [],
    });
  }
  stops.sort((a, b) => a.date.localeCompare(b.date));

  if (identity?.availability) {
    stops.push({
      date: 'now',
      year: 'Now',
      title: identity.availability,
      place: identity.location,
      points: [],
      earned: [],
    });
  }
  return stops;
}

/**
 * SVG path of a road that starts at the top edge and curves through each pin ({ x, y } in px).
 * It starts above the first pin, or at `startX` when given.
 */
export function roadPath(pins, startX) {
  if (!pins.length) return '';
  const [first] = pins;
  return pins.slice(1).reduce(
    ({ d, from }, to) => {
      const middle = Math.round((from.y + to.y) / 2);
      return { d: `${d} C${from.x} ${middle} ${to.x} ${middle} ${to.x} ${to.y}`, from: to };
    },
    {
      d:
        startX === undefined
          ? `M${first.x} 0 L${first.x} ${first.y}`
          : `M${startX} 0 C${startX} ${Math.round(first.y / 2)} ${first.x} ${Math.round(first.y / 2)} ${first.x} ${first.y}`,
      from: first,
    }
  ).d;
}
