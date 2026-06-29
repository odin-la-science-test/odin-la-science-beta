import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Building2, GitFork, Globe, Lock, Settings, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { Button, ConfirmActionDialog, Input } from '@/components/ui';
import type {
  Collection,
  CollectionEditPolicy,
  CollectionVisibility,
} from '@/features/collections';
import {
  useDeleteCollection,
  useForkCollection,
  useUpdateCollection,
} from '@/features/collections';
import { useFocusTrap } from '@/hooks/use-focus-trap';
import { useInlineAutoSave } from '@/hooks/use-inline-auto-save';
import { useIsDesktop } from '@/hooks/use-is-desktop';
import { toast } from '@/hooks/use-toast';
import { useAuthStore, useModuleCollectionStore } from '@/stores';
import { usePanelRegistryStore } from '@/stores/panel-registry-store';

import { CollectionMembersSection } from './collection-members-section';
import { DangerZone } from './danger-zone';
import { DeleteButton } from './delete-button';
import { SidebarFormBody, SidebarFormField } from './sidebar-form-components';

// ═══════════════════════════════════════════════════════════════════════════
// COLLECTION SETTINGS PANEL — docks in the SECONDARY (right inspector) zone on
// desktop, like the detail panel, by declaring itself to the shell (AgDR-LOCAL-
// 0024/0026: the panel says what it is, the shell places it). It shares the
// inspector slot with the record detail — opening settings takes the slot,
// closing it restores the detail. On mobile it falls back to the self-managed
// slide-in overlay (the registration effect early-returns on !isDesktop).
// Registering into `primary` was the original divergence: sidebar-less modules
// have no primary portal target, so it wrongly rendered the mobile overlay on
// desktop.
//
// Apply-direct (AgDR-0202 settings extension): no Save/Cancel footer. The name
// auto-saves on blur via the shared inline-edit hook; visibility / edit-policy /
// forkable apply on interaction. Widening access (toward TEAM/PUBLIC or a more
// permissive edit policy) routes through a confirmation; deletion lives in a
// Danger Zone behind the shared confirm. Closing (X/Esc) never discards — there
// is nothing pending.
// ═══════════════════════════════════════════════════════════════════════════

const SETTINGS_PANEL_ID = 'collection-settings';

// Access ladders (narrow → wide). Moving up a ladder widens access and is
// gated by a confirmation; moving down or sideways applies immediately.
const VISIBILITY_RANK: Record<CollectionVisibility, number> = {
  PRIVATE: 0,
  TEAM: 1,
  PUBLIC: 2,
};
const EDIT_POLICY_RANK: Record<CollectionEditPolicy, number> = {
  OWNER_ONLY: 0,
  COLLABORATORS: 1,
  TEAM: 2,
};

interface NameForm {
  name: string;
}

interface CollectionSettingsPanelProps {
  readonly collection: Collection;
  readonly isOpen: boolean;
  readonly onClose: () => void;
}

