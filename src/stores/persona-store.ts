'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Persona } from '@/types/persona';

interface PersonaState {
  savedPersonas: Persona[];
  savePersona: (persona: Persona) => void;
  removePersona: (id: string) => void;
  updatePersona: (id: string, updates: Partial<Persona>) => void;
}

export const usePersonaStore = create<PersonaState>()(
  persist(
    (set) => ({
      savedPersonas: [],
      savePersona: (persona) =>
        set((state) => ({
          savedPersonas: [...state.savedPersonas, persona],
        })),
      removePersona: (id) =>
        set((state) => ({
          savedPersonas: state.savedPersonas.filter((p) => p.id !== id),
        })),
      updatePersona: (id, updates) =>
        set((state) => ({
          savedPersonas: state.savedPersonas.map((p) =>
            p.id === id ? { ...p, ...updates } : p,
          ),
        })),
    }),
    {
      name: 'massive-focus:personas',
    },
  ),
);
