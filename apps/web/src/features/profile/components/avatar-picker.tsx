import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, X } from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage, Button } from '@/components/ui';
import { cn } from '@/lib/utils';
import { getAvatarUrl } from '@/stores/auth-store';

// `labelKey` carries a literal i18n key (the allowed config-object pattern, not
// interpolation) so each avatar choice has an accessible name (WCAG 2.2 SC 4.1.2).
const PREDEFINED_AVATARS = [
  { id: 'bottts-microscope', category: 'bottts', labelKey: 'profile.avatars.microscope' },
  { id: 'bottts-bacteria', category: 'bottts', labelKey: 'profile.avatars.bacteria' },
  { id: 'bottts-molecule', category: 'bottts', labelKey: 'profile.avatars.molecule' },
  { id: 'bottts-mushroom', category: 'bottts', labelKey: 'profile.avatars.mushroom' },
  { id: 'bottts-dna', category: 'bottts', labelKey: 'profile.avatars.dna' },
  { id: 'bottts-erlenmeyer', category: 'bottts', labelKey: 'profile.avatars.erlenmeyer' },
  { id: 'bottts-cell', category: 'bottts', labelKey: 'profile.avatars.cell' },
  { id: 'bottts-neuron', category: 'bottts', labelKey: 'profile.avatars.neuron' },
  { id: 'emoji-scientist', category: 'emoji', labelKey: 'profile.avatars.scientist' },
  { id: 'emoji-atom', category: 'emoji', labelKey: 'profile.avatars.atom' },
  { id: 'emoji-virus', category: 'emoji', labelKey: 'profile.avatars.virus' },
  { id: 'emoji-chemistry', category: 'emoji', labelKey: 'profile.avatars.chemistry' },
  { id: 'emoji-petri', category: 'emoji', labelKey: 'profile.avatars.petri' },
  { id: 'emoji-pipette', category: 'emoji', labelKey: 'profile.avatars.pipette' },
] as const;

// The picker renders one grid per avatar category; they differ only in the
// category id and the heading label, so the section is data-driven (avoids the
// two byte-identical JSX grids that used to live inline).
const AVATAR_CATEGORIES = [
  { category: 'bottts', labelKey: 'profile.avatarCategoryRobots' },
  { category: 'emoji', labelKey: 'profile.avatarCategoryEmojis' },
] as const;

interface AvatarPickerProps {
  currentAvatarId?: string | null;
  onSelect: (avatarId: string | null) => void;
  onClose: () => void;
  isLoading?: boolean;
}

export function AvatarPicker({
  currentAvatarId,
  onSelect,
  onClose,
  isLoading,
}: Readonly<AvatarPickerProps>) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<string | null>(currentAvatarId ?? null);

  const handleConfirm = () => {
    onSelect(selected);
  };

  return (
    <div className="animate-in space-y-4 rounded-xl border border-border/40 glass-overlay p-4 shadow-2xl duration-200 fade-in slide-in-from-top-2">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">{t('profile.pickAvatar')}</h3>
        <button
          onClick={onClose}
          aria-label={t('common.close')}
          className="text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {AVATAR_CATEGORIES.map(({ category, labelKey }) => (
        <div key={category} className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">{t(labelKey)}</p>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {PREDEFINED_AVATARS.filter((a) => a.category === category).map((avatar) => (
              <button
                key={avatar.id}
                onClick={() => setSelected(avatar.id)}
                aria-label={t(avatar.labelKey)}
                aria-pressed={selected === avatar.id}
                className={cn(
                  'relative rounded-lg p-1 transition-all duration-150',
                  'hover:scale-105 hover:bg-muted/50',
                  selected === avatar.id
                    ? 'bg-primary/10 ring-2 ring-primary/40'
                    : 'ring-1 ring-border/30',
                )}
              >
                <Avatar className="h-12 w-12">
                  <AvatarImage src={getAvatarUrl(avatar.id)} alt="" />
                  <AvatarFallback>?</AvatarFallback>
                </Avatar>
                {selected === avatar.id && (
                  <div className="absolute -top-1 -right-1 rounded-full bg-primary p-0.5 ring-2 ring-card">
                    <Check className="h-2.5 w-2.5 text-background" />
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      ))}

      {/* Actions */}
      <div className="flex items-center justify-between pt-1">
        <Button
          variant="ghost"
          size="sm"
          className="text-xs text-muted-foreground"
          onClick={() => setSelected(null)}
          disabled={!selected}
        >
          {t('profile.removeAvatar')}
        </Button>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            size="sm"
            onClick={() => void handleConfirm()}
            disabled={Boolean(isLoading) || selected === (currentAvatarId ?? null)}
          >
            {t('profile.save')}
          </Button>
        </div>
      </div>
    </div>
  );
}
