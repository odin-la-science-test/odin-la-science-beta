import { type ReactNode, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy } from 'lucide-react';

import { clipboard } from '@/lib/clipboard';
import { cn } from '@/lib/utils';

import { Badge } from './badge';
import { booleanTriStateSymbol } from './boolean-tristate';

// ─── Detail Row ───
interface DetailRowProps {
  label: string;
  value: ReactNode;
  copyable?: boolean;
  className?: string;
}

export function DetailRow({ label, value, copyable, className }: Readonly<DetailRowProps>) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (typeof value === 'string') {
      const ok = await clipboard.copy(value);
      if (ok) {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    }
  };

  return (
    <div className={cn('flex items-start justify-between gap-4 py-2', className)}>
      <span className="shrink-0 text-sm text-muted-foreground">{label}</span>
      <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
        {copyable && typeof value === 'string' ? (
          <button
            onClick={() => void handleCopy()}
            className="flex cursor-pointer items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
          >
            <span className="text-sm font-medium text-foreground">{value}</span>
            {copied ? (
              <Check className="h-3.5 w-3.5 text-success" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        ) : (
          <span className="text-right text-sm font-medium break-words">{value ?? '—'}</span>
        )}
      </div>
      {/* WCAG 2.2 SC 4.1.3: announce copy success to assistive tech. */}
      <span aria-live="polite" className="sr-only">
        {copied ? t('common.copied') : ''}
      </span>
    </div>
  );
}

// ─── Detail Tags ───
interface DetailTagsProps {
  label: string;
  tags: string[];
  variant?: 'default' | 'success' | 'warning' | 'destructive' | 'molecule';
  className?: string;
}

export function DetailTags({
  label,
  tags,
  variant = 'default',
  className,
}: Readonly<DetailTagsProps>) {
  const { t } = useTranslation();

  if (!tags || tags.length === 0) {
    return (
      <div className={cn('py-2', className)}>
        <span className="text-sm text-muted-foreground">{label}</span>
        <p className="mt-1 text-sm text-muted-foreground/70">{t('common.none')}</p>
      </div>
    );
  }

  return (
    <div className={cn('py-2', className)}>
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="mt-2 flex flex-wrap gap-2">
        {tags.map((tag) => (
          <Badge key={tag} variant={variant}>
            {tag}
          </Badge>
        ))}
      </div>
    </div>
  );
}

// ─── Detail Code List ───
// Displays a list of API codes with their associated gallery
// Clicking copies only the code (not the gallery)
export interface ApiCodeItem {
  gallery: string;
  code: string;
}

interface DetailCodeListProps {
  label: string;
  codes?: ApiCodeItem[];
  className?: string;
}

export function DetailCodeList({ label, codes, className }: Readonly<DetailCodeListProps>) {
  const { t } = useTranslation();
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleCopy = async (code: string, index: number) => {
    const ok = await clipboard.copy(code);
    if (ok) {
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    }
  };

  if (!codes || codes.length === 0) {
    return (
      <div className={cn('flex items-start justify-between gap-4 py-2', className)}>
        <span className="shrink-0 text-sm text-muted-foreground">{label}</span>
        <span className="text-right text-sm font-medium">—</span>
      </div>
    );
  }

  return (
    <div className={cn('py-2', className)}>
      <span className="text-sm text-muted-foreground">{label}</span>
      <div className="mt-2 flex flex-col gap-0.5">
        {codes.map((item, index) => (
          <div
            key={`${item.gallery}-${item.code}-${index}`}
            className="flex items-center justify-between gap-2 py-1"
          >
            <span className="text-xs text-muted-foreground">{item.gallery}</span>
            <div className="mx-2 flex-1 border-b border-dotted border-border/50" />
            <button
              onClick={() => void handleCopy(item.code, index)}
              className="flex cursor-pointer items-center gap-1.5 text-muted-foreground transition-colors hover:text-foreground"
            >
              <span className="font-mono text-sm font-medium text-foreground">{item.code}</span>
              {copiedIndex === index ? (
                <Check className="h-3.5 w-3.5 text-success" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        ))}
      </div>
      {/* WCAG 2.2 SC 4.1.3: announce copy success to assistive tech. */}
      <span aria-live="polite" className="sr-only">
        {copiedIndex !== null ? t('common.copied') : ''}
      </span>
    </div>
  );
}

// ─── Boolean Value Row Helper ───
// Generic component for displaying boolean values (replaces BiochemicalRow/CharacteristicRow)
export interface BooleanValueRowProps {
  label: string;
  value?: boolean | null;
}

function getBooleanValueClass(value: boolean | null | undefined): string {
  if (value === true) return 'text-success';
  if (value === false) return 'text-muted-foreground';
  return 'text-muted-foreground/50';
}

export function BooleanValueRow({ label, value }: Readonly<BooleanValueRowProps>) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className={`text-sm font-medium ${getBooleanValueClass(value)}`}>
        {booleanTriStateSymbol(value)}
      </span>
    </div>
  );
}
