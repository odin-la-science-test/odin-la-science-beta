import { useTranslation } from 'react-i18next';

import { Logo } from '@/components/common/logo';
import { useThemeStore } from '@/stores';

const ITEMS: { titleKey: string; icon: string }[] = [
  { titleKey: 'landing.security.https.title', icon: 'security-https' },
  { titleKey: 'landing.security.rgpd.title', icon: 'security-rgpd' },
  { titleKey: 'landing.security.jwt.title', icon: 'security-jwt' },
  { titleKey: 'landing.security.sanitization.title', icon: 'security-sanitization' },
  { titleKey: 'landing.security.headers.title', icon: 'security-headers' },
  { titleKey: 'landing.security.european.title', icon: 'security-european' },
];

// Symmetric horizontal constellation (SVG viewBox 700x280)
const NODES = [
  { cx: 50, cy: 140 }, // far left, centered
  { cx: 160, cy: 50 }, // upper left
  { cx: 160, cy: 230 }, // lower left
  { cx: 540, cy: 50 }, // upper right (mirror)
  { cx: 540, cy: 230 }, // lower right (mirror)
  { cx: 650, cy: 140 }, // far right, centered (mirror)
];

const CENTER = { cx: 350, cy: 140 };

// Lines: center → each node only
const LINES: [number, number, number, number][] = NODES.map((n) => [
  CENTER.cx,
  CENTER.cy,
  n.cx,
  n.cy,
]);

const NODE_CSS_POSITIONS = [
  { top: '40%', left: '1%' },
  { top: '6%', left: '17%' },
  { bottom: '2%', left: '17%' },
  { top: '6%', right: '17%' },
  { bottom: '2%', right: '17%' },
  { top: '40%', right: '1%' },
];

export function SecuritySection() {
  const { t } = useTranslation();
  const theme = useThemeStore((state) => state.theme);
  const iconSuffix = theme === 'light' ? '' : '-dark';

  return (
    <div data-section id="security">
      <div className="px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl">
          {/* Title */}
          <div
            className="mx-auto max-w-2xl text-left"
            style={{ marginBottom: 'clamp(1rem, 3dvh, 2rem)' }}
          >
            <h2
              data-anim="1"
              className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl lg:text-4xl"
              style={{ marginBottom: 'clamp(0.25rem, 1dvh, 0.5rem)' }}
            >
              {t('landing.security.title')}
            </h2>
            <p data-anim="2" className="text-sm text-muted-foreground sm:text-base">
              {t('landing.security.description')}
            </p>
          </div>

          {/* Network diagram — desktop */}
          <div
            className="relative mx-auto hidden sm:block"
            style={{ maxWidth: '850px', aspectRatio: '2.5' }}
          >
            {/* Connection lines — draw themselves in */}
            <svg
              className="absolute inset-0 z-0 h-full w-full"
              viewBox="0 0 700 280"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {LINES.map(([x1, y1, x2, y2], i) => {
                const lineLen = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
                const totalCycle = 12;
                const sparkDur = 0.3;
                const delay = i * 2;
                return (
                  <g key={i}>
                    {/* Static faint line — draws in */}
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      className="stroke-primary/[0.06]"
                      strokeWidth="1"
                      strokeDasharray={lineLen}
                      strokeDashoffset={lineLen}
                    >
                      <animate
                        attributeName="stroke-dashoffset"
                        from={String(lineLen)}
                        to="0"
                        dur="1s"
                        begin={`${0.4 + i * 0.15}s`}
                        fill="freeze"
                      />
                    </line>
                    {/* Spark — short bright dash that crosses quickly then disappears */}
                    <line
                      x1={x1}
                      y1={y1}
                      x2={x2}
                      y2={y2}
                      className="stroke-primary/50"
                      strokeWidth="2"
                      strokeDasharray="6 500"
                      strokeLinecap="round"
                    >
                      <animate
                        attributeName="stroke-dashoffset"
                        values="506;0;0"
                        keyTimes="0;0.05;1"
                        dur={`${totalCycle}s`}
                        begin={`${delay + 1.5}s`}
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="opacity"
                        values="0;1;1;0;0"
                        keyTimes={`0;${0.001};${sparkDur / totalCycle};${(sparkDur + 0.1) / totalCycle};1`}
                        dur={`${totalCycle}s`}
                        begin={`${delay + 1.5}s`}
                        repeatCount="indefinite"
                      />
                    </line>
                  </g>
                );
              })}
            </svg>

            {/* Center — OLS logo */}
            <div
              data-anim-scale
              className="absolute top-1/2 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-background p-1"
            >
              <Logo size={64} animate={false} />
            </div>

            {/* 6 outer nodes — pop in one by one */}
            {ITEMS.map(({ titleKey, icon }, i) => (
              <div
                key={titleKey}
                data-anim-pop={i + 1}
                className="group absolute z-10 flex flex-col items-center gap-1.5"
                style={NODE_CSS_POSITIONS[i]}
              >
                <img
                  src={`/module-icons/${icon}${iconSuffix}.svg`}
                  alt=""
                  aria-hidden
                  className="h-12 w-12 shrink-0 scale-[1.2] transition-transform duration-300 ease-out group-hover:[transform:perspective(200px)_rotateX(12deg)_rotateY(-8deg)_scale(1.15)]"
                />
                <span className="max-w-[100px] text-center text-[10px] font-medium text-muted-foreground/60 lg:text-xs">
                  {t(titleKey)}
                </span>
              </div>
            ))}
          </div>

          {/* Mobile — nodes pop in individually */}
          <div className="mx-auto grid max-w-xs grid-cols-3 gap-3 sm:hidden">
            {ITEMS.map(({ titleKey, icon }, i) => (
              <div
                key={titleKey}
                data-anim-pop={i + 1}
                className="flex flex-col items-center gap-1.5 p-2"
              >
                <img
                  src={`/module-icons/${icon}${iconSuffix}.svg`}
                  alt=""
                  aria-hidden
                  className="h-10 w-10 shrink-0 scale-[1.2]"
                />
                <span className="text-center text-[10px] text-muted-foreground/60">
                  {t(titleKey)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
