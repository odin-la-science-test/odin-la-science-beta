import { lazy } from 'react';

import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import type { ModuleDefinition, ModuleSearchResult } from '@/lib/module-registry/types';

import { budgetApi } from './api';

const BudgetPage = lazy(() => import('./page').then((m) => ({ default: m.BudgetPage })));

export const budgetModule: ModuleDefinition = {
  id: 'budget',
  moduleKey: 'budget',
  translationKey: 'budget.title',
  descriptionKey: 'budget.description',
  icon: 'wallet',
  svgIcon: 'budget',
  accentColor: HUGIN_PRIMARY,
  platform: 'lab',
  kind: 'product',
  // Masqué pour refonte (Phase 0) — code et route intacts, réactiver en retirant ce flag.
  hidden: true,
  category: 'organisation',

  route: {
    path: 'lab/budget',
    element: BudgetPage,
    children: [
      {
        path: 'lab/budget/:budgetId',
        element: lazy(() =>
          import('./components/expenses-page').then((m) => ({ default: m.ExpensesPage })),
        ),
      },
    ],
  },

  search: {
    resultTypeKey: 'budget.title',
    resultIcon: 'wallet',
    resultRoute: '/lab/budget',
    search: async (query: string): Promise<ModuleSearchResult[]> => {
      const response = await budgetApi.search(query);
      const results = response.data;
      return results.map((b) => ({
        id: b.id,
        title: b.name,
        subtitle: b.description?.slice(0, 80),
      }));
    },
  },
  // AgDR-LOCAL-0021
  collection: { views: ['table', 'cards'] },
};
