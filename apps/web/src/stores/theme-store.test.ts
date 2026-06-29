import { useThemeStore } from './theme-store';

describe('useThemeStore', () => {
  beforeEach(() => {
    useThemeStore.setState({
      theme: 'dim',
      themePreset: 'odin-dim',
      density: 'normal',
      fontSize: 14,
      intensity: 'subtle',
      _lastDarkMode: 'dim',
      _lastModified: 0,
    });
  });

  it('has a default density of normal', () => {
    expect(useThemeStore.getState().density).toBe('normal');
  });

  it('has a default fontSize of 14', () => {
    expect(useThemeStore.getState().fontSize).toBe(14);
  });

  it('sets density', () => {
    useThemeStore.getState().setDensity('compact');
    expect(useThemeStore.getState().density).toBe('compact');
  });

  it('sets fontSize with clamping at min 12', () => {
    useThemeStore.getState().setFontSize(8);
    expect(useThemeStore.getState().fontSize).toBe(12);
  });

  it('sets fontSize with clamping at max 18', () => {
    useThemeStore.getState().setFontSize(24);
    expect(useThemeStore.getState().fontSize).toBe(18);
  });

  it('sets fontSize within valid range', () => {
    useThemeStore.getState().setFontSize(16);
    expect(useThemeStore.getState().fontSize).toBe(16);
  });

  it('sets intensity', () => {
    useThemeStore.getState().setIntensity('vivid');
    expect(useThemeStore.getState().intensity).toBe('vivid');
  });

  it('updates _lastModified on any change', () => {
    const before = useThemeStore.getState()._lastModified;
    useThemeStore.getState().setDensity('comfortable');
    expect(useThemeStore.getState()._lastModified).toBeGreaterThan(before);
  });

  it('toggles from dark to light', () => {
    useThemeStore.getState().toggleTheme();
    expect(useThemeStore.getState().theme).toBe('light');
  });

  it('toggles from light back to last dark mode', () => {
    useThemeStore.setState({ theme: 'dim', themePreset: 'odin-dim', _lastDarkMode: 'dim' });
    useThemeStore.getState().toggleTheme(); // dim → light
    expect(useThemeStore.getState().theme).toBe('light');

    useThemeStore.getState().toggleTheme(); // light → dim (memorized)
    expect(useThemeStore.getState().theme).toBe('dim');
  });
});
