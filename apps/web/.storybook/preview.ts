import type { Preview } from '@storybook/react-vite';

// Load the app's global stylesheet (Tailwind v4 entry) so stories render with the real
// design tokens / theme, matching production.
import '../src/index.css';

const preview: Preview = {
  parameters: {
    controls: {
      matchers: { color: /(background|color)$/i, date: /Date$/i },
    },
  },
};

export default preview;
