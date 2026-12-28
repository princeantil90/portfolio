/**
 * Daily check for known vulnerabilities in the packages the live site runs on.
 *   node scripts/security-check.mjs      (set GITHUB_TOKEN to avoid GitHub's low anonymous limit)
 *
 * `npm audit` only knows advisories that reached the npm database, which can be days after a fix
 * is out. This reads the advisories each package's maintainers publish on GitHub as well.
 * Exits 1 when something is vulnerable, or when too little could be checked to trust the result.
 */
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import semver from 'semver';

/** "owner/name" for packages hosted on GitHub, else null. */
export function githubRepo(repository) {
  const url = typeof repository === 'string' ? repository : repository?.url;
  if (!url) return null;
  const short = /^(?:github:)?([\w.-]+)\/([\w.-]+)$/.exec(url);
  const full = /github\.com[/:]([\w.-]+)\/([\w.-]+)/.exec(url);
  const match = short || full;
  return match ? `${match[1]}/${match[2].replace(/\.git$/, '')}` : null;
}

/** Advisories write ranges as ">= 11.0.0, <= 11.4.0"; null when the text is not a usable range. */
export function parseRange(text) {
  return semver.validRange(String(text || '').replace(/,/g, ' '));
}

/**
 * True when this version already has the fix. Some advisories give a range with no upper end, so the
 * fixed versions ("1.20.6; 2.3.0") are compared as well, within the same major version only.
 */
export function hasFix(version, fixedVersions) {
  return String(fixedVersions || '')
    .split(/[;,\s]+/)
    .map(text => semver.coerce(text))
    .some(fixed => fixed && fixed.major === semver.major(version) && semver.gte(version, fixed));
}

/** Published advisories that cover this exact version, plus the ones whose range can't be read. */
export function matchAdvisories({ name, version }, advisories) {
  const affected = [];
  const unreadable = [];
  for (const advisory of advisories) {
    if (advisory.withdrawn_at) continue;
    for (const entry of advisory.vulnerabilities || []) {
      if (entry.package?.ecosystem !== 'npm' || entry.package?.name !== name) continue;
      if (hasFix(version, entry.patched_versions)) continue;
      const range = parseRange(entry.vulnerable_version_range);
      const found = { name, version, id: advisory.ghsa_id, severity: advisory.severity, summary: advisory.summary, fixed: entry.patched_versions || 'none yet' };
      if (!range) unreadable.push(found);
      else if (semver.satisfies(version, range, { includePrerelease: true })) affected.push(found);
    }
  }
  return { affected, unreadable };
}

/** Every package (all installed versions) that is not only a development tool. */
export function productionPackages(lock) {
  const found = new Map();
  for (const [path, entry] of Object.entries(lock.packages)) {
    if (!path || entry.dev || entry.link || !entry.version) continue;
    const name = entry.name || path.split('node_modules/').pop();
    found.set(`${name}@${entry.version}`, { name, version: entry.version, path });
  }
  return [...found.values()];
}

async function fetchAdvisories(repo) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'security-check' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const response = await fetch(`https://api.github.com/repos/${repo}/security-advisories?state=published&per_page=100`, {
    headers,
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status === 404) return []; // renamed or removed repository: nothing published there
  if (!response.ok) throw new Error(`${repo}: GitHub answered ${response.status}`);
  return response.json();
}

async function main() {
  const lock = JSON.parse(await readFile('package-lock.json', 'utf8'));
  const byRepo = new Map();
  let skipped = 0;
  for (const item of productionPackages(lock)) {
    const manifest = await readFile(`${item.path}/package.json`, 'utf8').then(JSON.parse, () => null);
    const repo = githubRepo(manifest?.repository);
    if (!repo) skipped++;
    else byRepo.set(repo, [...(byRepo.get(repo) || []), item]);
  }

  const affected = [];
  const unreadable = [];
  const failures = [];
  const queue = [...byRepo];
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [repo, items] = next;
      try {
        const advisories = await fetchAdvisories(repo);
        for (const item of items) {
          const result = matchAdvisories(item, advisories);
          affected.push(...result.affected);
          unreadable.push(...result.unreadable);
        }
      } catch (error) {
        failures.push(error.message);
      }
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));

  const line = f => `${f.severity}: ${f.name}@${f.version} ${f.id} ${f.summary} (fixed in: ${f.fixed})`;
  for (const item of affected) console.error(`VULNERABLE ${line(item)}`);
  for (const item of unreadable) console.warn(`CHECK BY HAND ${line(item)}`);
  for (const message of failures) console.warn(`NOT CHECKED ${message}`);
  console.log(`${byRepo.size} repositories checked, ${skipped} packages without a GitHub repository, ${affected.length} vulnerable.`);
  if (affected.length || !byRepo.size || failures.length > byRepo.size * 0.1) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
