import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export interface ComparisonField<T> {
  key: keyof T | string;
  label: string;
  /** Custom renderer for field value */
  render?: (value: unknown, item: T) => ReactNode;
  /** Category/group for organizing fields */
  category?: string;
}

export interface ComparisonConfig<T> {
  /** Main title field (e.g., species) */
  titleField: keyof T;
  /** Subtitle field */
  subtitleField?: keyof T;
  /** Fields to compare */
  fields: ComparisonField<T>[];
  /** Optional icon */
  icon?: LucideIcon;
}
