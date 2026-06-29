import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { BookOpen, FlaskConical } from 'lucide-react';

import { type SectionItem, SectionsLayout } from '@/components/modules/layout';
import { FormSection } from '@/components/modules/shared';
import { Button } from '@/components/ui';
import { DynamicIcon } from '@/components/ui/dynamic-icon';
import { registry } from '@/lib/module-registry';
import { getModuleCategoryLabelKey, sortByCategory } from '@/lib/module-registry/types';

// ─── Module card ──────────────────────────────────────────────────────────────

interface ModuleDocCardProps {
  title: string;
  description: string;
  icon: string;
  routePath: string;
}

function ModuleDocCard({ title, description, icon, routePath }: Readonly<ModuleDocCardProps>) {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <div className="flex items-start gap-3 rounded-lg border border-border/30 bg-muted/20 p-3 transition-colors hover:bg-muted/40">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border/30 bg-card">
        <DynamicIcon name={icon} className="h-4 w-4 text-muted-foreground" strokeWidth={1.5} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-sm leading-tight font-medium">{title}</p>
        {description && (
          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{description}</p>
        )}
      </div>
      <Button
        variant="ghost"
        size="xs"
        className="shrink-0 text-xs text-muted-foreground"
        onClick={() => void navigate(routePath)}
      >
        {t('docs.open')}
      </Button>
    </div>
  );
}

// ─── Grouped module list ──────────────────────────────────────────────────────

function ModuleGroupList({ platform }: Readonly<{ platform: 'atlas' | 'lab' }>) {
  const { t } = useTranslation();

  const groups = useMemo(
    () => sortByCategory(Array.from(registry.getByCategory(platform))),
    [platform],
  );

  if (groups.length === 0) return null;

  return (
    <div className="space-y-5">
      {groups.map(([cat, mods]) => (
        <div key={cat} className="space-y-2">
          <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
            {t(getModuleCategoryLabelKey(cat))}
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {mods.map((mod) => (
              <ModuleDocCard
                key={mod.id}
                title={t(mod.translationKey)}
                description={mod.descriptionKey ? t(mod.descriptionKey) : ''}
                icon={mod.icon}
                routePath={`/${mod.route.path}`}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

const SECTIONS: SectionItem[] = [
  { id: 'atlas', icon: BookOpen, labelKey: 'docs.atlas' },
  { id: 'lab', icon: FlaskConical, labelKey: 'docs.lab' },
];

export function DocsPage() {
  const { t } = useTranslation();

  return (
    <SectionsLayout
      title={t('docs.title')}
      iconName="book-open"
      backTo="/home"
      sections={SECTIONS}
      toc={false}
    >
      {(filteredSectionIds) => (
        <>
          {filteredSectionIds.includes('atlas') && (
            <FormSection
              id="atlas"
              title={t('docs.atlas')}
              description={t('docs.atlasDesc')}
              delay={0}
            >
              <ModuleGroupList platform="atlas" />
            </FormSection>
          )}

          {filteredSectionIds.includes('lab') && (
            <FormSection id="lab" title={t('docs.lab')} description={t('docs.labDesc')} delay={1}>
              <ModuleGroupList platform="lab" />
            </FormSection>
          )}
        </>
      )}
    </SectionsLayout>
  );
}
