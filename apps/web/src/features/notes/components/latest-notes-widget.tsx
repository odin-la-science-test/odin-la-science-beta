import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ArrowRight, Pin, StickyNote } from 'lucide-react';

import { DashboardWidgetWrapper } from '@/components/common/widgets/widget-wrapper';
import { registry } from '@/lib/module-registry';
import { cn } from '@/lib/utils';

import { useMyNotes } from '../hooks';
import type { NoteColor } from '../types';

// ═══════════════════════════════════════════════════════════════════════════
// LATEST NOTES WIDGET - Shows the most recent notes
//
// Container-query responsive:
//   < @xs  → compact: title only
//   >= @xs → full: title + content preview + tags
// ═══════════════════════════════════════════════════════════════════════════

// Keyed by the UPPERCASE NoteColor enum (note.color), not lowercase — an
// exhaustive Record<NoteColor> so the per-row tint actually resolves and future
// enum values fail to compile rather than silently fall back to no tint.
const NOTE_COLORS: Record<NoteColor, string> = {
  BLUE: 'bg-blue-500/15 border-blue-500/30',
  RED: 'bg-red-500/15 border-red-500/30',
  GREEN: 'bg-emerald-500/15 border-emerald-500/30',
  YELLOW: 'bg-amber-500/15 border-amber-500/30',
  PURPLE: 'bg-violet-500/15 border-violet-500/30',
  ORANGE: 'bg-orange-500/15 border-orange-500/30',
};

export function LatestNotesWidget() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: notes, isLoading } = useMyNotes();

  // Sort by updatedAt desc, take 4
  const latestNotes = (notes ?? [])
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 4);

  const notesOrEmpty =
    latestNotes.length === 0 ? (
      <div className="flex h-full flex-col items-center justify-center text-muted-foreground/60">
        <StickyNote className="mb-2 h-6 w-6 opacity-40" />
        <p className="text-xs">{t('dashboard.noNotes')}</p>
      </div>
    ) : (
      <div className="grid auto-rows-auto gap-1">
        {latestNotes.map((note) => (
          <button
            key={note.id}
            onClick={() => void navigate(registry.getRoutePath('notes') ?? '/lab/notes')}
            className={cn(
              'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left @xs:gap-2.5 @xs:px-2.5 @xs:py-2',
              'group transition-all duration-150 hover:bg-muted/30',
              note.color ? (NOTE_COLORS[note.color] ?? '') : '',
            )}
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <p className="truncate text-xs font-medium text-foreground">{note.title}</p>
                {note.pinned && <Pin className="h-2.5 w-2.5 shrink-0 text-muted-foreground/50" />}
              </div>
              {note.content && (
                <p className="mt-0.5 line-clamp-1 hidden text-[10px] text-muted-foreground/70 @xs:block">
                  {note.content}
                </p>
              )}
            </div>
            {note.tags.length > 0 && (
              <span className="hidden shrink-0 rounded bg-muted/30 px-1.5 py-0.5 text-[9px] text-muted-foreground/40 @sm:inline">
                {note.tags[0]}
              </span>
            )}
          </button>
        ))}
      </div>
    );

  return (
    <DashboardWidgetWrapper>
      <div className="flex h-full flex-col gap-2">
        <div className="flex shrink-0 items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <StickyNote className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span className="hidden @3xs:inline">{t('dashboard.widgets.latestNotes')}</span>
          </h3>
          <button
            onClick={() => void navigate(registry.getRoutePath('notes') ?? '/lab/notes')}
            className="hidden items-center gap-0.5 text-[10px] text-muted-foreground/60 transition-colors hover:text-foreground @xs:flex"
          >
            {t('dashboard.viewAll')}
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="min-h-0 flex-1 scrollbar-thin overflow-y-auto">
          {isLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-8 animate-pulse rounded-lg bg-muted/20 @xs:h-12" />
              ))}
            </div>
          ) : (
            notesOrEmpty
          )}
        </div>
      </div>
    </DashboardWidgetWrapper>
  );
}
