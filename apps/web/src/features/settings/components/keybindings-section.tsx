import { useTranslation } from 'react-i18next';
import { AlertTriangle, Keyboard, RotateCcw } from 'lucide-react';

import { FormSection } from '@/components/modules/shared';
import { toast } from '@/hooks';
import { useKeybindingsStore } from '@/stores/keybindings-store';

import { KeybindingCategory } from './keybinding-category';

// ─── Keybindings Section ───

export function KeybindingsSection() {
  const { t } = useTranslation();
  const {
    bindings,
    getEffectiveCombo,
    setKeybinding,
    resetKeybinding,
    resetAll: resetAllKeybindings,
    getConflicts,
    isCustomized,
    recordingActionId,
    startRecording,
    stopRecording,
  } = useKeybindingsStore();
  const conflicts = getConflicts();

  return (
    <FormSection
      id="keybindings"
      title={t('settingsPage.keybindings')}
      description={t('settingsPage.keybindingsDesc')}
      icon={Keyboard}
      delay={7}
    >
      <div className="space-y-4">
        {/* Conflicts warning */}
        {conflicts.length > 0 && (
          <div className="flex items-start gap-3 rounded-lg border border-warning/40 bg-warning/5 p-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
            <div className="text-xs">
              <p className="font-medium text-warning">{t('settingsPage.keybindingsConflict')}</p>
              <p className="mt-0.5 text-muted-foreground">
                {t('settingsPage.keybindingsConflictDesc')}
              </p>
            </div>
          </div>
        )}

        {/* Category: Navigation */}
        <KeybindingCategory
          label={t('settingsPage.keybindingsCatNavigation')}
          bindings={bindings.filter((b) => b.category === 'navigation')}
          getEffectiveCombo={getEffectiveCombo}
          isCustomized={isCustomized}
          recordingActionId={recordingActionId}
          onStartRecording={startRecording}
          onStopRecording={stopRecording}
          onSetKeybinding={setKeybinding}
          onResetKeybinding={resetKeybinding}
          conflicts={conflicts}
        />

        {/* Category: Layout */}
        <KeybindingCategory
          label={t('settingsPage.keybindingsCatLayout')}
          bindings={bindings.filter((b) => b.category === 'layout')}
          getEffectiveCombo={getEffectiveCombo}
          isCustomized={isCustomized}
          recordingActionId={recordingActionId}
          onStartRecording={startRecording}
          onStopRecording={stopRecording}
          onSetKeybinding={setKeybinding}
          onResetKeybinding={resetKeybinding}
          conflicts={conflicts}
        />

        {/* Category: Tabs */}
        <KeybindingCategory
          label={t('settingsPage.keybindingsCatTabs')}
          bindings={bindings.filter((b) => b.category === 'tabs')}
          getEffectiveCombo={getEffectiveCombo}
          isCustomized={isCustomized}
          recordingActionId={recordingActionId}
          onStartRecording={startRecording}
          onStopRecording={stopRecording}
          onSetKeybinding={setKeybinding}
          onResetKeybinding={resetKeybinding}
          conflicts={conflicts}
        />

        {/* Reset all button */}
        <div className="flex justify-end pt-2">
          <button
            onClick={() => {
              resetAllKeybindings();
              toast({ title: t('settingsPage.keybindingsReset') });
            }}
            className="flex items-center gap-1.5 rounded-md border border-border/40 px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
          >
            <RotateCcw className="h-3 w-3" />
            {t('settingsPage.keybindingsResetAll')}
          </button>
        </div>
      </div>
    </FormSection>
  );
}
