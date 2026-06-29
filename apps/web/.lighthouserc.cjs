/**
 * Lighthouse CI config — budgets de performance (guide EBSE performance-testing [STANDARD]).
 * SLOs : LCP < 2.5s, INP < 200ms, CLS < 0.1, bundle JS < 200 KB gzipped, TTFB < 800ms.
 */
module.exports = {
  ci: {
    collect: {
      url: [
        process.env.LHCI_URL || 'https://staging.odinlascience.fr/login',
        process.env.LHCI_URL_HOME || 'https://staging.odinlascience.fr/',
      ],
      numberOfRuns: 3,
      settings: {
        chromeFlags: '--no-sandbox --disable-dev-shm-usage',
      },
    },
    assert: {
      assertions: {
        // Hard-block floors (AgDR-0142 §Deviations "Failure mode": Performance +
        // Accessibility are non-negotiable paved-road floors → 'error'). #357: these
        // were all 'warn' (+ the file was CJS-in-an-ESM-package, so lhci never even
        // loaded it, + the job ran continue-on-error) — the gate was triple-dead.
        // Thresholds are the existing web.dev "good" Core Web Vitals values; the
        // job is scheduled (not PR-blocking), so a regression alerts on the nightly
        // run. Ratchet down only if a measured staging baseline cannot meet them.
        'largest-contentful-paint': ['error', { maxNumericValue: 2500 }],
        'cumulative-layout-shift': ['error', { maxNumericValue: 0.1 }],
        'total-blocking-time': ['error', { maxNumericValue: 300 }],
        'categories:accessibility': ['error', { minScore: 0.8 }],
        // Warn-only (AgDR-0142: Best-Practices / SEO / perf-budget hints are advisory).
        'uses-optimized-images': 'warn',
        'render-blocking-resources': 'warn',
        'categories:seo': ['warn', { minScore: 0.7 }],
      },
    },
    upload: {
      target: 'temporary-public-storage',
    },
  },
};
