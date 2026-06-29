import { useTranslation } from 'react-i18next';
import { Check, Globe } from 'lucide-react';

import { FormSection } from '@/components/modules/shared';
import { cn } from '@/lib/utils';
import { getLanguageLabel, LANGUAGES, useLanguageStore } from '@/stores';

// ─── Language Section ───

export function LanguageSection() {
  const { t } = useTranslation();
  const { language, changeLanguage } = useLanguageStore();

  return (
    <FormSection
      id="language"
      title={t('settingsPage.language')}
      description={t('settingsPage.languageDesc')}
      icon={Globe}
      delay={1}
    >
      <div className="space-y-1.5">
        {LANGUAGES.map((lang) => (
          <button
            key={lang.code}
            onClick={() => changeLanguage(lang.code)}
            className={cn(
              'flex w-full items-center justify-between rounded-lg px-3 py-2.5 transition-all duration-150',
              'text-left',
              language === lang.code
                ? 'bg-primary/10 text-foreground'
                : 'text-muted-foreground hover:bg-muted/30 hover:text-foreground',
            )}
          >
            <div className="flex items-center gap-3">
              <span className="w-7 shrink-0 text-center font-mono text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                {lang.code}
              </span>
              <span className="text-sm font-medium">{getLanguageLabel(lang.code, t)}</span>
            </div>
            {language === lang.code && <Check className={'h-4 w-4 system-check'} />}
          </button>
        ))}
      </div>
    </FormSection>
  );
}
