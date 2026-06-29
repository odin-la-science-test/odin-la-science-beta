import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, UserMinus, X } from 'lucide-react';

import { Button, Input } from '@/components/ui';
import type { CollectionRole } from '@/features/collections';
import { useAddMember, useCollectionMembers, useRemoveMember } from '@/features/collections';
import { useSearchUsers } from '@/hooks/use-search-users';
import { toast } from '@/hooks/use-toast';

// ═══════════════════════════════════════════════════════════════════════════
// COLLECTION MEMBERS SECTION — per-collection member management
// (AgDR-LOCAL-0023: explicit VIEWER/EDITOR grants on an org-owned collection).
//
// Rendered inside CollectionSettingsPanel, creator-only. Lists the current
// members, removes one per-row, and adds a new one via the existing user
// search (email / name lookup) + a VIEWER/EDITOR role pick.
// ═══════════════════════════════════════════════════════════════════════════

interface SelectedUser {
  id: number;
  label: string;
}

const ROLE_OPTIONS: { value: CollectionRole; labelKey: string }[] = [
  { value: 'VIEWER', labelKey: 'collections.role.VIEWER' },
  { value: 'EDITOR', labelKey: 'collections.role.EDITOR' },
];

const ROLE_LABEL_KEYS: Record<CollectionRole, string> = {
  VIEWER: 'collections.role.VIEWER',
  EDITOR: 'collections.role.EDITOR',
};

interface CollectionMembersSectionProps {
  readonly collectionId: number;
}

export function CollectionMembersSection({ collectionId }: CollectionMembersSectionProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<SelectedUser | null>(null);
  const [role, setRole] = useState<CollectionRole>('VIEWER');

  const { data: members = [], isLoading } = useCollectionMembers(collectionId);
  const { data: userResults = [] } = useSearchUsers(search);
  const addMutation = useAddMember();
  const removeMutation = useRemoveMember();

  // Don't offer users that are already members
  const candidates = userResults.filter((u) => !members.some((m) => m.userId === u.id));

  const handleAdd = () => {
    if (!selectedUser) return;
    addMutation.mutate(
      { collectionId, data: { userId: selectedUser.id, role } },
      {
        onSuccess: () => {
          toast({ title: t('collections.members.added') });
          setSelectedUser(null);
          setSearch('');
          setRole('VIEWER');
        },
        onError: () => {
          toast({ title: t('collections.members.addError'), variant: 'destructive' });
        },
      },
    );
  };

  const handleRemove = (userId: number) => {
    removeMutation.mutate(
      { collectionId, userId },
      {
        onSuccess: () => {
          toast({ title: t('collections.members.removed') });
        },
        onError: () => {
          toast({ title: t('collections.members.removeError'), variant: 'destructive' });
        },
      },
    );
  };

  let membersContent;
  if (isLoading) {
    membersContent = <p className="text-xs text-muted-foreground">{t('common.loading')}</p>;
  } else if (members.length === 0) {
    membersContent = (
      <p className="text-xs text-muted-foreground">{t('collections.members.empty')}</p>
    );
  } else {
    membersContent = (
      <ul className="flex flex-col gap-1.5">
        {members.map((member) => (
          <li
            key={member.id}
            className="flex items-center gap-2 rounded-md border border-transparent bg-muted/30 px-3 py-2 text-xs"
          >
            <span className="flex-1 truncate">
              {t('collections.members.user', { id: member.userId })}
            </span>
            <span className="shrink-0 text-muted-foreground">
              {t(ROLE_LABEL_KEYS[member.role])}
            </span>
            <button
              type="button"
              onClick={() => handleRemove(member.userId)}
              disabled={removeMutation.isPending}
              aria-label={t('collections.members.remove')}
              className="shrink-0 rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted/50 hover:text-destructive"
            >
              <UserMinus className="h-3.5 w-3.5" />
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {/* ── Current members ── */}
      {membersContent}

      {/* ── Add member: user lookup + role pick ── */}
      <div className="flex flex-col gap-1.5">
        {selectedUser ? (
          <div className="flex items-center gap-2 rounded-md border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-primary">
            <span className="flex-1 truncate">{selectedUser.label}</span>
            <button
              type="button"
              onClick={() => setSelectedUser(null)}
              aria-label={t('common.cancel')}
              className="shrink-0 rounded p-0.5 transition-colors hover:bg-muted/50"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="relative">
            <Search className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/50" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('collections.members.searchPlaceholder')}
              className="pl-9"
            />
            {candidates.length > 0 && (
              <ul className="mt-1 overflow-hidden rounded-md border border-border/50 bg-popover">
                {candidates.map((user) => (
                  <li key={user.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUser({
                          id: user.id,
                          label:
                            [user.firstName, user.lastName].filter(Boolean).join(' ') || user.email,
                        });
                        setSearch('');
                      }}
                      className="flex w-full flex-col border-b border-border/20 px-3 py-2 text-left text-xs transition-colors last:border-b-0 hover:bg-muted/50"
                    >
                      <span className="truncate">
                        {[user.firstName, user.lastName].filter(Boolean).join(' ') || user.email}
                      </span>
                      <span className="truncate text-muted-foreground">{user.email}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div className="flex items-center gap-1.5">
          {ROLE_OPTIONS.map((opt) => {
            const isSelected = role === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setRole(opt.value)}
                aria-pressed={isSelected}
                className={`flex-1 rounded-md px-3 py-2 text-xs transition-colors ${
                  isSelected
                    ? 'border border-primary/30 bg-primary/10 text-primary'
                    : 'border border-transparent bg-muted/30 text-muted-foreground hover:bg-muted/50'
                }`}
              >
                {t(opt.labelKey)}
              </button>
            );
          })}
          <Button
            size="sm"
            variant="outline"
            onClick={() => void handleAdd()}
            disabled={!selectedUser || addMutation.isPending}
          >
            {t('common.add')}
          </Button>
        </div>
      </div>
    </div>
  );
}
