// SHADCN_VERSION_AT_COPY: unknown (version not pinned in repo; provenance recorded per AgDR-0047)
import { type ComponentProps, useCallback, useRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';

import { AiCorrectionButton } from '@/components/modules/shared/ai-correction-button';
import { cn } from '@/lib/utils';

// AgDR-0227 — appearance owned by the primitive (variants/tokens), not consumer className.
const textareaVariants = cva(
  cn(
    'flex w-full rounded-lg border px-4 py-2 text-sm transition-all duration-200',
    'placeholder:text-muted-foreground hover:border-muted-foreground/40',
    'focus:border-[var(--module-accent,var(--color-primary))] focus:ring-1 focus:ring-[var(--module-accent,var(--color-ring))] focus:outline-none',
    'disabled:cursor-not-allowed disabled:border-border/30 disabled:bg-muted/30 disabled:text-muted-foreground',
    'resize-y',
  ),
  {
    variants: {
      variant: {
        default: 'border-border/40 bg-field',
        subtle: 'border-transparent bg-muted/30',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

interface TextareaProps extends ComponentProps<'textarea'>, VariantProps<typeof textareaVariants> {
  /** Show the AI correction button (default: true). Set to false for technical fields (JSON, code). */
  aiCorrection?: boolean;
}

function Textarea({
  className,
  aiCorrection = true,
  variant,
  ref,
  ...props
}: Readonly<TextareaProps>) {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);

  // Combine the external and internal refs
  const setRefs = useCallback(
    (node: HTMLTextAreaElement | null) => {
      internalRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        ref.current = node;
      }
    },
    [ref],
  );

  // Apply the correction by firing a native event so RHF detects the change
  const handleApply = useCallback(
    (correctedText: string, selectionStart?: number, selectionEnd?: number) => {
      const textarea = internalRef.current;
      if (!textarea) return;

      let newValue: string;
      if (selectionStart !== undefined && selectionEnd !== undefined) {
        const before = textarea.value.substring(0, selectionStart);
        const after = textarea.value.substring(selectionEnd);
        newValue = before + correctedText + after;
      } else {
        newValue = correctedText;
      }

      // Fire a native event for React Hook Form / controlled components
      const nativeSetter = Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        'value',
      )?.set;
      if (nativeSetter) {
        nativeSetter.call(textarea, newValue);
        textarea.dispatchEvent(new Event('input', { bubbles: true }));
      }
    },
    [],
  );

  return (
    <div className="relative">
      <textarea
        className={cn(
          textareaVariants({ variant }),
          aiCorrection && 'min-h-[50px] pr-10',
          className,
        )}
        spellCheck={true}
        ref={setRefs}
        {...props}
      />
      {aiCorrection && (
        <AiCorrectionButton
          textareaRef={internalRef}
          onApply={handleApply}
          disabled={props.disabled}
          className="absolute right-1.5 bottom-1.5"
        />
      )}
    </div>
  );
}

export { Textarea, textareaVariants };
