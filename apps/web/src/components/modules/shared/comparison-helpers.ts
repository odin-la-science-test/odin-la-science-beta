import type { TFunction } from 'i18next';

import type { CardConfig } from '../types';
import type { ComparisonConfig, ComparisonField } from './comparison-types';

// ═══════════════════════════════════════════════════════════════════════════
// COMPARISON HELPERS - Utility functions for comparison functionality
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Translate a comparison-group category heading. The known categories produced
 * by `createComparisonConfigFromCard` get a static i18n key (exhaustive switch —
 * no interpolated keys, CONVENTIONS.md §i18n type safety); a module-supplied
 * custom category falls back to its raw id (already human-authored).
 */
export function getComparisonCategoryLabel(category: string, t: TFunction): string {
  switch (category) {
    case 'classification':
      return t('modules.comparison.categories.classification');
    case 'characteristics':
      return t('modules.comparison.categories.characteristics');
    default:
      return category;
  }
}

/**
 * Create a ComparisonConfig from a CardConfig
 * This ensures DRY - we reuse the same field definitions
 */
export function createComparisonConfigFromCard<T>(
  cardConfig: CardConfig<T>,
  additionalFields?: ComparisonField<T>[],
): ComparisonConfig<T> {
  const fields: ComparisonField<T>[] = [];

  // Add badge fields
  if (cardConfig.badges) {
    for (const badge of cardConfig.badges) {
      fields.push({
        key: badge.key,
        label: badge.fullLabel ?? badge.label ?? String(badge.key),
        render: badge.render,
        category: 'classification',
      });
    }
  }

  // Add info fields
  if (cardConfig.infoFields) {
    for (const info of cardConfig.infoFields) {
      fields.push({
        key: info.key,
        label: info.fullLabel ?? info.label ?? String(info.key),
        render: info.render,
        category: 'characteristics',
      });
    }
  }

  // Add description field
  if (cardConfig.descriptionField) {
    fields.push({
      key: cardConfig.descriptionField,
      label: cardConfig.descriptionLabel ?? String(cardConfig.descriptionField),
      category: 'general',
    });
  }

  // Add any additional fields
  if (additionalFields) {
    fields.push(...additionalFields);
  }

  return {
    titleField: cardConfig.titleField,
    subtitleField: cardConfig.subtitleField,
    fields,
  };
}
