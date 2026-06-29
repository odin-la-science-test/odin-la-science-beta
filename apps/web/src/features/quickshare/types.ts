// ═══════════════════════════════════════════════════════════════════════════
// QUICKSHARE TYPES — Domain types for instant sharing
//
// Read shapes + the text-share create body are the orval-generated contract
// types (AgDR-0080). File creation carries File[] (multipart) so it stays
// hand-typed + on the fetch client. The public link is built client-side from
// window.location.origin, so it is not part of the contract.
// ═══════════════════════════════════════════════════════════════════════════

export type { ShareType } from '@/api/generated/enums';
export type {
  CreateTextShareDto as CreateTextShareRequest,
  SharedFileDto as SharedFileInfo,
  SharedItemDto as SharedItem,
} from '@/api/generated/schemas';

export interface CreateFileShareParams {
  files: File[];
  title?: string;
  maxDownloads?: number | null;
  expiresAt?: string | null;
  recipientEmail?: string;
}
