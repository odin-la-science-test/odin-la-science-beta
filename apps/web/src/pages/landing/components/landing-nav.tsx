import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Check, Menu, Moon, Sun, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { BetaBadge, Logo } from '@/components/common';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui';
import { getLanguageLabel, LANGUAGES, useLanguageStore, useThemeStore } from '@/stores';

interface NavLink {
  labelKey: string;
  sectionIndex: number;
}

const NAV_LINKS: NavLink[] = [
  { labelKey: 'landing.nav.tools', sectionIndex: 4 },
  { labelKey: 'landing.nav.security', sectionIndex: 7 },
  { labelKey: 'landing.nav.pricing', sectionIndex: 9 },
];

interface LandingNavProps {
  activeIndex?: number;
  onNavigate?: (sectionIndex: number) => void;
}

export function LandingNav({ activeIndex = 0, onNavigate }: Readonly<LandingNavProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const { theme, toggleTheme } = useThemeStore();
  const { language, changeLanguage } = useLanguageStore();

  return (
    <>
      <nav className="fixed top-0 right-0 left-0 z-50" data-testid="landing-nav">
        <div
          className="mx-auto flex max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
          style={{ height: 'var(--navbar-h)' }}
        >
          {/* Logo */}
          <button
            aria-label={t('common.home')}
            onClick={() => {
              onNavigate?.(0);
              setMenuOpen(false);
            }}
            className="flex items-center gap-2.5"
          >
            <Logo size={28} animate={false} />
            <span className="hidden text-base font-bold tracking-tight text-foreground sm:inline">
              {t('common.appName')}
            </span>
            <BetaBadge className="text-[8px]" />
          </button>

          {/* Desktop nav links */}
          <div className="hidden items-center gap-8 md:flex">
            {NAV_LINKS.map(({ labelKey, sectionIndex }) => {
              const isActive = activeIndex === sectionIndex;
              return (
                <button
                  key={labelKey}
                  onClick={() => onNavigate?.(sectionIndex)}
                  className={`relative text-sm font-medium transition-colors ${isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  {t(labelKey)}
                  {isActive && (
                    <motion.span
                      layoutId="nav-indicator"
                      className="absolute right-0 -bottom-1 left-0 h-0.5 rounded-full bg-primary"
                      transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-1.5">
            {/* Desktop only: theme + lang + CTA */}
            <div className="hidden items-center gap-1.5 md:flex">
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                aria-label={t('settings.toggleTheme')}
                className="h-8 w-8 rounded-full"
              >
                {theme === 'light' ? (
                  <Moon className="h-3.5 w-3.5" />
                ) : (
                  <Sun className="h-3.5 w-3.5" />
                )}
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={t('settings.language')}
                    className="h-8 w-8 rounded-full text-xs font-semibold"
                  >
                    {language === 'fr'
                      ? t('settings.languages.short.french')
                      : t('settings.languages.short.english')}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {LANGUAGES.map((lang) => (
                    <DropdownMenuItem
                      key={lang.code}
                      onClick={() => changeLanguage(lang.code)}
                      className="cursor-pointer"
                    >
                      <span className="mr-2">{lang.flag}</span>
                      {getLanguageLabel(lang.code, t)}
                      {language === lang.code && <Check className="ml-auto h-4 w-4 text-primary" />}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <Button size="sm" className="ml-2" onClick={() => void navigate('/register')}>
                {t('landing.nav.start')}
              </Button>
            </div>

            {/* Mobile only: hamburger */}
            <button
              className="p-2 text-muted-foreground hover:text-foreground md:hidden"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={t(menuOpen ? 'landing.nav.menuClose' : 'landing.nav.menuOpen')}
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile side panel */}
      <AnimatePresence>
        {menuOpen && (
          <>
            {/* Fullscreen overlay menu */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-0 z-50 flex flex-col bg-background md:hidden"
            >
              {/* Header — same height as navbar */}
              <div
                className="flex items-center justify-between px-4"
                style={{ height: 'var(--navbar-h)' }}
              >
                <button
                  onClick={() => {
                    onNavigate?.(0);
                    setMenuOpen(false);
                  }}
                  className="flex items-center gap-2.5"
                >
                  <Logo size={28} animate={false} />
                  <BetaBadge className="text-[8px]" />
                </button>
                <button
                  onClick={() => setMenuOpen(false)}
                  aria-label={t('landing.nav.menuClose')}
                  className="p-2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Nav links — centered */}
              <div className="flex flex-1 flex-col items-center justify-center gap-2">
                {NAV_LINKS.map(({ labelKey, sectionIndex }) => (
                  <button
                    key={labelKey}
                    onClick={() => {
                      onNavigate?.(sectionIndex);
                      setMenuOpen(false);
                    }}
                    className="py-3 text-2xl font-semibold text-foreground/80 transition-colors hover:text-foreground"
                  >
                    {t(labelKey)}
                  </button>
                ))}
              </div>

              {/* Bottom — settings + CTA */}
              <div className="space-y-4 p-6">
                <div className="flex items-center justify-center gap-4">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={toggleTheme}
                    aria-label={t('settings.toggleTheme')}
                    className="h-10 w-10 rounded-full"
                  >
                    {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={t('settings.language')}
                        className="text-sm font-semibold"
                      >
                        {language === 'fr'
                          ? t('settings.languages.short.french')
                          : t('settings.languages.short.english')}
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="center">
                      {LANGUAGES.map((lang) => (
                        <DropdownMenuItem
                          key={lang.code}
                          onClick={() => changeLanguage(lang.code)}
                          className="cursor-pointer"
                        >
                          <span className="mr-2">{lang.flag}</span>
                          {getLanguageLabel(lang.code, t)}
                          {language === lang.code && (
                            <Check className="ml-auto h-4 w-4 text-primary" />
                          )}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <Button
                  size="lg"
                  className="w-full rounded-xl"
                  onClick={() => {
                    void navigate('/register');
                    setMenuOpen(false);
                  }}
                >
                  {t('landing.nav.start')}
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
