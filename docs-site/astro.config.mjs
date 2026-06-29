// @ts-check
import react from '@astrojs/react';
import starlight from '@astrojs/starlight';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

// OLS external customer-facing product docs — Astro Starlight + Pagefind (search,
// built-in) + Tailwind v4 + React islands, per AgDR-0145. Information architecture
// is hybrid feature-grouped (Getting Started / Guides / API Reference / Concepts),
// the B2B-SaaS-leader pattern the AgDR mandates over the Starlight/Diataxis default
// (Diataxis stays internal-only per AgDR-0144). i18n uses the `root` locale for
// English (served at /, content under src/content/docs/) and `fr` (served at /fr/);
// only English is authored for now — Starlight serves fallback content + a
// translation notice for unwritten French pages.
// Served as static files behind Caddy (AgDR-0103); built in CI (AgDR-0107).
export default defineConfig({
  site: 'https://docs.odinlascience.fr',
  integrations: [
    starlight({
      title: 'OLS Product Docs',
      description: 'Documentation for the OLS platform — guides, concepts, and API reference.',
      locales: {
        root: { label: 'English', lang: 'en' },
        fr: { label: 'Français', lang: 'fr' },
      },
      social: [
        {
          icon: 'gitlab',
          label: 'Forgejo',
          href: 'https://forgejo.odinlascience.fr/Odin-La-Science/OLS',
        },
      ],
      sidebar: [
        {
          label: 'Getting Started',
          items: [{ autogenerate: { directory: 'getting-started' } }],
        },
        {
          label: 'Guides',
          items: [{ autogenerate: { directory: 'guides' } }],
        },
        { label: 'API Reference', slug: 'api-reference' },
        {
          label: 'Concepts',
          items: [{ autogenerate: { directory: 'concepts' } }],
        },
      ],
      customCss: ['./src/styles/global.css'],
    }),
    react(),
  ],
  vite: { plugins: [tailwindcss()] },
});
