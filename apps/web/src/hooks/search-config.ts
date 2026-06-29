/**
 * Shared search-behaviour constants.
 *
 * Single source of truth for the product rule "search fires at >= N characters".
 * Previously the threshold `2` was inlined as a raw `query.length >= 2` across
 * the CRUD search hooks, the module-crud hook, the user-search hook and the
 * global-search hook — a change for UX consistency had to find them all.
 */
export const MIN_SEARCH_QUERY_LENGTH = 2;
