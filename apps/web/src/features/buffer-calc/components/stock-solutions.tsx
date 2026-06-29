import { useTranslation } from 'react-i18next';

import { FormSection, ModuleLink } from '@/components/modules/shared';

import { useAvailableSolutions } from '../hooks';

export function StockSolutions() {
  const { t } = useTranslation();
  const { data: solutions, isLoading } = useAvailableSolutions();

  return (
    <FormSection id="stock-solutions" title={t('bufferCalc.sections.stock')} delay={2}>
      <p className="mb-4 text-xs text-muted-foreground">
        {t('bufferCalc.sections.stockDescription')}
      </p>

      {isLoading && (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-8 animate-pulse rounded bg-muted/30" />
          ))}
        </div>
      )}

      {!isLoading && (!solutions || solutions.length === 0) && (
        // AgDR-0241 pattern 1: no dead-end empty state — solutions are sourced from
        // the lab inventory, so point the user there with an inline CTA instead of a
        // bare "nothing here" line.
        <p className="text-xs text-muted-foreground/70">
          {t('bufferCalc.sections.stockEmpty')}{' '}
          <ModuleLink to="/lab/inventory">{t('bufferCalc.sections.stockEmptyCta')}</ModuleLink>
        </p>
      )}

      {!isLoading && solutions && solutions.length > 0 && (
        <div className="overflow-hidden rounded-lg border border-border/30">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-muted/30 text-xs text-muted-foreground">
                <th className="px-4 py-2 text-left font-medium">{t('bufferCalc.stock.name')}</th>
                <th className="px-4 py-2 text-right font-medium">
                  {t('bufferCalc.stock.quantity')}
                </th>
                <th className="px-4 py-2 text-left font-medium">{t('bufferCalc.stock.unit')}</th>
                <th className="px-4 py-2 text-left font-medium">
                  {t('bufferCalc.stock.location')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/20">
              {solutions.map((sol) => (
                <tr key={sol.id}>
                  <td className="px-4 py-2">{sol.name}</td>
                  <td className="px-4 py-2 text-right font-mono">{sol.quantity}</td>
                  <td className="px-4 py-2 text-muted-foreground">{sol.unit ?? '—'}</td>
                  <td className="px-4 py-2">
                    {sol.storageLocationName ? (
                      <ModuleLink to="/lab/storage">{sol.storageLocationName}</ModuleLink>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </FormSection>
  );
}
