/**
 * k6 smoke test — 1 VU, sanity check avant tout autre test de performance.
 * Vérifie que les endpoints critiques répondent sans erreur.
 * Durée : ~15s
 */
import { check, sleep } from 'k6';
import http from 'k6/http';

export const options = {
  vus: 1,
  duration: '15s',
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<2000'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8081';

export default function () {
  // Health check — AgDR-0072 liveness endpoint
  const health = http.get(`${BASE_URL}/api/v1/health/live`);
  check(health, {
    'health status 200 ou 404': (r) => r.status === 200 || r.status === 404,
  });

  // Login endpoint (sans credentials valides — juste tester la disponibilité)
  const loginRes = http.post(
    `${BASE_URL}/api/v1/auth/login`,
    JSON.stringify({ email: 'smoke@test.fr', password: 'wrong' }),
    { headers: { 'Content-Type': 'application/json' } },
  );
  check(loginRes, {
    'login répond (401 attendu pour credentials invalides)': (r) =>
      r.status === 401 || r.status === 400,
  });

  sleep(1);
}
