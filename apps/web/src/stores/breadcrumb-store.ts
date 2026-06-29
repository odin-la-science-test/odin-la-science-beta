import { create } from 'zustand';

/**
 * Store for dynamic breadcrumb labels.
 * Pages with dynamic segments (e.g., /lab/organization/:id) register
 * a label for their path so breadcrumbs show a meaningful name instead of an ID.
 *
 * A path may optionally register a distinct navigation `href` when the breadcrumb
 * crumb's URL segment is NOT itself a routable page (e.g. a drill-down's parent
 * `/lab/cell-culture/:id` has no detail route — only the list `?selected=:id`),
 * so the link points at a real surface instead of a 404.
 */
interface BreadcrumbState {
  labels: Record<string, string>;
  hrefs: Record<string, string>;
  setLabel: (path: string, label: string, href?: string) => void;
  removeLabel: (path: string) => void;
  getLabel: (path: string) => string | undefined;
}

export const useBreadcrumbStore = create<BreadcrumbState>()((set, get) => ({
  labels: {},
  hrefs: {},
  setLabel: (path, label, href) =>
    set((s) => ({
      labels: { ...s.labels, [path]: label },
      hrefs: href ? { ...s.hrefs, [path]: href } : s.hrefs,
    })),
  removeLabel: (path) =>
    set((s) => {
      const { [path]: _, ...restLabels } = s.labels;
      const { [path]: __, ...restHrefs } = s.hrefs;
      return { labels: restLabels, hrefs: restHrefs };
    }),
  getLabel: (path) => get().labels[path],
}));
