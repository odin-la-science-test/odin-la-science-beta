import { create } from 'zustand';

// ═══════════════════════════════════════════════════════════════════════════
// MAIL UI STORE — module-owned master-detail state that the shell factory does
// not model: the active folder (inbox / sent) and the compose-dialog open flag.
// Thread selection itself lives in the URL (`?thread=`, the factory's
// useSelection). Connected components subscribe here so a folder/compose change
// re-renders them without re-rendering the generic MasterDetailLayout.
// ═══════════════════════════════════════════════════════════════════════════

export type MailFolder = 'inbox' | 'sent';

interface MailUiState {
  folder: MailFolder;
  composeOpen: boolean;
  setFolder: (folder: MailFolder) => void;
  setComposeOpen: (open: boolean) => void;
}

export const useMailUiStore = create<MailUiState>((set) => ({
  folder: 'inbox',
  composeOpen: false,
  setFolder: (folder) => set({ folder }),
  setComposeOpen: (composeOpen) => set({ composeOpen }),
}));
