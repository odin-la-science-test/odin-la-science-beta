import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Building2, ChevronDown, Folder, Globe, Lock, Plus, Settings } from 'lucide-react';

import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui';
import type { Collection } from '@/features/collections';
import { useCollections, useCreateCollection, useDefaultCollection } from '@/features/collections';
import { cn } from '@/lib/utils';
import { useModuleCollectionStore } from '@/stores';

import { CollectionSettingsPanel } from './collection-settings-dialog';

interface CollectionSelectorProps {
  moduleKey: string;
  className?: string;
}

export function CollectionSelector({ moduleKey, className }: Readonly<CollectionSelectorProps>) {
  const { t } = useTranslation();
  const [settingsOpen, setSettingsOpen] = useState(false);

  const activeId = useModuleCollectionStore((s) => s.activeCollectionIds[moduleKey] ?? null);
  const setActive = useModuleCollectionStore((s) => s.setActiveCollection);

  const { data: collections = [] } = useCollections(moduleKey);
  const { data: defaultCollection } = useDefaultCollection(moduleKey);
  const createMutation = useCreateCollection();

  // Find the active collection, fallback to default
  const activeCollection = collections.find((c) => c.id === activeId) ?? defaultCollection ?? null;

  const getVisibilityIcon = (visibility: string) => {
    switch (visibility) {
      case 'PUBLIC':
        return <Globe className="h-3 w-3 text-muted-foreground" />;
      case 'TEAM':
        return <Building2 className="h-3 w-3 text-muted-foreground" />;
      default:
        return <Lock className="h-3 w-3 text-muted-foreground" />;
    }
  };

  const handleSelect = (collection: Collection) => {
    setActive(moduleKey, collection.id);
  };

  const handleCreate = () => {
    createMutation.mutate(
      { name: t('collections.selector.default'), moduleId: moduleKey },
      {
        onSuccess: (created) => {
          setActive(moduleKey, created.id);
        },
      },
    );
  };

  // If only one collection (the default), show as static label + settings gear
  if (collections.length <= 1 && !createMutation.isPending) {
    return (
      <>
        <div className={cn('flex items-center gap-2 text-sm text-muted-foreground', className)}>
          <Folder className="h-4 w-4" />
          <span className="max-w-[200px] truncate">
            {activeCollection && !activeCollection.defaultCollection
              ? activeCollection.name
              : t('collections.selector.default')}
          </span>
          {activeCollection && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  onClick={() => setSettingsOpen(true)}
                  className="rounded p-0.5 transition-colors hover:bg-muted/50"
                  aria-label={t('collections.settings.title')}
                >
                  <Settings className="h-3.5 w-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent>{t('collections.settings.title')}</TooltipContent>
            </Tooltip>
          )}
        </div>
        {activeCollection && (
          <CollectionSettingsPanel
            collection={activeCollection}
            isOpen={settingsOpen}
            onClose={() => setSettingsOpen(false)}
          />
        )}
      </>
    );
  }

  return (
    <>
      <div className={cn('flex items-center gap-1', className)}>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="flex h-auto items-center gap-2 px-2 py-1 text-sm font-normal"
            >
              <Folder className="h-4 w-4 text-primary" />
              <span className="max-w-[200px] truncate">
                {activeCollection && !activeCollection.defaultCollection
                  ? activeCollection.name
                  : t('collections.selector.default')}
              </span>
              <ChevronDown className="h-3 w-3 text-muted-foreground" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-64">
            {collections.map((collection) => (
              <DropdownMenuItem
                key={collection.id}
                onClick={() => handleSelect(collection)}
                className={cn(
                  collection.id === (activeId ?? defaultCollection?.id) &&
                    'bg-primary/10 text-primary',
                )}
              >
                <Folder className="h-4 w-4 shrink-0" />
                {/* Default collections carry the backend name 'Default - <moduleKey>',
                    which leaks the internal view-slug (e.g. 'admin-support') into the
                    UI. Show the localized label instead (#463). */}
                <span className="flex-1 truncate">
                  {collection.defaultCollection
                    ? t('collections.selector.default')
                    : collection.name}
                </span>
                {getVisibilityIcon(collection.visibility)}
                {collection.defaultCollection && (
                  <span className="text-[10px] text-muted-foreground uppercase">
                    {t('collections.selector.defaultBadge')}
                  </span>
                )}
                {/* Read-only system reference catalog (AgDR-LOCAL-0046 §6): a lock
                    cue so the disabled edit affordances aren't a surprise. */}
                {collection.system && (
                  <Lock
                    className="h-3 w-3 shrink-0 text-muted-foreground"
                    aria-label={t('collections.selector.readOnly')}
                  />
                )}
              </DropdownMenuItem>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => void handleCreate()}>
              <Plus className="h-4 w-4" />
              <span>{t('collections.selector.new')}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Settings gear — opens collection settings in sidebar */}
        {activeCollection && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={() => setSettingsOpen(true)}
                className="rounded p-1 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-foreground"
              >
                <Settings className="h-3.5 w-3.5" />
              </button>
            </TooltipTrigger>
            <TooltipContent>{t('collections.settings.title')}</TooltipContent>
          </Tooltip>
        )}
      </div>

      {activeCollection && (
        <CollectionSettingsPanel
          collection={activeCollection}
          isOpen={settingsOpen}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </>
  );
}
