import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';

import type { ThemeFamily } from '@/lib/theme-presets';
import { cn } from '@/lib/utils';

interface FamilyCardProps {
  family: ThemeFamily;
  active: boolean;
  onClick: () => void;
}

export function FamilyCard({ family, active, onClick }: Readonly<FamilyCardProps>) {
  const { t } = useTranslation();
  const [color1, color2] = family.gradientPreview;

  // Derive mock colors from the gradient preview
  const bg = color1;
  const surface = color2;
  const accent = color1;
  // For text simulation, use white-ish for dark previews, dark for light
  const isLight = parseInt(color1.slice(1, 3), 16) > 128;
  const text = isLight ? '#333333' : '#ffffff';

  return (
    <button
      onClick={onClick}
      className={cn(
        'group relative flex flex-col overflow-hidden rounded-xl transition-all duration-200',
        active
          ? 'scale-[1.02] shadow-md ring-2 ring-primary'
          : 'ring-1 ring-border/30 hover:shadow-sm hover:ring-border/60',
      )}
    >
      {/* Mini IDE mockup */}
      <div
        className="flex h-20 w-full flex-col gap-0.5 p-1.5"
        style={{ background: `linear-gradient(135deg, ${color1}, ${color2})` }}
      >
        {/* Title bar dots */}
        <div className="flex items-center gap-0.5">
          <div
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: accent, opacity: 0.8 }}
          />
          <div
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: text, opacity: 0.3 }}
          />
          <div
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: text, opacity: 0.3 }}
          />
        </div>
        {/* Content area */}
        <div className="flex min-h-0 flex-1 gap-1">
          {/* Mini sidebar */}
          <div
            className="flex w-5 flex-col gap-0.5 rounded-sm p-0.5"
            style={{ backgroundColor: `${bg}80` }}
          >
            <div
              className="h-0.5 w-full rounded-full"
              style={{ backgroundColor: text, opacity: 0.35 }}
            />
            <div
              className="h-0.5 w-full rounded-full"
              style={{ backgroundColor: text, opacity: 0.2 }}
            />
            <div
              className="h-0.5 w-full rounded-full"
              style={{ backgroundColor: text, opacity: 0.2 }}
            />
          </div>
          {/* Main content */}
          <div
            className="flex flex-1 flex-col gap-0.5 rounded-sm p-1"
            style={{ backgroundColor: `${surface}40` }}
          >
            <div
              className="h-0.5 w-3/4 rounded-full"
              style={{ backgroundColor: accent, opacity: 0.7 }}
            />
            <div
              className="h-0.5 w-full rounded-full"
              style={{ backgroundColor: text, opacity: 0.15 }}
            />
            <div
              className="h-0.5 w-2/3 rounded-full"
              style={{ backgroundColor: text, opacity: 0.12 }}
            />
            <div
              className="mt-auto h-0.5 w-5/6 rounded-full"
              style={{ backgroundColor: text, opacity: 0.1 }}
            />
          </div>
        </div>

        {/* Active check */}
        {active && (
          <div className="absolute top-1.5 right-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white/90">
            <Check className="h-2.5 w-2.5 text-primary" />
          </div>
        )}
      </div>

      {/* Label */}
      <div className="bg-card px-2.5 py-1.5">
        <span className="text-[11px] font-medium">{t(family.labelKey)}</span>
      </div>
    </button>
  );
}
