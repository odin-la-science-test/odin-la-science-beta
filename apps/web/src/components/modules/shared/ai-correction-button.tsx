import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Loader2, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import type { CorrectionDto } from '@/api/ai-api';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useTextCorrection } from '@/hooks/use-text-correction';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const AI_CORRECTION_AVAILABLE = true;

// ═══════════════════════════════════════════════════════════════════════════
// AI CORRECTION BUTTON - Spell & grammar check with preview popover
// Supports full text or selection-only correction
// ═══════════════════════════════════════════════════════════════════════════

interface AiCorrectionButtonProps {
  readonly textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  readonly onApply: (text: string, selectionStart?: number, selectionEnd?: number) => void;
  readonly disabled?: boolean;
  readonly className?: string;
}

interface PendingCorrection {
  originalText: string;
  correctedText: string;
  corrections: CorrectionDto[];
  isSelection: boolean;
  selectionStart: number;
  selectionEnd: number;
}

export function AiCorrectionButton({
  textareaRef,
  onApply,
  disabled,
  className,
}: AiCorrectionButtonProps) {
  const { t } = useTranslation();
  const correction = useTextCorrection();
  const [pending, setPending] = useState<PendingCorrection | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Close the popover on outside click or Escape
  useEffect(() => {
    if (!pending) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        popoverRef.current &&
        e.target instanceof Node &&
        !popoverRef.current.contains(e.target)
      ) {
        setPending(null);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPending(null);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [pending]);

  const handleCorrect = () => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const fullText = textarea.value;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const hasSelection = start !== end;
    const textToCorrect = hasSelection ? fullText.substring(start, end) : fullText;

    if (!textToCorrect || textToCorrect.trim().split(/\s+/).length < 2) {
      toast({ title: t('ai.tooShort') });
      return;
    }

    correction.mutate(textToCorrect, {
      onSuccess: (data) => {
        if (data.correctionCount === 0) {
          toast({ title: t('ai.noCorrection') });
        } else {
          setPending({
            originalText: textToCorrect,
            correctedText: data.correctedText,
            corrections: data.corrections,
            isSelection: hasSelection,
            selectionStart: start,
            selectionEnd: end,
          });
        }
      },
      onError: () => {
        toast({ title: t('ai.error'), variant: 'destructive' });
      },
    });
  };

  const handleApply = () => {
    if (!pending) return;
    if (pending.isSelection) {
      onApply(pending.correctedText, pending.selectionStart, pending.selectionEnd);
    } else {
      onApply(pending.correctedText);
    }
    toast({ title: t('ai.success', { count: pending.corrections.length }) });
    setPending(null);
  };

  const handleCancel = () => {
    setPending(null);
  };

  // Detect whether text is selected (for the tooltip)
  const [hasSelection, setHasSelection] = useState(false);
  const selectionLabel = hasSelection ? t('ai.selectionButton') : t('ai.button');
  let tooltipLabel: string;
  if (AI_CORRECTION_AVAILABLE) {
    tooltipLabel = selectionLabel;
  } else {
    tooltipLabel = t('ai.unavailable');
  }
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    const update = () => setHasSelection(textarea.selectionStart !== textarea.selectionEnd);
    textarea.addEventListener('select', update);
    textarea.addEventListener('mouseup', update);
    textarea.addEventListener('keyup', update);
    return () => {
      textarea.removeEventListener('select', update);
      textarea.removeEventListener('mouseup', update);
      textarea.removeEventListener('keyup', update);
    };
  }, [textareaRef]);

  return (
    <div ref={popoverRef} className={cn('relative', className)}>
      {/* Bouton sparkle */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleCorrect}
            disabled={Boolean(disabled) || correction.isPending || !AI_CORRECTION_AVAILABLE}
            className={cn(
              'h-7 w-7 rounded-md',
              AI_CORRECTION_AVAILABLE
                ? 'text-muted-foreground/60 hover:bg-muted/50 hover:text-foreground'
                : 'text-muted-foreground/30',
              'transition-colors',
            )}
          >
            {correction.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="top">{tooltipLabel}</TooltipContent>
      </Tooltip>

      {/* Popover de preview */}
      <AnimatePresence>
        {pending && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className={cn(
              'absolute right-0 bottom-full mb-2',
              'max-h-48 w-72 overflow-y-auto',
              'rounded-lg border border-border/50',
              'glass-popover-dense shadow-xl',
              'z-50 p-3',
            )}
          >
            {/* Header */}
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                {t('ai.preview', { count: pending.corrections.length })}
              </span>
            </div>

            {/* Diff inline */}
            <div className="mb-3 text-sm leading-relaxed">
              <CorrectionDiff
                originalText={pending.originalText}
                corrections={pending.corrections}
              />
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCancel}
                className="h-7 px-2.5 text-xs"
              >
                <X className="mr-1 h-3 w-3" />
                {t('ai.cancel')}
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleApply}
                className="h-7 bg-[var(--module-accent)] px-2.5 text-xs text-white hover:bg-[var(--module-accent)]/90"
              >
                <Check className="mr-1 h-3 w-3" />
                {t('ai.apply')}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Inline diff: shows corrections in the text ───

function CorrectionDiff({
  originalText,
  corrections,
}: {
  readonly originalText: string;
  readonly corrections: CorrectionDto[];
}) {
  if (corrections.length === 0) return <span>{originalText}</span>;

  const parts: React.ReactNode[] = [];
  let lastIndex = 0;

  // Corrections are already sorted by offset
  for (const c of corrections) {
    // Text before the correction
    if (c.offset > lastIndex) {
      parts.push(
        <span key={`text-${lastIndex}`}>{originalText.substring(lastIndex, c.offset)}</span>,
      );
    }

    // La correction : barre + remplacement
    const replacement = c.replacements[0];
    parts.push(
      <span key={`corr-${c.offset}`}>
        <span className="rounded-sm bg-destructive/10 px-0.5 text-destructive/70 line-through">
          {c.original}
        </span>
        {replacement && (
          <span className="rounded-sm bg-emerald-400/10 px-0.5 font-medium text-emerald-400">
            {replacement}
          </span>
        )}
      </span>,
    );

    lastIndex = c.offset + c.length;
  }

  // Remaining text after the last correction
  if (lastIndex < originalText.length) {
    parts.push(<span key={`text-${lastIndex}`}>{originalText.substring(lastIndex)}</span>);
  }

  return <>{parts}</>;
}
