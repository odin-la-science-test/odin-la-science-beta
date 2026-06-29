import { useTranslation } from 'react-i18next';
import { Puzzle } from 'lucide-react';

import { FormSection } from '@/components/modules/shared';
import { Input, Label, Switch } from '@/components/ui';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { registry } from '@/lib/module-registry';
import type { ModuleSettingField } from '@/lib/module-registry/types';
import { useModuleSettingsStore } from '@/stores/module-settings-store';

// ─── Field Renderers ───

function ToggleField({
  field,
}: Readonly<{ field: Extract<ModuleSettingField, { type: 'toggle' }> }>) {
  const { t } = useTranslation();
  const { getValue, setValue } = useModuleSettingsStore();
  const checked = getValue<boolean>(field.key, field.defaultValue);

  return (
    <div className="flex items-center justify-between gap-4 rounded-lg p-3 transition-colors hover:bg-muted/20">
      <Label className="cursor-pointer text-sm font-medium">{t(field.labelKey)}</Label>
      <Switch
        checked={checked}
        onChange={() => setValue(field.key, !checked)}
        label={t(field.labelKey)}
      />
    </div>
  );
}

function SelectField({
  field,
}: Readonly<{ field: Extract<ModuleSettingField, { type: 'select' }> }>) {
  const { t } = useTranslation();
  const { getValue, setValue } = useModuleSettingsStore();
  const value = getValue<string>(field.key, field.defaultValue);

  return (
    <div className="flex items-center justify-between gap-4 rounded-lg p-3 transition-colors hover:bg-muted/20">
      <Label className="text-sm font-medium">{t(field.labelKey)}</Label>
      <Select value={value} onValueChange={(v) => setValue(field.key, v)}>
        <SelectTrigger className="h-8 w-48 text-xs">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {field.options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {t(opt.labelKey)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

function NumberField({
  field,
}: Readonly<{ field: Extract<ModuleSettingField, { type: 'number' }> }>) {
  const { t } = useTranslation();
  const { getValue, setValue } = useModuleSettingsStore();
  const value = getValue<number>(field.key, field.defaultValue);

  return (
    <div className="flex items-center justify-between gap-4 rounded-lg p-3 transition-colors hover:bg-muted/20">
      <Label className="text-sm font-medium">{t(field.labelKey)}</Label>
      <Input
        type="number"
        className="h-8 w-24 text-xs"
        value={value}
        min={field.min}
        max={field.max}
        onChange={(e) => setValue(field.key, Number(e.target.value))}
      />
    </div>
  );
}

function TextField({ field }: Readonly<{ field: Extract<ModuleSettingField, { type: 'text' }> }>) {
  const { t } = useTranslation();
  const { getValue, setValue } = useModuleSettingsStore();
  const value = getValue<string>(field.key, field.defaultValue);

  return (
    <div className="flex items-center justify-between gap-4 rounded-lg p-3 transition-colors hover:bg-muted/20">
      <Label className="text-sm font-medium">{t(field.labelKey)}</Label>
      <Input
        type="text"
        className="h-8 w-48 text-xs"
        value={value}
        onChange={(e) => setValue(field.key, e.target.value)}
      />
    </div>
  );
}

// ─── Field Dispatcher ───

function SettingFieldRow({ field }: Readonly<{ field: ModuleSettingField }>) {
  switch (field.type) {
    case 'toggle':
      return <ToggleField field={field} />;
    case 'select':
      return <SelectField field={field} />;
    case 'number':
      return <NumberField field={field} />;
    case 'text':
      return <TextField field={field} />;
  }
}

// ─── Module Settings Section ───

export function ModuleSettingsSection() {
  const { t } = useTranslation();
  const moduleSettings = registry.getSettings();

  if (moduleSettings.length === 0) return null;

  return (
    <FormSection
      id="module-settings"
      title={t('settingsPage.moduleSettings')}
      description=""
      icon={Puzzle}
      delay={15}
    >
      <div className="space-y-6">
        {moduleSettings.map(({ module, sections }) =>
          sections.map((section) => (
            <div key={`${module.id}-${section.titleKey}`} className="space-y-1">
              <Label className="px-3 text-xs font-medium text-muted-foreground">
                {t(section.titleKey)}
              </Label>
              <div className="space-y-0.5">
                {section.fields.map((field) => (
                  <SettingFieldRow key={field.key} field={field} />
                ))}
              </div>
            </div>
          )),
        )}
      </div>
    </FormSection>
  );
}
