import { beforeEach, describe, expect, it } from 'vitest';

import { useTabsStore } from './tabs-store';
import type { Tab } from './tabs-types';
import { MAX_CLOSED_HISTORY } from './tabs-types';

// AgDR-0111 coverage: the tabs store is the desktop tab system (open/close,
// pin, group, navigate, restore). Self-contained (zustand + persist over the
// mocked localStorage); tests drive the actions via getState() and assert the
// resulting state, resetting the singleton before each test.

const s = () => useTabsStore.getState();
const make = (path: string, over: Partial<Omit<Tab, 'id'>> = {}): Omit<Tab, 'id'> => ({
  path,
  title: path,
  icon: 'file',
  ...over,
});

beforeEach(() => {
  useTabsStore.setState({
    tabs: [],
    activeTabId: null,
    lastActiveTabId: null,
    closedTabs: [],
    groups: [],
  });
});

describe('addTab', () => {
  it('adds a new tab, activates it, and returns its id', () => {
    const id = s().addTab(make('/lab/notes'));
    expect(s().tabs).toHaveLength(1);
    expect(s().activeTabId).toBe(id);
    expect(s().tabs[0]!.id).toBe(id);
  });

  it('activates the existing tab (no duplicate) when the path is already open', () => {
    const first = s().addTab(make('/lab/notes'));
    s().addTab(make('/lab/other'));
    const again = s().addTab(make('/lab/notes'));
    expect(again).toBe(first);
    expect(s().tabs).toHaveLength(2);
    expect(s().activeTabId).toBe(first);
  });

  it('is a no-op activation when re-adding the already-active path', () => {
    const id = s().addTab(make('/lab/notes'));
    const before = s().lastActiveTabId;
    expect(s().addTab(make('/lab/notes'))).toBe(id);
    expect(s().lastActiveTabId).toBe(before);
  });
});

describe('removeTab', () => {
  it('removes the tab and pushes it to closedTabs', () => {
    const a = s().addTab(make('/a'));
    s().addTab(make('/b'));
    s().removeTab(a);
    expect(s().tabs.some((t) => t.id === a)).toBe(false);
    expect(s().closedTabs[0]!.path).toBe('/a');
  });

  it('prefers the last-active tab when the active tab is closed', () => {
    const a = s().addTab(make('/a')); // active a, lastActive null
    const b = s().addTab(make('/b')); // active b, lastActive a
    s().removeTab(b); // closing active → fall back to lastActive a
    expect(s().activeTabId).toBe(a);
    expect(s().lastActiveTabId).toBeNull();
  });

  it('refuses to remove a pinned tab', () => {
    const a = s().addTab(make('/a'));
    s().pinTab(a);
    s().removeTab(a);
    expect(s().tabs.some((t) => t.id === a)).toBe(true);
  });

  it('ignores an unknown id', () => {
    s().addTab(make('/a'));
    s().removeTab('nope');
    expect(s().tabs).toHaveLength(1);
  });
});

describe('setActiveTab / updateTab / reorderTabs', () => {
  it('setActiveTab switches active and records the previous as last-active', () => {
    const a = s().addTab(make('/a'));
    const b = s().addTab(make('/b'));
    s().setActiveTab(a);
    expect(s().activeTabId).toBe(a);
    expect(s().lastActiveTabId).toBe(b);
    // unknown id is ignored
    s().setActiveTab('nope');
    expect(s().activeTabId).toBe(a);
  });

  it('updateTab merges partial fields', () => {
    const a = s().addTab(make('/a'));
    s().updateTab(a, { title: 'Renamed', scrollPosition: 42 });
    const tab = s().tabs.find((t) => t.id === a)!;
    expect(tab.title).toBe('Renamed');
    expect(tab.scrollPosition).toBe(42);
  });

  it('reorderTabs moves a tab from one index to another', () => {
    s().addTab(make('/a'));
    s().addTab(make('/b'));
    s().addTab(make('/c'));
    s().reorderTabs(0, 2); // a → end
    expect(s().tabs.map((t) => t.path)).toEqual(['/b', '/c', '/a']);
  });
});

describe('pinning', () => {
  it('pinTab marks pinned and floats it before unpinned tabs', () => {
    s().addTab(make('/a'));
    const b = s().addTab(make('/b'));
    s().addTab(make('/c'));
    s().pinTab(b);
    expect(s().tabs[0]!.id).toBe(b);
    expect(s().tabs[0]!.pinned).toBe(true);
  });

  it('togglePinTab flips state both ways', () => {
    const a = s().addTab(make('/a'));
    s().togglePinTab(a);
    expect(s().tabs.find((t) => t.id === a)!.pinned).toBe(true);
    s().togglePinTab(a);
    expect(s().tabs.find((t) => t.id === a)!.pinned).toBe(false);
  });
});

