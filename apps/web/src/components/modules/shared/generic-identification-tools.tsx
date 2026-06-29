import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlaskConical, Hash, Loader2, Search, Sparkles, X } from 'lucide-react';

import { SidebarSection } from '@/components/modules/layout/module-sidebar';
import { BooleanToggle, ToggleButton } from '@/components/modules/shared';
import { Button, Input } from '@/components/ui';

// ═══════════════════════════════════════════════════════════════════════════
// GENERIC IDENTIFICATION TOOLS - Configurable identification component
// ═══════════════════════════════════════════════════════════════════════════

export interface ProfileField {
  key: string;
  type: 'toggle' | 'boolean' | 'select';
  label: string;
  options?: {
    value: string | boolean;
    label: string;
    variant?: 'default' | 'positive' | 'negative';
  }[];
}

export interface ProfileSection {
  label: string;
  fields: ProfileField[];
}

export interface IdentificationConfig {
  profileSections: ProfileSection[];
  profileSectionTitle: string;
  apiCodeLabel: string;
  apiCodePlaceholder: string;
  apiCodeValidator: (code: string) => boolean;
  apiCodeTransform: (code: string) => string;
}

interface GenericIdentificationToolsProps {
  readonly config: IdentificationConfig;
  readonly onResults?: (results: unknown[]) => void;
  readonly onAction?: () => void;
  readonly useIdentifyByProfile: () => {
    mutate: (
      profile: Record<string, unknown>,
      options?: { onSuccess?: (data: unknown) => void },
    ) => void;
    isPending: boolean;
  };
  readonly useIdentifyByApiCode: () => {
    mutate: (
      code: string,
      options?: { onSuccess?: (data: unknown) => void; onError?: () => void },
    ) => void;
    isPending: boolean;
  };
}

export function GenericIdentificationTools({
  config,
  onResults,
  onAction,
  useIdentifyByProfile,
  useIdentifyByApiCode,
}: GenericIdentificationToolsProps) {
  const { t } = useTranslation();

  return (
    <>
      <SidebarSection
        title={config.profileSectionTitle ?? t('common.identificationProfile')}
        icon={FlaskConical}
        defaultOpen={false}
      >
        <ProfileIdentifier
          config={config}
          onResults={onResults}
          onAction={onAction}
          useIdentifyByProfile={useIdentifyByProfile}
        />
      </SidebarSection>

      <SidebarSection title={t('common.apiCode')} icon={Hash} defaultOpen={false}>
        <ApiCodeIdentifier
          config={config}
          onResults={onResults}
          onAction={onAction}
          useIdentifyByApiCode={useIdentifyByApiCode}
        />
      </SidebarSection>
    </>
  );
}

// ─── Profile Identifier ───
interface ProfileIdentifierProps {
  readonly config: IdentificationConfig;
  readonly onResults?: (results: unknown[]) => void;
  readonly onAction?: () => void;
  readonly useIdentifyByProfile: () => {
    mutate: (
      profile: Record<string, unknown>,
      options?: { onSuccess?: (data: unknown) => void },
    ) => void;
    isPending: boolean;
  };
}

interface ToggleFieldOptionsProps {
  readonly field: ProfileField;
  readonly profile: Record<string, unknown>;
  readonly onToggle: (key: string, value: unknown) => void;
}

function ToggleFieldOptions({ field, profile, onToggle }: ToggleFieldOptionsProps) {
  return (
    <>
      {field.options?.map((option) => (
        <ToggleButton
          key={`${field.key}-${option.value}`}
          active={profile[field.key] === option.value}
          onClick={() => onToggle(field.key, option.value)}
          variant={option.variant}
          size="sm"
        >
          {option.label}
        </ToggleButton>
      ))}
    </>
  );
}

