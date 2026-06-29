import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, CornerDownLeft, RotateCcw, X } from 'lucide-react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { cn } from '@/lib/utils';
import { formatKeyCombo, type KeybindingEntry, type KeyCombo } from '@/stores/keybindings-store';

// ─── Keybinding Row ───

export interface KeybindingRowProps {
  binding: KeybindingEntry;
  effectiveCombo: KeyCombo;
  customized: boolean;
  isRecording: boolean;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onSetKeybinding: (combo: KeyCombo) => void;
  onReset: () => void;
  hasConflict: boolean;
}

export function KeybindingRow({
  binding,
  effectiveCombo,
  customized,
  isRecording,
  onStartRecording,
  onStopRecording,
  onSetKeybinding,
  onReset,
  hasConflict,
}: Readonly<KeybindingRowProps>) {
  const { t } = useTranslation();

  // Get the label — for goToTab actions, append the tab number
  const getLabel = () => {
    if (binding.id.startsWith('goToTab')) {
      const num = binding.id.replace('goToTab', '');
      return `${t(binding.labelKey)} ${num}`;
    }
    return t(binding.labelKey);
  };

  // Handle key recording
  useEffect(() => {
    if (!isRecording) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();

      // Escape cancels recording
      if (event.key === 'Escape') {
        onStopRecording();
        return;
      }

      // Ignore standalone modifier presses
      if (['Control', 'Shift', 'Alt', 'Meta'].includes(event.key)) {
        return;
      }

      const combo: KeyCombo = {
        key: event.key.toLowerCase(),
        ctrlKey: event.ctrlKey || event.metaKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
      };

      // Require at least one modifier
      if (!combo.ctrlKey && !combo.altKey) {
        return;
      }

      onSetKeybinding(combo);
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isRecording, onStopRecording, onSetKeybinding]);

  let rowStateClass = 'border-border/40 bg-card hover:border-border/60';
  if (isRecording) rowStateClass = 'system-border system-bg-subtle ring-1 system-ring';
  else if (hasConflict) rowStateClass = 'border-warning/40 bg-warning/5';

  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-all',
        rowStateClass,
      )}
    >
      {/* Label */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{getLabel()}</p>
      </div>

      {/* Conflict indicator */}
      {hasConflict && !isRecording && (
        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-warning" />
      )}

      {/* Customized indicator */}
      {customized && !isRecording && !hasConflict && (
        <div className="h-1.5 w-1.5 shrink-0 rounded-full system-dot" />
      )}

      {/* Keybinding button / recorder */}
      {isRecording ? (
        <div className="flex items-center gap-2">
          <div className="flex animate-pulse items-center gap-1.5 rounded-md border border-foreground/20 bg-foreground/5 px-3 py-1.5">
            <CornerDownLeft className="h-3 w-3 text-foreground/70" />
            <span className="text-xs font-medium whitespace-nowrap text-foreground/70">
              {t('settingsPage.keybindingsRecording')}
            </span>
          </div>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onStopRecording();
                }}
                aria-label={t('settingsPage.keybindingsStopRecording')}
                className="rounded p-1 transition-colors hover:bg-muted/50"
              >
                <X className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            </TooltipTrigger>
            <TooltipContent>{t('settingsPage.keybindingsStopRecording')}</TooltipContent>
          </Tooltip>
        </div>
      ) : (
        <div className="flex items-center gap-1.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={onStartRecording}
                aria-label={t('settingsPage.keybindingsClickToRecord')}
                className={cn(
                  'rounded-md border px-2.5 py-1 font-mono text-xs transition-all',
                  'hover:border-foreground/20 hover:bg-foreground/5',
                  customized
                    ? 'system-border system-bg-subtle system-text'
                    : 'border-border/40 bg-muted/30 text-muted-foreground',
                )}
              >
                {formatKeyCombo(effectiveCombo)}
              </button>
            </TooltipTrigger>
            <TooltipContent>{t('settingsPage.keybindingsClickToRecord')}</TooltipContent>
          </Tooltip>
          {customized && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onReset();
                  }}
                  aria-label={t('settingsPage.resetDefaults')}
                  className="rounded p-1 transition-colors hover:bg-muted/50"
                >
                  <RotateCcw className="h-3 w-3 text-muted-foreground" />
                </button>
              </TooltipTrigger>
              <TooltipContent>{t('settingsPage.resetDefaults')}</TooltipContent>
            </Tooltip>
          )}
        </div>
      )}
    </div>
  );
}
