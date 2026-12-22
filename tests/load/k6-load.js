// WebLaunch k6 load profiles for princeantil.com. Run ONLY against a local build or an approved
// staging host (see tests/load/README.md):
//   k6 run -e BASE_URL=http://localhost:8790 -e PROFILE=load tests/load/k6-load.js
// PROFILE: smoke | load | stress | spike | breakpoint. Durations are short on purpose (lab runs).
import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Rate } from 'k6/metrics';

const BASE = __ENV.BASE_URL;
if (!BASE) throw new Error('BASE_URL is required');
if (/princeantil\.com/.test(BASE) && __ENV.I_HAVE_APPROVAL !== 'yes') {
  throw new Error('Production load tests need explicit approval (set I_HAVE_APPROVAL=yes only then)');
}
const PEAK = Number(__ENV.PEAK_VUS || 50); // ~15 concurrent at a LinkedIn spike x 3 safety factor
const errors = new Rate('weblaunch_errors');

const profiles = {
  smoke: { executor: 'constant-vus', vus: 2, duration: '30s' },
  load: { executor: 'ramping-vus', stages: [{ duration: '30s', target: PEAK }, { duration: '2m', target: PEAK }, { duration: '15s', target: 0 }] },
  stress: { executor: 'ramping-vus', stages: [{ duration: '30s', target: PEAK }, { duration: '1m', target: PEAK * 2 }, { duration: '1m', target: PEAK * 3 }, { duration: '15s', target: 0 }] },
  spike: { executor: 'ramping-vus', stages: [{ duration: '15s', target: PEAK / 10 }, { duration: '10s', target: PEAK * 5 }, { duration: '1m', target: PEAK * 5 }, { duration: '10s', target: PEAK / 10 }, { duration: '1m', target: PEAK / 10 }] },
  breakpoint: { executor: 'ramping-arrival-rate', startRate: 10, timeUnit: '1s', preAllocatedVUs: 100, maxVUs: 2000, stages: [{ duration: '4m', target: 1500 }] },
};
const profile = __ENV.PROFILE || 'smoke';

export const options = {
  scenarios: { main: profiles[profile] },
  thresholds: {
    http_req_failed: [{ threshold: 'rate<0.01', abortOnFail: profile === 'breakpoint', delayAbortEval: '10s' }],
    'http_req_duration{type:page}': [{ threshold: 'p(95)<1000', abortOnFail: profile === 'breakpoint', delayAbortEval: '10s' }],
    'http_req_duration{type:asset}': ['p(95)<500'],
    weblaunch_errors: ['rate<0.01'],
  },
  summaryTrendStats: ['avg', 'med', 'p(90)', 'p(95)', 'p(99)', 'max'],
};

// Real traffic mix: home and project pages dominate; articles from LinkedIn; contact page views.
const JOURNEYS = [
  [0.4, ['/', '/work', '/projects/nikarch-architecture-studio']],
  [0.3, ['/insights/agentic-ai-ecommerce-where-it-pays-off', '/insights']],
  [0.2, ['/services', '/about']],
  [0.1, ['/ai-readiness', '/contact']],
];

function pick() {
  let r = Math.random();
  for (const [w, pages] of JOURNEYS) if ((r -= w) <= 0) return pages;
  return JOURNEYS[0][1];
}

export default function () {
  const think = profile === 'breakpoint' ? 0 : 1;
  group('browse', () => {
    for (const p of pick()) {
      const r = http.get(`${BASE}${p}`, { tags: { type: 'page', name: p } });
      errors.add(!check(r, { 'page 200': x => x.status === 200 }));
      // One hashed asset per page, as a browser on a cold cache would fetch.
      const css = /href="(\/assets\/root-[^"]+\.css)"/.exec(r.body || '');
      if (css) http.get(`${BASE}${css[1]}`, { tags: { type: 'asset', name: 'root.css' } });
      sleep(think * (Math.random() * 2 + 1));
    }
  });
}

export function handleSummary(data) {
  const m = data.metrics;
  const v = (k, s) => (m[k] && m[k].values[s] !== undefined ? m[k].values[s].toFixed(2) : 'n/a');
  const line = `[${profile}] reqs=${v('http_reqs', 'count')} rps=${v('http_reqs', 'rate')} fail=${v('http_req_failed', 'rate')} page_p95=${v('http_req_duration{type:page}', 'p(95)')}ms page_p99=${v('http_req_duration{type:page}', 'p(99)')}ms vus_max=${v('vus_max', 'max')}\n`;
  return { [`.weblaunch/evidence/load-test/${profile}-summary.json`]: JSON.stringify(data, null, 2), stdout: line };
}
