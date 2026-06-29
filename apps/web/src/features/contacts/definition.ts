import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type {
  ContextualTip,
  ModuleDefinition,
  ModuleSearchResult,
} from '@/lib/module-registry/types';

import { contactsApi } from './api';

const ContactsPage = lazy(() => import('./page').then((m) => ({ default: m.ContactsPage })));

export const contactsModule: ModuleDefinition = {
  id: 'contacts',
  moduleKey: 'contact',
  translationKey: 'contacts.title',
  descriptionKey: 'contacts.description',
  icon: 'contact-round',
  svgIcon: 'contact',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  category: 'communication',

  route: {
    path: 'lab/contacts',
    element: ContactsPage,
  },

  search: {
    resultTypeKey: 'contacts.title',
    resultIcon: 'contact-round',
    resultRoute: '/lab/contacts',
    search: async (query: string): Promise<ModuleSearchResult[]> => {
      const response = await contactsApi.search(query);
      const results = response.data;
      return results.map((c) => ({
        id: c.id,
        title: `${c.firstName} ${c.lastName}`,
        subtitle: c.organization ?? c.email ?? undefined,
      }));
    },
  },

  tips: [
    {
      id: 'contacts-try-cards',
      element: '[data-tour="module-content"]',
      descriptionKey: 'contacts.tips.tryCards.description',
      side: 'bottom',
      condition: () => {
        // Show only if: user has many contacts visible AND is still in table mode
        const rows = document.querySelectorAll('[data-tour="collection-table"] tbody tr');
        const isTableMode = !document.querySelector('[data-tour="card-grid"]');
        return rows.length > 5 && isTableMode;
      },
    },
  ] satisfies ContextualTip[],

  // AgDR-LOCAL-0021 pilot — declared collection capability (governance declaration;
  // the live read is the page factory config). View persistence wiring is in page.tsx.
  collection: { views: ['table', 'cards'] },
};
