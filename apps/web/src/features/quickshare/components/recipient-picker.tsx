import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, Users, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { SidebarFormField } from '@/components/modules/shared';
import { Input } from '@/components/ui';
import { useSearchUsers } from '@/hooks/use-search-users';

// ─── Recipient Picker (contact search + manual email) ───

interface RecipientPickerProps {
  value: string;
  onChange: (value: string) => void;
}

export function RecipientPicker({ value, onChange }: Readonly<RecipientPickerProps>) {
  const { t } = useTranslation();
  const [contactSearch, setContactSearch] = useState('');
  const [showContactPicker, setShowContactPicker] = useState(false);
  const contactPickerRef = useRef<HTMLDivElement>(null);

  const { data: userResults = [] } = useSearchUsers(contactSearch);

  // Close contact picker on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      const target = e.target instanceof Node ? e.target : null;
      if (contactPickerRef.current && !contactPickerRef.current.contains(target)) {
        setShowContactPicker(false);
      }
    };
    if (showContactPicker) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showContactPicker]);

  return (
    <div ref={contactPickerRef}>
      <SidebarFormField label={t('quickshare.recipientLabel')}>
        <div className="relative">
          {value ? (
            <div className="flex items-center gap-2 rounded-lg border border-border/40 bg-card px-3 py-2 text-sm">
              <Users className="h-4 w-4 text-[var(--module-accent)]" />
              <span className="flex-1 truncate">{value}</span>
              <button
                type="button"
                onClick={() => onChange('')}
                className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <>
              <div className="relative">
                <Search className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground/50" />
                <Input
                  placeholder={t('quickshare.recipientPlaceholder')}
                  value={contactSearch}
                  onChange={(e) => {
                    setContactSearch(e.target.value);
                    setShowContactPicker(true);
                  }}
                  onFocus={() => setShowContactPicker(true)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && contactSearch.includes('@')) {
                      e.preventDefault();
                      onChange(contactSearch.trim());
                      setContactSearch('');
                      setShowContactPicker(false);
                    }
                  }}
                  className="pl-9"
                />
              </div>

              {/* Manual email hint */}
              {contactSearch.includes('@') && userResults.length === 0 && (
                <p className="mt-1 px-1 text-[11px] text-muted-foreground/60">
                  {t('quickshare.recipientHint')}
                </p>
              )}

              {/* User search dropdown */}
              <AnimatePresence>
                {showContactPicker && userResults.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    className="absolute z-30 mt-1 w-full overflow-hidden rounded-lg border border-border bg-popover shadow-lg"
                  >
                    {userResults.map((user) => (
                      <button
                        key={user.id}
                        type="button"
                        onClick={() => {
                          onChange(user.email);
                          setContactSearch('');
                          setShowContactPicker(false);
                        }}
                        className="flex w-full items-center gap-2 border-b border-border/20 px-3 py-2 text-left text-sm transition-colors last:border-b-0 hover:bg-muted/50"
                      >
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground">
                          {(user.firstName?.[0] ?? user.lastName?.[0] ?? '?').toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm text-foreground">
                            {[user.firstName, user.lastName].filter(Boolean).join(' ') ||
                              user.email.split('@')[0]}
                          </p>
                        </div>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </div>
      </SidebarFormField>
    </div>
  );
}
