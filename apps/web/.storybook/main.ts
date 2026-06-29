import type { StorybookConfig } from '@storybook/react-vite';

// Storybook v10 UI component catalog (AgDR-0116). Uses the project's own Vite config
// (Tailwind v4 plugin + svgr + React) via @storybook/react-vite, so stories render with
// the real build pipeline. Stories are colocated next to their components (*.stories.tsx).
const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)'],
  // @storybook/addon-vitest runs the stories as Vitest browser-mode tests
  // (AgDR-0117 component VRT layer); config lives in vitest.storybook.config.ts.
  addons: ['@storybook/addon-vitest'],
  framework: { name: '@storybook/react-vite', options: {} },
  typescript: { reactDocgen: 'react-docgen-typescript' },
};

export default config;
