import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/accent-colors', () => ({
  HUGIN_PRIMARY: 'hsl(160, 65%, 45%)',
}));

import { calendarModule } from './definition';

describe('calendarModule definition', () => {
  it('has the correct module id', () => {
    expect(calendarModule.id).toBe('calendar');
  });

  it('has the required fields', () => {
    expect(calendarModule.moduleKey).toBe('calendar');
    expect(calendarModule.translationKey).toBe('calendar.title');
    expect(calendarModule.icon).toBe('calendar-days');
    expect(calendarModule.platform).toBe('lab');
  });

  it('has a valid route path', () => {
    expect(calendarModule.route.path).toBe('lab/calendar');
    expect(calendarModule.route.element).toBeDefined();
  });

  it('has a search provider', () => {
    expect(calendarModule.search).toBeDefined();
    expect(calendarModule.search?.resultTypeKey).toBe('calendar.searchResultType');
    expect(typeof calendarModule.search?.search).toBe('function');
  });

  it('belongs to the organisation category', () => {
    expect(calendarModule.category).toBe('organisation');
  });
});