function ProfileIdentifier({
  config,
  onResults,
  onAction,
  useIdentifyByProfile,
}: ProfileIdentifierProps) {
  const { t } = useTranslation();
  const [profile, setProfile] = useState<Record<string, unknown>>({});
  const { mutate: identify, isPending } = useIdentifyByProfile();

  const handleToggle = (key: string, value: unknown) => {
    setProfile((prev) => {
      const currentValue = prev[key];
      // Three-state toggle: undefined -> value -> undefined
      if (currentValue === undefined) return { ...prev, [key]: value };
      if (currentValue === value) return { ...prev, [key]: undefined };
      return { ...prev, [key]: value };
    });
  };

  const handleBooleanToggle = (key: string, value: boolean | undefined) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = () => {
    identify(profile, {
      onSuccess: (data) => {
        if (Array.isArray(data)) onResults?.(data);
        onAction?.();
      },
    });
    // Close immediately for UX responsiveness
    onAction?.();
  };

  const handleReset = () => {
    setProfile({});
    onAction?.();
  };

  const activeCount = Object.values(profile).filter((v) => v !== undefined).length;

  return (
    <div className="space-y-4">
      {config.profileSections.map((section, sectionIdx) => {
        const toggleFields = section.fields.filter((f) => f.type === 'toggle');
        const booleanFields = section.fields.filter((f) => f.type === 'boolean');
        return (
          // fieldset/legend so the section heading labels its group of toggle
          // buttons for assistive tech (WCAG 1.3.1 / 3.3.2), mirroring filter-panel.
          <fieldset key={sectionIdx} className="space-y-2 border-0 p-0">
            <legend className="text-xs font-medium text-muted-foreground">{section.label}</legend>

            {/* Toggle fields */}
            {toggleFields.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {toggleFields.map((field) => (
                  <ToggleFieldOptions
                    key={field.key}
                    field={field}
                    profile={profile}
                    onToggle={handleToggle}
                  />
                ))}
              </div>
            )}

            {/* Boolean fields */}
            {booleanFields.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {booleanFields.map((field) => {
                  const fieldValue = profile[field.key];
                  return (
                    <BooleanToggle
                      key={field.key}
                      label={field.label}
                      value={typeof fieldValue === 'boolean' ? fieldValue : undefined}
                      onChange={(val) => handleBooleanToggle(field.key, val)}
                    />
                  );
                })}
              </div>
            )}
          </fieldset>
        );
      })}

      {/* Actions */}
      <div className="flex flex-col gap-2 pt-2">
        <Button
          onClick={() => void handleSubmit()}
          disabled={isPending || activeCount === 0}
          className="w-full"
          size="sm"
        >
          {isPending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="mr-2 h-4 w-4" />
          )}
          {t('common.identify')} ({activeCount})
        </Button>
        {activeCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="w-full text-muted-foreground hover:text-foreground"
          >
            <X className="mr-2 h-3 w-3" />
            {t('common.clearProfile')}
          </Button>
        )}
      </div>
    </div>
  );
}

// ─── API Code Identifier ───
interface ApiCodeIdentifierProps {
  readonly config: IdentificationConfig;
  readonly onResults?: (results: unknown[]) => void;
  readonly onAction?: () => void;
  readonly useIdentifyByApiCode: () => {
    mutate: (
      code: string,
      options?: { onSuccess?: (data: unknown) => void; onError?: () => void },
    ) => void;
    isPending: boolean;
  };
}

function ApiCodeIdentifier({
  config,
  onResults,
  onAction,
  useIdentifyByApiCode,
}: ApiCodeIdentifierProps) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const { mutate: identify, isPending } = useIdentifyByApiCode();

  const handleSubmit = (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isValidCode) {
      identify(code, {
        onSuccess: (data) => {
          // identifyByApiCode resolves to a list (an API code can match several).
          onResults?.(Array.isArray(data) ? data : [data]);
          onAction?.();
        },
        onError: () => {
          // Propagate an empty result so the UI can show "no results"
          onResults?.([]);
          onAction?.();
        },
      });
    } else {
      onAction?.();
    }
  };

  const handleCodeChange = (value: string) => {
    const transformed = config.apiCodeTransform ? config.apiCodeTransform(value) : value;
    setCode(transformed);
  };

  const isValidCode = config.apiCodeValidator ? config.apiCodeValidator(code) : code.length >= 3;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <label
          htmlFor="identification-api-code"
          className="text-xs font-medium text-muted-foreground"
        >
          {config.apiCodeLabel ?? t('scientific.apiCode')}
        </label>
        <Input
          id="identification-api-code"
          type="text"
          value={code}
          onChange={(e) => handleCodeChange(e.target.value)}
          placeholder={config.apiCodePlaceholder ?? t('common.enterCode')}
          className="font-mono"
        />
        {code && !isValidCode && (
          <p className="text-xs text-muted-foreground">{t('common.invalidCode')}</p>
        )}
      </div>

      <Button type="submit" disabled={isPending || !isValidCode} className="w-full" size="sm">
        {isPending ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Search className="mr-2 h-4 w-4" />
        )}
        {t('common.identify')}
      </Button>
    </form>
  );
}
