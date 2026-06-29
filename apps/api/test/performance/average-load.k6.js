/**
 * k6 average-load test — baseline de charge normale.
 * Simule ~10 VUs simultanés pendant 2 minutes (profil réaliste pour un startup).
 * SLOs : P95 < 500ms, taux d'erreurs < 1% (guide EBSE performance-testing).
 *
 * Exécuter APRÈS smoke.k6.js. Ne pas interpréter les résultats sans cette baseline.
 * Auth token requis (passer via env BASE_URL + AUTH_TOKEN).
 */
import { check, sleep } from 'k6';
import http from 'k6/http';

export const options = {
  stages: [
    { duration: '30s', target: 5 },  // ramp-up (15% durée totale)
    { duration: '90s', target: 10 }, // charge stable
    { duration: '20s', target: 0 },  // ramp-down
  ],
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<500', 'p(99)<1000'],
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8081';
const TOKEN = __ENV.AUTH_TOKEN || '';

function headers() {
  return {
    'Content-Type': 'application/json',
    ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
  };
}

export default function () {
  // Endpoint public : bacteriology (read-only, no auth needed)
  const bacteriaRes = http.get(`${BASE_URL}/api/v1/bacteria`, { headers: headers() });
  check(bacteriaRes, {
    'bacteria 200': (r) => r.status === 200,
  });

  sleep(0.5);

  // Endpoint authentifié : contacts
  if (TOKEN) {
    const contactsRes = http.get(`${BASE_URL}/api/v1/contacts/paged?page=0&size=20`, {
      headers: headers(),
    });
    check(contactsRes, {
      'contacts 200': (r) => r.status === 200,
    });
  }

  sleep(0.5);
}