describe('tab groups', () => {
  it('creates, renames, recolors and removes a group (ungrouping its tabs)', () => {
    const tab = s().addTab(make('/a'));
    const gid = s().createGroup('Research', 'blue');
    expect(s().groups).toHaveLength(1);

    s().assignTabToGroup(tab, gid);
    expect(s().tabs.find((t) => t.id === tab)!.groupId).toBe(gid);

    s().renameGroup(gid, 'Renamed');
    s().recolorGroup(gid, 'red');
    const g = s().groups[0]!;
    expect(g.label).toBe('Renamed');
    expect(g.color).toBe('red');

    s().removeGroup(gid);
    expect(s().groups).toHaveLength(0);
    expect(s().tabs.find((t) => t.id === tab)!.groupId).toBeNull();
  });
});

describe('navigation', () => {
  it('goToNextTab / goToPreviousTab wrap around', () => {
    s().addTab(make('/a'));
    s().addTab(make('/b'));
    const c = s().addTab(make('/c')); // active = c (index 2)
    expect(s().activeTabId).toBe(c);
    s().goToNextTab(); // wraps to index 0
    expect(s().tabs[s().tabs.findIndex((t) => t.id === s().activeTabId)]!.path).toBe('/a');
    s().goToPreviousTab(); // back to /c
    expect(s().getActiveTab()!.path).toBe('/c');
  });

  it('goToTab respects bounds; out-of-range is ignored', () => {
    const a = s().addTab(make('/a'));
    s().addTab(make('/b'));
    s().goToTab(0);
    expect(s().activeTabId).toBe(a);
    s().goToTab(99);
    expect(s().activeTabId).toBe(a);
  });

  it('goToLastTab ping-pongs to the previously active tab', () => {
    const a = s().addTab(make('/a'));
    const b = s().addTab(make('/b')); // active b, lastActive a
    s().goToLastTab();
    expect(s().activeTabId).toBe(a);
    expect(s().lastActiveTabId).toBe(b);
  });
});

describe('closed-tab restoration', () => {
  it('restoreLastClosedTab re-opens the most recently closed tab with a fresh id', () => {
    s().addTab(make('/a'));
    const b = s().addTab(make('/b'));
    s().removeTab(b);
    const restored = s().restoreLastClosedTab();
    expect(restored).not.toBeNull();
    expect(restored!.path).toBe('/b');
    expect(restored!.id).not.toBe(b); // fresh id
    expect(s().closedTabs).toHaveLength(0);
  });

  it('returns null when there is nothing to restore', () => {
    expect(s().restoreLastClosedTab()).toBeNull();
  });

  it('clearClosedTabs empties the history', () => {
    const a = s().addTab(make('/a'));
    s().addTab(make('/b'));
    s().removeTab(a);
    expect(s().closedTabs.length).toBeGreaterThan(0);
    s().clearClosedTabs();
    expect(s().closedTabs).toHaveLength(0);
  });

  it('caps closed history at MAX_CLOSED_HISTORY', () => {
    for (let i = 0; i < MAX_CLOSED_HISTORY + 5; i += 1) {
      const id = s().addTab(make(`/p${i}`));
      s().removeTab(id);
    }
    expect(s().closedTabs.length).toBe(MAX_CLOSED_HISTORY);
  });
});

describe('lookup utilities', () => {
  it('getTabByPath / isTabOpen / getActiveTab', () => {
    const a = s().addTab(make('/a'));
    expect(s().getTabByPath('/a')!.id).toBe(a);
    expect(s().getTabByPath('/missing')).toBeUndefined();
    expect(s().isTabOpen('/a')).toBe(true);
    expect(s().isTabOpen('/missing')).toBe(false);
    expect(s().getActiveTab()!.id).toBe(a);
  });
});

describe('bulk close', () => {
  it('closeOtherTabs keeps only the given tab', () => {
    const a = s().addTab(make('/a'));
    s().addTab(make('/b'));
    s().addTab(make('/c'));
    s().closeOtherTabs(a);
    expect(s().tabs).toHaveLength(1);
    expect(s().activeTabId).toBe(a);
  });

  it('closeTabsToRight closes unpinned tabs after the given one', () => {
    s().addTab(make('/a'));
    const b = s().addTab(make('/b'));
    s().addTab(make('/c'));
    s().addTab(make('/d'));
    s().closeTabsToRight(b);
    expect(s().tabs.map((t) => t.path)).toEqual(['/a', '/b']);
  });

  it('closeAllTabs keeps pinned tabs and closes the rest', () => {
    const a = s().addTab(make('/a'));
    s().addTab(make('/b'));
    s().pinTab(a);
    s().closeAllTabs();
    expect(s().tabs.map((t) => t.path)).toEqual(['/a']);
    expect(s().activeTabId).toBe(a);
  });
});
