'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { PersonaConstraints } from '@/types/persona-constraints';

export interface SavedAudience {
  id: string;
  label: string;
  description: string;
  constraints: PersonaConstraints;
  suggestedCount: number;
  createdAt: string;
}

interface SettingsState {
  apiKey: string;
  defaultModelId: string;
  defaultTemperature: number;
  savedAudiences: SavedAudience[];
  setApiKey: (key: string) => void;
  setDefaultModelId: (modelId: string) => void;
  setDefaultTemperature: (temp: number) => void;
  saveAudience: (audience: SavedAudience) => void;
  deleteAudience: (id: string) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      apiKey: '',
      defaultModelId: 'anthropic/claude-sonnet-4',
      defaultTemperature: 0.8,
      savedAudiences: [],
      setApiKey: (key) => set({ apiKey: key }),
      setDefaultModelId: (modelId) => set({ defaultModelId: modelId }),
      setDefaultTemperature: (temp) => set({ defaultTemperature: temp }),
      saveAudience: (audience) =>
        set((state) => ({
          savedAudiences: [audience, ...state.savedAudiences],
        })),
      deleteAudience: (id) =>
        set((state) => ({
          savedAudiences: state.savedAudiences.filter((a) => a.id !== id),
        })),
    }),
    {
      name: 'massive-focus:settings',
    },
  ),
);
