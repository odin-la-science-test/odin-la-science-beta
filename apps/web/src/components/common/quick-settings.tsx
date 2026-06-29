import { useTranslation } from 'react-i18next';
import { Check, Moon, Sun } from 'lucide-react';
import { motion } from 'motion/react';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui';
import { getLanguageLabel, LANGUAGES, useLanguageStore, useThemeStore } from '@/stores';

export function QuickSettings() {
  const { t } = useTranslation();
  const { theme, toggleTheme } = useThemeStore();
  const { language, changeLanguage } = useLanguageStore();

  const getLanguageShortLabel = (code: string) => {
    switch (code) {
      case 'fr':
        return t('settings.languages.short.french');
      case 'en':
        return t('settings.languages.short.english');
      default:
        return code.toUpperCase();
    }
  };

  return (
    <motion.div
      className="absolute top-4 right-4 z-50 flex items-center gap-2"
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.3 }}
    >
      {/* Theme Toggle */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            className="rounded-full"
            aria-label={t('settings.toggleTheme')}
          >
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">{t('settings.toggleTheme')}</TooltipContent>
      </Tooltip>

      {/* Language Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="rounded-full text-xs font-medium">
            {getLanguageShortLabel(language)}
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
    </motion.div>
  );
}
