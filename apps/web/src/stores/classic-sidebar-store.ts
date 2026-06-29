import { create } from 'zustand';

export interface SelectedCategory {
  platform: 'atlas' | 'lab';
  category: string;
}

interface ClassicSidebarStore {
  selectedCategory: SelectedCategory | null;
  setSelectedCategory: (cat: SelectedCategory | null) => void;
}

export const useClassicSidebarStore = create<ClassicSidebarStore>((set) => ({
  selectedCategory: null,
  setSelectedCategory: (cat) => set({ selectedCategory: cat }),
}));
