import { useTranslation } from 'react-i18next';
import { ListChecks, ShieldCheck } from 'lucide-react';

import { type SectionItem, SectionsLayout } from '@/components/modules/layout/sections-layout';

import { AuditReviewTable } from './components/audit-review-table';
import { ReadinessPanel } from './components/readiness-panel';

// AgDR-LOCAL-0040 (#478) — the inspection-evidence surface. A config/report page
// (AgDR-0230 SectionsLayout paradigm): an always-on readiness panel + the org-scoped
// audit-review over the immutable AgDR-0136 log. Read-only; the log never mutates.
export function InspectionPage() {
  const { t } = useTranslation();

  const sections: SectionItem[] = [
    {
      id: 'readiness',
      icon: ShieldCheck,
      labelKey: 'inspection.sections.readiness',
      keywords: ['readiness', 'score', 'compliance', 'accreditation', 'cofrac', 'iso'],
    },
    {
      id: 'audit-review',
      icon: ListChecks,
      labelKey: 'inspection.sections.auditReview',
      keywords: ['audit', 'log', 'trail', 'evidence', 'history'],
    },
  ];

  return (
    <SectionsLayout
      title={t('inspection.title')}
      iconName="shield-check"
      backTo="/lab"
      sections={sections}
      maxWidth="max-w-4xl"
    >
      {(filteredSectionIds) => (
        <>
          {filteredSectionIds.includes('readiness') && (
            <section id="readiness" className="scroll-mt-4">
              <h2 className="mb-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                {t('inspection.sections.readiness')}
              </h2>
              <ReadinessPanel />
            </section>
          )}
          {filteredSectionIds.includes('audit-review') && (
            <section id="audit-review" className="scroll-mt-4">
              <h2 className="mb-3 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                {t('inspection.sections.auditReview')}
              </h2>
              <AuditReviewTable />
            </section>
          )}
        </>
      )}
    </SectionsLayout>
  );
}
