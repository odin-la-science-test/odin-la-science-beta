// MSW server for Vitest (Node.js)
// Doc: https://mswjs.io/docs/integrations/node
import { setupServer } from 'msw/node';

import { handlers } from './handlers';

export const server = setupServer(...handlers);
