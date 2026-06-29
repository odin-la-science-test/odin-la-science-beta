import {
  type KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { Clock, LifeBuoy, Loader2, Plus } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { TICKET_CATEGORIES } from '@/api/generated/enum-values';
import { ExpandableListItem } from '@/components/common/expandable-list-item';
import {
  SidebarPanelList,
  SidebarPanelViewAllLink,
} from '@/components/common/sidebar-panel-chrome';
import { Input, Textarea, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { useDensity } from '@/hooks';
import { formatRelativeTime } from '@/lib/format-time';
import { registry } from '@/lib/module-registry';
import { cn } from '@/lib/utils';

import { useCreateTicket, useMyTickets } from '../hooks';
import type { SupportTicket, TicketCategory } from '../types';
import { ticketCategoryLabel, ticketStatusLabel } from '../types';
import { TicketInlineDetail } from './ticket-inline-detail';

// ─── Support Panel (quick ticket + recent list, activity bar sidebar) ─

const STATUS_DOT: Record<string, string> = {
  OPEN: 'bg-border',
  IN_PROGRESS: 'bg-warning',
  RESOLVED: 'bg-success',
  CLOSED: 'bg-muted-foreground/40',
  REOPENED: 'bg-warning',
};

export default function SupportPanel() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const d = useDensity();
  const density = d.density;
  const { data: tickets, isLoading } = useMyTickets();
  const createTicket = useCreateTicket();

  const [quickSubject, setQuickSubject] = useState('');
  const [quickDescription, setQuickDescription] = useState('');
  const [quickCategory, setQuickCategory] = useState<TicketCategory>('QUESTION');
  const [isExpanded, setIsExpanded] = useState(false);
  const [expandedTicketId, setExpandedTicketId] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const supportRoute = registry.getRoutePath('support') ?? '/lab/support';

  const openTickets = useMemo(() => {
    return (tickets ?? [])
      .filter((tk) => tk.status !== 'CLOSED')
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 8);
  }, [tickets]);

  const handleQuickCreate = useCallback(() => {
    const subject = quickSubject.trim();
    const description = quickDescription.trim();
    if (!subject || !description) return;
    createTicket.mutate(
      { subject, description, category: quickCategory },
      {
        onSuccess: () => {
          setQuickSubject('');
          setQuickDescription('');
          setQuickCategory('QUESTION');
          setIsExpanded(false);
        },
      },
    );
  }, [quickSubject, quickDescription, quickCategory, createTicket]);

  const handleKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        if (!isExpanded && quickSubject.trim()) {
          setIsExpanded(true);
        }
      }
      if (e.key === 'Escape') {
        setQuickSubject('');
        setQuickDescription('');
        setIsExpanded(false);
      }
    },
    [isExpanded, quickSubject],
  );

  const handleToggleExpand = useCallback((ticketId: number) => {
    setExpandedTicketId((prev) => (prev === ticketId ? null : ticketId));
  }, []);

  const ticketsContent =
    openTickets.length === 0 ? (
      <div className="px-3 py-8 text-center">
        <LifeBuoy className="mx-auto mb-2 h-8 w-8 text-muted-foreground/30" />
        <p className="text-xs text-muted-foreground">{t('support.emptyTitle')}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground/60">{t('support.emptyDesc')}</p>
      </div>
    ) : (
      <div className="space-y-0.5">
        {openTickets.map((ticket: SupportTicket) => (
          <ExpandableListItem
            key={ticket.id}
            expanded={expandedTicketId === ticket.id}
            onToggle={() => handleToggleExpand(ticket.id)}
            summary={
              <div
                className={cn(
                  'flex w-full items-start gap-2 rounded-lg text-left',
                  'transition-colors hover:bg-muted/50',
                  density === 'compact' ? 'px-2 py-1' : 'px-2 py-1.5',
                )}
              >
                <span
                  className={cn(
                    'mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full',
                    STATUS_DOT[ticket.status] ?? 'bg-muted-foreground/40',
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium">{ticket.subject}</p>
                  {expandedTicketId !== ticket.id && (
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-muted-foreground/60">
                      {ticketStatusLabel(ticket.status, t)}
                      <span className="text-muted-foreground/20">&middot;</span>
                      <Clock className="inline h-2.5 w-2.5" />
                      {formatRelativeTime(ticket.updatedAt, t)}
                    </p>
                  )}
                </div>
              </div>
            }
          >
            <TicketInlineDetail
              ticketId={ticket.id}
              status={ticket.status}
              onOpen={() => void navigate(supportRoute)}
            />
          </ExpandableListItem>
        ))}
      </div>
    );

  return (
    <>
      {/* Quick capture */}
      <div className="space-y-2 border-b border-border/30 px-3 py-2.5">
        <div className="flex items-center gap-2">
          <Input
            ref={inputRef}
            value={quickSubject}
            onChange={(e) => {
              setQuickSubject(e.target.value);
              if (e.target.value && !isExpanded) setIsExpanded(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={t('support.subjectPlaceholder')}
            variant="subtle"
            className="h-7 text-xs"
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={handleQuickCreate}
                disabled={
                  !quickSubject.trim() || !quickDescription.trim() || createTicket.isPending
                }
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
                  'transition-colors',
                  quickSubject.trim() && quickDescription.trim()
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                    : 'cursor-not-allowed bg-muted/50 text-muted-foreground',
                )}
              >
                {createTicket.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">{t('support.newTicket')}</TooltipContent>
          </Tooltip>
        </div>

        {/* Expandable: category + description */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-2 overflow-hidden"
            >
              {/* Category chips */}
              <div className="flex flex-wrap gap-1">
                {TICKET_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setQuickCategory(cat)}
                    className={cn(
                      'rounded-md border px-2 py-0.5 text-[10px] font-medium transition-all',
                      quickCategory === cat
                        ? 'border-primary/40 bg-primary/10 text-primary'
                        : 'border-border/40 bg-card text-muted-foreground hover:border-border/60',
                    )}
                  >
                    {ticketCategoryLabel(cat, t)}
                  </button>
                ))}
              </div>

              {/* Description */}
              <Textarea
                value={quickDescription}
                onChange={(e) => setQuickDescription(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    handleQuickCreate();
                  }
                  if (e.key === 'Escape') {
                    setIsExpanded(false);
                    setQuickDescription('');
                  }
                }}
                placeholder={t('support.descriptionPlaceholder')}
                className={cn(
                  'border-border/40 bg-muted/30',
                  'text-xs',
                  'resize-none px-2.5',
                  'max-h-[120px] min-h-[60px]',
                )}
                rows={3}
              />
              <p className="text-[10px] text-muted-foreground/50">
                {'Ctrl+Enter'} {t('support.submit').toLowerCase()} {'·'} {'Esc'}{' '}
                {t('support.cancel').toLowerCase()}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Recent tickets list */}
      <SidebarPanelList isLoading={isLoading}>{ticketsContent}</SidebarPanelList>

      {/* View all link */}
      <SidebarPanelViewAllLink
        to={supportRoute}
        label={`${t('support.title')} — ${t('dashboard.viewAll')}`}
      />
    </>
  );
}
