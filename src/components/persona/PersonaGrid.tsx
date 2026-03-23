'use client';

import type { Persona } from '@/types/persona';
import { PersonaCard } from './PersonaCard';

/* -------------------------------------------------------------------------- */
/*  Icons                                                                      */
/* -------------------------------------------------------------------------- */

function RefreshIcon() {
  return (
    <svg className="w-4 h-4" viewBox="0 0 16 16" fill="none">
      <path
        d="M1.5 8a6.5 6.5 0 0112.27-3M14.5 8a6.5 6.5 0 01-12.27 3"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M13.5 2v3.5H10M2.5 14v-3.5H6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/*  Component                                                                  */
/* -------------------------------------------------------------------------- */

interface PersonaGridProps {
  personas: Persona[];
  selectedIds: Set<string>;
  onToggleSelect: (id: string) => void;
  onEditPersona: (persona: Persona) => void;
  onRegeneratePersona: (id: string) => void;
  onRegenerateAll: () => void;
  onSelectAll: () => void;
  onDeselectAll: () => void;
}

export function PersonaGrid({
  personas,
  selectedIds,
  onToggleSelect,
  onEditPersona,
  onRegeneratePersona,
  onRegenerateAll,
  onSelectAll,
  onDeselectAll,
}: PersonaGridProps) {
  const selectedCount = selectedIds.size;
  const totalCount = personas.length;
  const allSelected = totalCount > 0 && selectedCount === totalCount;

  if (totalCount === 0) {
    return (
      <div className="rounded-xl border border-border-subtle bg-surface p-12 text-center">
        <p className="text-sm text-text-tertiary">
          No personas generated yet. Use the form above or pick a quick-start template.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-text-secondary">
          <span className="font-semibold text-text-primary">{selectedCount}</span>
          {' '}of{' '}
          <span className="font-semibold text-text-primary">{totalCount}</span>
          {' '}selected
        </p>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={allSelected ? onDeselectAll : onSelectAll}
            className="
              rounded-lg border border-border bg-surface px-3 py-1.5
              text-xs font-medium text-text-secondary
              hover:bg-surface-raised hover:text-text-primary transition-colors
            "
          >
            {allSelected ? 'Deselect All' : 'Select All'}
          </button>

          <button
            type="button"
            onClick={onRegenerateAll}
            className="
              inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface
              px-3 py-1.5 text-xs font-medium text-text-secondary
              hover:bg-surface-raised hover:text-text-primary transition-colors
            "
          >
            <RefreshIcon />
            Regenerate All
          </button>
        </div>
      </div>

      {/* Card grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {personas.map((persona, index) => (
          <PersonaCard
            key={persona.id}
            persona={persona}
            selected={selectedIds.has(persona.id)}
            onToggleSelect={() => onToggleSelect(persona.id)}
            onEdit={() => onEditPersona(persona)}
            onRegenerate={() => onRegeneratePersona(persona.id)}
            colorIndex={index}
          />
        ))}
      </div>
    </div>
  );
}
