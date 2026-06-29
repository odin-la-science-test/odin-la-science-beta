import {
  type KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { ExternalLink, Loader2, Pin, PinOff, Plus, StickyNote, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

import { ExpandableListItem } from '@/components/common/expandable-list-item';
import {
  SidebarPanelList,
  SidebarPanelViewAllLink,
} from '@/components/common/sidebar-panel-chrome';
import { Input, Textarea, Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui';
import { useDensity } from '@/hooks';
import { HUGIN_PRIMARY } from '@/lib/accent-colors';
import { registry } from '@/lib/module-registry';
import { cn } from '@/lib/utils';

import { useCreateNote, useDeleteNote, useMyNotes, useTogglePin, useUpdateNote } from '../hooks';
import { NOTE_COLOR_DOT_CLASSES } from '../types';

// ─── Notes Panel (quick capture + recent notes, activity bar sidebar) ─

export default function NotesPanel() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const d = useDensity();
  const density = d.density;
  const { data: notes, isLoading } = useMyNotes();
  const createNote = useCreateNote();
  const updateNote = useUpdateNote();
  const togglePin = useTogglePin();
  const deleteNote = useDeleteNote();

  const [quickTitle, setQuickTitle] = useState('');
  const [quickContent, setQuickContent] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [expandedNoteId, setExpandedNoteId] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const notesRoute = registry.getRoutePath('notes') ?? '/lab/notes';

  // Sort by updatedAt desc, take 8
  const recentNotes = useMemo(() => {
    return (notes ?? [])
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 8);
  }, [notes]);

  const handleQuickCreate = useCallback(() => {
    const title = quickTitle.trim();
    if (!title) return;
    createNote.mutate(
      { title, content: quickContent.trim() || undefined },
      {
        onSuccess: () => {
          setQuickTitle('');
          setQuickContent('');
          setIsExpanded(false);
        },
      },
    );
  }, [quickTitle, quickContent, createNote]);

  const handleKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleQuickCreate();
      }
      if (e.key === 'Escape') {
        setQuickTitle('');
        setQuickContent('');
        setIsExpanded(false);
      }
    },
    [handleQuickCreate],
  );

  const handleToggleExpand = useCallback((noteId: number) => {
    setExpandedNoteId((prev) => (prev === noteId ? null : noteId));
  }, []);

  const notesContent =
    recentNotes.length === 0 ? (
      <div className="px-3 py-8 text-center">
        <StickyNote className="mx-auto mb-2 h-8 w-8 text-muted-foreground/30" />
        <p className="text-xs text-muted-foreground">{t('notes.emptyTitle')}</p>
        <p className="mt-0.5 text-[11px] text-muted-foreground/60">{t('notes.emptyDesc')}</p>
      </div>
    ) : (
      <div className="space-y-0.5">
        {recentNotes.map((note) => (
          <ExpandableListItem
            key={note.id}
            expanded={expandedNoteId === note.id}
            onToggle={() => handleToggleExpand(note.id)}
            summary={
              <div
                className={cn(
                  'flex items-start gap-2',
                  'rounded-lg transition-colors hover:bg-muted/50',
                  density === 'compact' ? 'px-2 py-1' : 'px-2 py-1.5',
                )}
              >
                <div
                  className={cn(
                    'mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full',
                    note.color ? NOTE_COLOR_DOT_CLASSES[note.color] : 'bg-muted-foreground/30',
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      'truncate text-xs font-medium',
                      note.pinned ? 'text-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {note.pinned && (
                      <>
                        <Pin className="mr-1 inline h-3 w-3" />{' '}
                      </>
                    )}
                    {note.title}
                  </p>
                  {note.content && !expandedNoteId && (
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground/60">
                      {note.content.slice(0, 60)}
                    </p>
                  )}
                </div>
              </div>
            }
          >
            <NoteInlineEditor
              note={note}
              onUpdate={(data) => updateNote.mutate({ id: note.id, data })}
              onTogglePin={() => togglePin.mutate(note.id)}
              onDelete={() => {
                deleteNote.mutate(note.id);
                setExpandedNoteId(null);
              }}
              onOpen={() => void navigate(notesRoute)}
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
            data-quick-capture-input
            value={quickTitle}
            onChange={(e) => {
              setQuickTitle(e.target.value);
              if (e.target.value && !isExpanded) setIsExpanded(true);
            }}
            onKeyDown={handleKeyDown}
            placeholder={t('notes.titlePlaceholder')}
            variant="subtle"
            className="h-7 text-xs"
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                onClick={handleQuickCreate}
                disabled={!quickTitle.trim() || createNote.isPending}
                style={quickTitle.trim() ? { backgroundColor: HUGIN_PRIMARY } : undefined}
                className={cn(
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
                  'transition-colors',
                  quickTitle.trim()
                    ? 'text-white hover:brightness-90'
                    : 'cursor-not-allowed bg-muted/50 text-muted-foreground',
                )}
              >
                {createNote.isPending ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Plus className="h-3.5 w-3.5" />
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="top">{t('notes.create')}</TooltipContent>
          </Tooltip>
        </div>

        {/* Expandable content area */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="overflow-hidden"
            >
              <Textarea
                value={quickContent}
                onChange={(e) => setQuickContent(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    handleQuickCreate();
                  }
                  if (e.key === 'Escape') {
                    setIsExpanded(false);
                    setQuickContent('');
                  }
                }}
                placeholder={t('notes.contentPlaceholder')}
                className={cn(
                  'border-border/40 bg-muted/30',
                  'text-xs',
                  'resize-none px-2.5',
                  'max-h-[120px] min-h-[60px]',
                )}
                rows={3}
              />
              <p className="mt-1 text-[10px] text-muted-foreground/50">
                {'Ctrl+Enter'} {t('notes.create').toLowerCase()} {'·'} {'Esc'}{' '}
                {t('notes.cancel').toLowerCase()}
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Recent notes list */}
      <SidebarPanelList isLoading={isLoading}>{notesContent}</SidebarPanelList>

      {/* View all link */}
      <SidebarPanelViewAllLink
        to={notesRoute}
        label={`${t('notes.title')} — ${t('dashboard.viewAll')}`}
      />
    </>
  );
}

// ─── Inline Editor (expanded note) ──────────────────────────────────────

interface NoteInlineEditorProps {
  note: { id: number; title: string; content: string | null; pinned: boolean };
  onUpdate: (data: { title?: string; content?: string }) => void;
  onTogglePin: () => void;
  onDelete: () => void;
  onOpen: () => void;
}

function NoteInlineEditor({
  note,
  onUpdate,
  onTogglePin,
  onDelete,
  onOpen,
}: Readonly<NoteInlineEditorProps>) {
  const { t } = useTranslation();
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content ?? '');

  const handleTitleBlur = () => {
    const trimmed = title.trim();
    if (trimmed && trimmed !== note.title) {
      onUpdate({ title: trimmed });
    }
  };

  const handleContentBlur = () => {
    if (content !== (note.content ?? '')) {
      onUpdate({ content });
    }
  };

  return (
    <div className="space-y-2 px-2 pb-2">
      <Input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={handleTitleBlur}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
        }}
        variant="subtle"
        className="h-7 text-xs"
      />
      <Textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        onBlur={handleContentBlur}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) e.currentTarget.blur();
        }}
        placeholder={t('notes.contentPlaceholder')}
        variant="subtle"
        className="max-h-[120px] min-h-[60px] resize-none px-2.5 text-xs"
        rows={3}
      />
      <div className="flex items-center gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={onTogglePin}
              className="rounded p-1 text-muted-foreground/70 transition-colors hover:bg-muted/40 hover:text-foreground"
            >
              {note.pinned ? <PinOff className="h-3 w-3" /> : <Pin className="h-3 w-3" />}
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            {note.pinned ? t('notes.unpin') : t('notes.pin')}
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={onDelete}
              className="rounded p-1 text-muted-foreground/70 transition-colors hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom">{t('notes.delete')}</TooltipContent>
        </Tooltip>
        <div className="flex-1" />
        <button
          onClick={onOpen}
          className="flex items-center gap-1 rounded px-2 py-0.5 text-[10px] text-muted-foreground transition-colors hover:bg-muted/40 hover:text-foreground"
        >
          <ExternalLink className="h-2.5 w-2.5" />
          {t('notes.edit')}
        </button>
      </div>
    </div>
  );
}
