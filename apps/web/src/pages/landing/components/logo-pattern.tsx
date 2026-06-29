import { useThemeStore } from '@/stores';

const DESKTOP_SRC = '/motif_bg_tree_bird_white.webp';
const MOBILE_SRC = '/motif_bg_tree_bird_white_mobile.webp';

/**
 * Hero background motif — composed illustration (raven + DNA + roots).
 * Positioned at bottom of viewport, full width.
 */
export function LogoPattern() {
  const { theme } = useThemeStore();
  const filterVal = theme === 'light' ? 'invert(1)' : 'none';

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* Desktop */}
      <div
        className="absolute inset-0 hidden lg:block"
        style={{
          backgroundImage: `url(${DESKTOP_SRC})`,
          backgroundSize: '100% auto',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'bottom center',
          opacity: 0.05,
          filter: filterVal,
        }}
      />
      {/* Mobile */}
      <div
        className="absolute inset-0 lg:hidden"
        style={{
          backgroundImage: `url(${MOBILE_SRC})`,
          backgroundSize: 'auto 100%',
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'center bottom',
          opacity: 0.05,
          filter: filterVal,
        }}
      />
    </div>
  );
}

// Legacy exports
export function BirdMotif() {
  return null;
}
export function DnaMotif() {
  return null;
}
