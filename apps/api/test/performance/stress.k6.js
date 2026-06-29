/**
 * k6 stress test — dépasse la charge normale de 100% pour trouver le point de saturation.
 * Exécuter uniquement après average-load.k6.js (nécessite une baseline valide).
 * Durée : ~5 min. À lancer en pré-release ou hebdomadairement, pas sur chaque PR.
 */
import { check, sleep } from 'k6';
import http from 'k6/http';

export const options = {
  stages: [
    { duration: '30s', target: 10 },  // baseline (charge normale)
    { duration: '60s', target: 20 },  // montée à 2× la charge normale
    { duration: '60s', target: 30 },  // montée à 3× pour trouver la limite
    { duration: '30s', target: 10 },  // retour à la normale — récupération
    { duration: '30s', target: 0 },   // ramp-down
  ],
  thresholds: {
    // En stress, on tolère des latences plus élevées mais pas d'erreurs massives
    http_req_failed: ['rate<0.05'],
    http_req_duration: ['p(95)<2000'],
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
  const bacteriaRes = http.get(`${BASE_URL}/api/v1/bacteria`, { headers: headers() });
  check(bacteriaRes, {
    'bacteria status OK': (r) => r.status === 200 || r.status === 429,
  });

  sleep(0.3);
}
