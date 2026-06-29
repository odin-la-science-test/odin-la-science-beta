/**
 * k6 spike test — pic soudain massif pour vérifier la résilience.
 * Simule un email marketing ou un événement viral : montée en 5s, tenu 30s, retour.
 * Question clé : le système récupère-t-il seul après le pic ?
 * Durée : ~2 min. À lancer en pré-release ou hebdomadairement.
 */
import { check, sleep } from 'k6';
import http from 'k6/http';

export const options = {
  stages: [
    { duration: '10s', target: 2 },   // baseline
    { duration: '5s', target: 50 },   // spike soudain (5× la charge)
    { duration: '30s', target: 50 },  // maintien du pic
    { duration: '5s', target: 2 },    // retour brutal
    { duration: '30s', target: 2 },   // période de récupération observée
    { duration: '10s', target: 0 },
  ],
  thresholds: {
    http_req_failed: ['rate<0.1'],
    // En spike on n'impose pas de SLO de latence — on observe la dégradation
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:8081';

export default function () {
  const res = http.get(`${BASE_URL}/api/v1/bacteria`);
  check(res, {
    'répond (pas de crash 5xx massif)': (r) => r.status < 500 || r.status === 503,
  });
  sleep(0.2);
}
