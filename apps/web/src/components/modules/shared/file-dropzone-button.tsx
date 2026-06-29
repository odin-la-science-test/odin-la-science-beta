import { type ChangeEvent, type RefObject } from 'react';
import { Upload } from 'lucide-react';

import { formatFileSize } from '@/lib/format';

// ═══════════════════════════════════════════════════════════════════════════
// FILE DROPZONE BUTTON — the dashed click-to-pick dropzone shared by the
// file-storage and pdf-toolkit upload forms. The selected-vs-empty rendering,
// the hidden <input type="file">, and the keyboard activation are one piece of
// upload-UI knowledge that must stay consistent across upload forms (DRY
// same-knowledge, AgDR-0154). The accept filter and the empty-state copy are
// per-form parameters.
// ═══════════════════════════════════════════════════════════════════════════

interface FileDropzoneButtonProps {
  inputRef: RefObject<HTMLInputElement | null>;
  selectedFile: File | null;
  onFileChange: (e: ChangeEvent<HTMLInputElement>) => void;
  /** Empty-state primary line (e.g. "Drop a file or click to browse"). */
  dropzoneLabel: string;
  /** Empty-state secondary line (e.g. "Max 50 MB"). */
  hintLabel: string;
  /** HTML accept filter, e.g. "application/pdf". Omit to accept any file. */
  accept?: string;
}

export function FileDropzoneButton({
  inputRef,
  selectedFile,
  onFileChange,
  dropzoneLabel,
  hintLabel,
  accept,
}: Readonly<FileDropzoneButtonProps>) {
  return (
    <button
      type="button"
      className="w-full cursor-pointer rounded-lg border-2 border-dashed border-border/60 p-4 text-center transition-colors hover:border-border"
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') inputRef.current?.click();
      }}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={onFileChange}
        className="hidden"
      />
      {selectedFile ? (
        <div className="space-y-1">
          <p className="truncate text-sm font-medium">{selectedFile.name}</p>
          <p className="text-xs text-muted-foreground">{formatFileSize(selectedFile.size)}</p>
        </div>
      ) : (
        <div className="space-y-1">
          <Upload className="mx-auto h-6 w-6 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{dropzoneLabel}</p>
          <p className="text-xs text-muted-foreground">{hintLabel}</p>
        </div>
      )}
    </button>
  );
}
