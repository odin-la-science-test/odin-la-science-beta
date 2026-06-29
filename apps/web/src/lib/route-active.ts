/**
 * Whether `currentPath` is the given `path` or one of its descendants.
 *
 * Single source of truth — sidebars, menus and the status bar must NOT
 * re-implement this inline. The trailing-slash check is load-bearing: it stops
 * `/lab` from matching `/laboratory` while still matching `/lab/equipment`.
 */
export function isRouteActive(currentPath: string, path: string): boolean {
  return currentPath === path || currentPath.startsWith(`${path}/`);
}