export function CollectionSettingsPanel({
  collection,
  isOpen,
  onClose,
}: CollectionSettingsPanelProps) {
  const { t } = useTranslation();
  const [visibility, setVisibility] = useState<CollectionVisibility>(collection.visibility);
  const [editPolicy, setEditPolicy] = useState<CollectionEditPolicy>(collection.editPolicy);
  const [forkable, setForkable] = useState(collection.forkable);
  // Pending widening change awaiting confirmation (null when none).
  const [pendingWiden, setPendingWiden] = useState<
    | { kind: 'visibility'; value: CollectionVisibility }
    | { kind: 'editPolicy'; value: CollectionEditPolicy }
    | null
  >(null);
  const isDesktop = useIsDesktop();
  const titleId = useId();
  const mobileOverlayRef = useRef<HTMLDivElement>(null);

  const registerPanel = usePanelRegistryStore((s) => s.registerPanel);
  const unregisterPanel = usePanelRegistryStore((s) => s.unregisterPanel);
  const addToZone = usePanelRegistryStore((s) => s.addToZone);
  const removeFromZone = usePanelRegistryStore((s) => s.removeFromZone);
  const portalTarget = usePanelRegistryStore((s) => s.getPortalTarget(SETTINGS_PANEL_ID, 'main'));

  const updateMutation = useUpdateCollection();
  const deleteMutation = useDeleteCollection();
  const forkMutation = useForkCollection();

  // Member management is creator-only (AgDR-LOCAL-0023: explicit grants are
  // owned by the collection's creator; auth-store user.id is a string).
  const currentUser = useAuthStore((s) => s.user);
  const setActiveCollection = useModuleCollectionStore((s) => s.setActiveCollection);
  const isCreator =
    currentUser != null &&
    collection.createdById != null &&
    Number(currentUser.id) === collection.createdById;

  // A `system:true` reference catalog is OLS-managed (AgDR-LOCAL-0046): its name +
  // sharing settings are platform-fixed and the backend rejects any edit, EVEN from
  // the bootstrap user who is its `createdById` in a single-tenant deployment. So
  // management controls gate on `canManage`, not raw `isCreator` — forking stays the
  // only tenant write path (the Fork button below is intentionally NOT gated by it).
  const canManage = isCreator && !collection.system;

  // ── Name: inline auto-save on blur via the shared primitive ──
  const nameForm = useForm<NameForm>({ defaultValues: { name: collection.name } });
  const { handleFieldBlur, saveStatus } = useInlineAutoSave<NameForm, { name: string }>({
    form: nameForm,
    updateMutation,
    entityId: collection.id,
    entityValues: { name: collection.name },
    enabled: canManage,
  });
  const nameRegister = nameForm.register('name');

  // Apply an imperative control immediately; revert local state + surface the
  // failure on error (parity with the name path's inline-auto-save toast — a
  // silent snap-back leaves the user with no idea the change was rejected).
  const applyChange = (
    data: Parameters<typeof updateMutation.mutate>[0]['data'],
    revert: () => void,
  ) => {
    updateMutation.mutate(
      { id: collection.id, data },
      {
        onError: () => {
          revert();
          toast({ title: t('common.saveError'), variant: 'destructive' });
        },
      },
    );
  };

  const selectVisibility = (value: CollectionVisibility) => {
    if (value === visibility) return;
    if (VISIBILITY_RANK[value] > VISIBILITY_RANK[visibility]) {
      setPendingWiden({ kind: 'visibility', value });
      return;
    }
    const prev = visibility;
    setVisibility(value);
    applyChange({ visibility: value }, () => setVisibility(prev));
  };

  const selectEditPolicy = (value: CollectionEditPolicy) => {
    if (value === editPolicy) return;
    if (EDIT_POLICY_RANK[value] > EDIT_POLICY_RANK[editPolicy]) {
      setPendingWiden({ kind: 'editPolicy', value });
      return;
    }
    const prev = editPolicy;
    setEditPolicy(value);
    applyChange({ editPolicy: value }, () => setEditPolicy(prev));
  };

  const confirmWiden = () => {
    if (!pendingWiden) return;
    if (pendingWiden.kind === 'visibility') {
      const prev = visibility;
      setVisibility(pendingWiden.value);
      applyChange({ visibility: pendingWiden.value }, () => setVisibility(prev));
    } else {
      const prev = editPolicy;
      setEditPolicy(pendingWiden.value);
      applyChange({ editPolicy: pendingWiden.value }, () => setEditPolicy(prev));
    }
    setPendingWiden(null);
  };

  // forkable on/off only changes whether existing-access users may duplicate —
  // it does not expose content to new people, so it applies without a gate.
  const toggleForkable = () => {
    const next = !forkable;
    setForkable(next);
    applyChange({ forkable: next }, () => setForkable(!next));
  };

  // Register/unregister panel in sidebar when open/close
  useEffect(() => {
    if (!isDesktop) return;
    if (isOpen) {
      const zone = usePanelRegistryStore.getState().getZoneForPanel(SETTINGS_PANEL_ID, 'secondary');
      registerPanel({
        id: SETTINGS_PANEL_ID,
        label: t('collections.settings.title'),
        icon: 'settings',
        category: 'module',
        zone,
        defaultZone: 'secondary',
        priority: 5,
        isPortal: true,
      });
      addToZone(zone, SETTINGS_PANEL_ID);
    } else {
      const zone = usePanelRegistryStore.getState().getZoneForPanel(SETTINGS_PANEL_ID, 'secondary');
      removeFromZone(zone, SETTINGS_PANEL_ID);
      unregisterPanel(SETTINGS_PANEL_ID);
    }
  }, [isOpen, isDesktop, registerPanel, unregisterPanel, addToZone, removeFromZone, t]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      const zone = usePanelRegistryStore.getState().getZoneForPanel(SETTINGS_PANEL_ID, 'secondary');
      usePanelRegistryStore.getState().removeFromZone(zone, SETTINGS_PANEL_ID);
      usePanelRegistryStore.getState().unregisterPanel(SETTINGS_PANEL_ID);
    };
  }, []);

  // Re-seed local control state only when a DIFFERENT collection is opened —
  // keyed on the id, not the object identity. The co-located member section's
  // mutations invalidate ['collections'], handing back a fresh `collection`
  // object on every settle; depending on that identity would clobber an
  // in-flight optimistic toggle with a stale pre-PATCH value. The local state
  // is the source of truth while the same collection stays open (the name form
  // resets itself inside the inline-auto-save hook on the same id basis).
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- re-seed control state when switching collections
    setVisibility(collection.visibility);
    setEditPolicy(collection.editPolicy);
    setForkable(collection.forkable);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- intentionally keyed on identity (id), not the refetched object
  }, [collection.id]);

  // Escape to close
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  // a11y: focus the mobile overlay on open (desktop renders into the sidebar, not a dialog)
  useEffect(() => {
    if (isOpen && !isDesktop) mobileOverlayRef.current?.focus();
  }, [isOpen, isDesktop]);

  // a11y (#328): the mobile overlay is a hand-rolled motion.div dialog (not the
  // shared Base-UI Dialog), so it needs an explicit focus trap to honour its
  // aria-modal="true" — otherwise Tab escapes into the inert background (WCAG
  // 2.4.3). The trap also restores focus to the trigger on close.
  useFocusTrap(mobileOverlayRef, isOpen && !isDesktop);

  const handleDelete = () => {
    if (collection.defaultCollection) return;
    deleteMutation.mutate(collection.id, { onSuccess: () => onClose() });
  };

  const handleFork = () => {
    forkMutation.mutate(
      { id: collection.id },
      {
        onSuccess: (fork) => {
          toast({ title: t('collections.fork.success') });
          // Switch the module's active collection to the fresh fork
          setActiveCollection(collection.moduleId, fork.id);
          onClose();
        },
        onError: () => {
          toast({ title: t('collections.fork.error'), variant: 'destructive' });
        },
      },
    );
  };

  const visibilityOptions: { value: CollectionVisibility; icon: typeof Globe; labelKey: string }[] =
    [
      { value: 'PRIVATE', icon: Lock, labelKey: 'collections.visibility.PRIVATE' },
      { value: 'TEAM', icon: Building2, labelKey: 'collections.visibility.TEAM' },
      { value: 'PUBLIC', icon: Globe, labelKey: 'collections.visibility.PUBLIC' },
    ];

  const editPolicyOptions: { value: CollectionEditPolicy; labelKey: string }[] = [
    { value: 'OWNER_ONLY', labelKey: 'collections.editPolicy.OWNER_ONLY' },
    { value: 'COLLABORATORS', labelKey: 'collections.editPolicy.COLLABORATORS' },
    { value: 'TEAM', labelKey: 'collections.editPolicy.TEAM' },
  ];

  const widenDescription = useMemo(() => {
    if (!pendingWiden) return undefined;
    return t('collections.settings.widenConfirmDescription');
  }, [pendingWiden, t]);

  // ── Form content (shared between desktop sidebar and mobile overlay) ──
  const formContent = (
    <>
      {/* Header */}
      <div className="flex shrink-0 items-center justify-between border-b border-border/50 px-4 py-3">
        <div className="flex items-center gap-2">
          <Settings className="h-4 w-4 text-primary" />
          <h2 id={titleId} className="text-sm font-semibold">
            {t('collections.settings.title')}
          </h2>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label={t('common.close')}>
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Form */}
      <SidebarFormBody>
        {collection.system ? (
          <p className="text-xs text-muted-foreground">{t('collections.settings.systemManaged')}</p>
        ) : (
          !isCreator && (
            <p className="text-xs text-muted-foreground">{t('collections.settings.readOnly')}</p>
          )
        )}

        <SidebarFormField label={t('collections.settings.name')} saveStatus={saveStatus}>
          <Input
            {...nameRegister}
            onBlur={(e) => {
              void nameRegister.onBlur(e);
              handleFieldBlur('name');
            }}
            disabled={!canManage}
          />
        </SidebarFormField>

        <SidebarFormField label={t('collections.settings.visibility')}>
          <div className="flex flex-col gap-1.5">
            {visibilityOptions.map((opt) => {
              const Icon = opt.icon;
              const isSelected = visibility === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => selectVisibility(opt.value)}
                  disabled={!canManage}
                  aria-pressed={isSelected}
                  className={`flex items-center gap-2 rounded-md px-3 py-2 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    isSelected
                      ? 'border border-primary/30 bg-primary/10 text-primary'
                      : 'border border-transparent bg-muted/30 text-muted-foreground hover:bg-muted/50'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  {t(opt.labelKey)}
                </button>
              );
            })}
          </div>
        </SidebarFormField>

        <SidebarFormField label={t('collections.settings.editPolicy')}>
          <div className="flex flex-col gap-1.5">
            {editPolicyOptions.map((opt) => {
              const isSelected = editPolicy === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => selectEditPolicy(opt.value)}
                  disabled={!canManage}
                  aria-pressed={isSelected}
                  className={`flex items-center gap-2 rounded-md px-3 py-2 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                    isSelected
                      ? 'border border-primary/30 bg-primary/10 text-primary'
                      : 'border border-transparent bg-muted/30 text-muted-foreground hover:bg-muted/50'
                  }`}
                >
                  {t(opt.labelKey)}
                </button>
              );
            })}
          </div>
        </SidebarFormField>

        <SidebarFormField label={t('collections.settings.forkable')}>
          <button
            type="button"
            onClick={toggleForkable}
            disabled={!canManage}
            aria-pressed={forkable}
            className={`flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
              forkable
                ? 'border border-primary/30 bg-primary/10 text-primary'
                : 'border border-transparent bg-muted/30 text-muted-foreground hover:bg-muted/50'
            }`}
          >
            {forkable ? t('common.yes') : t('common.no')}
          </button>
        </SidebarFormField>

        {canManage && (
          <SidebarFormField label={t('collections.settings.members')}>
            <CollectionMembersSection collectionId={collection.id} />
          </SidebarFormField>
        )}

        {collection.forkable && (
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={() => void handleFork()}
            disabled={forkMutation.isPending}
          >
            <GitFork className="mr-1.5 h-3.5 w-3.5 shrink-0" />
            <span className="min-w-0 truncate">{t('collections.selector.fork')}</span>
          </Button>
        )}

        {canManage && !collection.defaultCollection && (
          <DangerZone>
            <DeleteButton
              label={t('common.delete')}
              onClick={() => void handleDelete()}
              disabled={deleteMutation.isPending}
              confirmTitle={t('common.deleteConfirmTitle')}
              confirmDescription={t('collections.settings.deleteConfirmDescription')}
              className="w-full justify-center"
            />
          </DangerZone>
        )}
      </SidebarFormBody>

      <ConfirmActionDialog
        open={pendingWiden !== null}
        onOpenChange={(open) => !open && setPendingWiden(null)}
        title={t('collections.settings.widenConfirmTitle')}
        description={widenDescription}
        confirmLabel={t('common.confirm')}
        onConfirm={confirmWiden}
      />
    </>
  );

  if (!isOpen) return null;

  // ── Desktop: render into sidebar via portal ──
  if (isDesktop && portalTarget) {
    return createPortal(
      <div className="flex h-full flex-col overflow-hidden">{formContent}</div>,
      portalTarget,
    );
  }

  // ── Mobile: slide-in overlay ──
  return (
    <>
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-background/60"
          onClick={onClose}
        />
      </AnimatePresence>

      <AnimatePresence>
        <motion.div
          ref={mobileOverlayRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          tabIndex={-1}
          initial={{ x: '100%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '100%', opacity: 0 }}
          transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          className="fixed top-0 right-0 bottom-0 z-50 flex w-full max-w-sm flex-col border-l border-border/50 glass-overlay shadow-2xl focus:outline-none"
        >
          {formContent}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
