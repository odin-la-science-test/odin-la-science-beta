/// <reference types="vite/client" />
/// <reference types="vite-plugin-svgr/client" />

// Typed env vars (overrides vite/client's `[key: string]: any` index signature for our VITE_*).
interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  readonly VITE_APP_VERSION: string;
  readonly VITE_CONTACT_EMAIL: string;
  readonly VITE_SENTRY_DSN: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

// CSS-only side-effect package (AgDR-0040 self-hosted Inter) — no type
// declarations shipped, declared here for the side-effect import in main.tsx.
declare module '@fontsource-variable/inter';
