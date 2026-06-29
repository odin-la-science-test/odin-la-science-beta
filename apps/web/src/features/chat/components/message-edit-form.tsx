import { Button, Textarea } from '@/components/ui';

// ═══════════════════════════════════════════════════════════════════════════
// MESSAGE EDIT FORM — Inline textarea for editing a message
// ═══════════════════════════════════════════════════════════════════════════

interface MessageEditFormProps {
  editContent: string;
  onEditContentChange: (value: string) => void;
  onInput: () => void;
  onKeyDown: (e: React.KeyboardEvent<HTMLTextAreaElement>) => void;
  onCancel: () => void;
  onSave: () => void;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  cancelLabel: string;
  saveLabel: string;
}

export function MessageEditForm({
  editContent,
  onEditContentChange,
  onInput,
  onKeyDown,
  onCancel,
  onSave,
  textareaRef,
  cancelLabel,
  saveLabel,
}: Readonly<MessageEditFormProps>) {
  return (
    <div className="mt-1 flex min-w-[200px] flex-col gap-1.5">
      <Textarea
        ref={textareaRef}
        value={editContent}
        onChange={(e) => onEditContentChange(e.target.value)}
        onInput={onInput}
        onKeyDown={onKeyDown}
        className="resize-none leading-relaxed"
        rows={1}
      />
      <div className="flex items-center justify-end gap-1.5">
        <Button variant="ghost" size="sm" className="h-6 px-2 text-[11px]" onClick={onCancel}>
          {cancelLabel}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 px-2 text-[11px] font-medium text-primary"
          onClick={onSave}
        >
          {saveLabel}
        </Button>
      </div>
    </div>
  );
}
