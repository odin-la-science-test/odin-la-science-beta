/* global __ENV -- k6 runtime global, see https://grafana.com/docs/k6/latest/using-k6/k6-options/reference/ */
// Canonical k6 smoke test — AgDR-0143 (k6 as load testing tool with smoke in
// CI and full on-demand). The smoke variant runs on every PR via the CI
// workflow; it's intentionally small (≤60s, 1-2 VUs per AgDR-0143 §Decision
// point 3) so it catches catastrophic regressions without burning CI minutes.
// Full load profiles
// live alongside as soak.js / stress.js / spike.js, gated to scheduled or
// manual runs.
import { check, sleep } from 'k6';
import http from 'k6/http';

export const options = {
  vus: 2,
  duration: '1m',
  thresholds: {
    http_req_failed: ['rate<0.01'], // <1% error rate
    http_req_duration: ['p(95)<500'], // 95% under 500ms (smoke target — soak is stricter)
  },
};

// eslint-disable-next-line sonarjs/no-clear-text-protocols -- internal Docker Compose service hostname; consumer-side override via __ENV.BASE_URL for HTTPS endpoints
const BASE_URL = __ENV.BASE_URL ?? 'http://api:3000'; // agdr-skip-url-check

export default function () {
  const live = http.get(`${BASE_URL}/health/live`);
  check(live, { 'health live → 200': (r) => r.status === 200 });

  const ready = http.get(`${BASE_URL}/health/ready`);
  check(ready, { 'health ready → 200': (r) => r.status === 200 });

  sleep(1);
}
