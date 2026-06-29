import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import { Send, X } from 'lucide-react';

import { Button, Textarea } from '@/components/ui';
import { useAnnotationProviderStore } from '@/stores/annotation-provider-store';

import { OverlaySeeAll } from './overlay-see-all';

// ═══════════════════════════════════════════════════════════════════════════
// ANNOTATION PANEL — Inline expandable panel for entity annotations
// ═══════════════════════════════════════════════════════════════════════════

type AnnotationColor = 'YELLOW' | 'GREEN' | 'BLUE' | 'PINK';

const ANNOTATION_COLORS: AnnotationColor[] = ['YELLOW', 'GREEN', 'BLUE', 'PINK'];

function getColorClass(color: string): string {
  switch (color) {
    case 'YELLOW':
      return 'bg-yellow-500';
    case 'GREEN':
      return 'bg-green-500';
    case 'BLUE':
      return 'bg-blue-500';
    case 'PINK':
      return 'bg-pink-500';
    default:
      return '';
  }
}

/** Translated accessible name for a color swatch (exhaustive switch — no key interpolation). */
function getColorLabelKey(color: AnnotationColor): string {
  switch (color) {
    case 'YELLOW':
      return 'entityActions.colors.yellow';
    case 'GREEN':
      return 'entityActions.colors.green';
    case 'BLUE':
      return 'entityActions.colors.blue';
    case 'PINK':
      return 'entityActions.colors.pink';
  }
}

interface AnnotationPanelProps {
  entityType: string;
  entityId: number;
  onClose: () => void;
}

export function AnnotationPanel({ entityType, entityId, onClose }: Readonly<AnnotationPanelProps>) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const provider = useAnnotationProviderStore((s) => s.provider);
  const { data: annotations = [] } = provider?.useEntityAnnotations(entityType, entityId) ?? {
    data: [],
  };
  const createMutation = provider?.useCreateAnnotation() ?? {
    mutate: () => undefined,
    isPending: false,
  };
  const deleteMutation = provider?.useDeleteAnnotation() ?? {
    mutate: () => undefined,
    isPending: false,
  };

  const [content, setContent] = useState('');
  const [color, setColor] = useState<AnnotationColor>('YELLOW');

  const handleSubmit = () => {
    if (!content.trim()) return;
    createMutation.mutate(
      { entityType, entityId, content: content.trim(), color },
      {
        onSuccess: () => {
          setContent('');
          if (provider?.annotationsKeys) {
            void queryClient.invalidateQueries({
              queryKey: provider.annotationsKeys.entity(entityType, entityId),
            });
          }
        },
      },
    );
  };

  const handleDelete = (id: number) => {
    deleteMutation.mutate(id, {
      onSuccess: () => {
        if (provider?.annotationsKeys) {
          void queryClient.invalidateQueries({
            queryKey: provider.annotationsKeys.entity(entityType, entityId),
          });
        }
      },
    });
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString(undefined, {
      day: '2-digit',
      month: 'short',
    });
  };

  return (
    <div className="border-b border-border/30 bg-muted/20">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5">
        <span className="text-xs font-medium text-muted-foreground">
          {t('entityActions.annotations')}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('common.close')}
          className="rounded p-0.5 transition-colors hover:bg-muted/50"
        >
          <X className="h-3.5 w-3.5 text-muted-foreground" />
        </button>
      </div>

      {/* List */}
      <div className="max-h-48 overflow-y-auto px-3">
        {annotations.length === 0 ? (
          <p className="py-2 text-center text-xs text-muted-foreground">
            {t('entityActions.noAnnotations')}
          </p>
        ) : (
          <div className="space-y-1.5 pb-2">
            {annotations.map((annotation) => (
              <div key={annotation.id} className="group flex items-start gap-2 text-xs">
                <span
                  className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${getColorClass(annotation.color)}`}
                />
                <div className="min-w-0 flex-1">
                  <p className="leading-snug break-words text-foreground">{annotation.content}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground/70">
                    {formatDate(annotation.createdAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(annotation.id)}
                  aria-label={t('common.delete')}
                  className="rounded p-0.5 opacity-0 transition-all group-hover:opacity-100 hover:bg-destructive/10 focus-visible:opacity-100"
                >
                  <X className="h-3 w-3 text-destructive" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Form */}
      <div className="space-y-1.5 px-3 pb-2">
        <Textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder={t('entityActions.writeAnnotation')}
          className="max-h-20 min-h-[52px] resize-none text-xs"
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) handleSubmit();
          }}
        />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1">
            <span className="mr-1 text-[10px] text-muted-foreground">
              {t('entityActions.annotationColor')}
            </span>
            {ANNOTATION_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={t(getColorLabelKey(c))}
                aria-pressed={color === c}
                className={`h-4 w-4 rounded-full transition-all ${getColorClass(c)} ${
                  color === c
                    ? 'scale-110 ring-2 ring-foreground/30 ring-offset-1 ring-offset-background'
                    : 'opacity-60 hover:opacity-100'
                }`}
              />
            ))}
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => void handleSubmit()}
            disabled={!content.trim() || createMutation.isPending}
            className="h-6 gap-1 px-2 text-xs"
          >
            <Send className="h-3 w-3" />
            {t('entityActions.addAnnotation')}
          </Button>
        </div>
      </div>

      {/* Same generic overlay front-door, reused (AgDR-LOCAL-0036). */}
      <OverlaySeeAll entitySlug="annotation" onNavigate={onClose} className="px-3 pb-2" />
    </div>
  );
}
