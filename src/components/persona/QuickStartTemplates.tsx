'use client';

import { QUICK_START_TEMPLATES } from '@/types/persona-constraints';
import type { PersonaConstraints } from '@/types/persona-constraints';

/* -------------------------------------------------------------------------- */
/*  Icons                                                                      */
/* -------------------------------------------------------------------------- */

/** Lightweight arrow icon to hint that the card is clickable. */
function ArrowIcon() {
  return (
    <svg
      className="w-4 h-4 text-text-tertiary group-hover:text-accent transition-colors"
      viewBox="0 0 16 16"
      fill="none"
    >
      <path
        d="M6 3l5 5-5 5"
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

interface QuickStartTemplatesProps {
  onSelect: (constraints: PersonaConstraints, suggestedCount: number) => void;
}

export function QuickStartTemplates({ onSelect }: QuickStartTemplatesProps) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium text-text-secondary uppercase tracking-wider">
        Quick Start Templates
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {QUICK_START_TEMPLATES.map((template) => (
          <button
            key={template.id}
            type="button"
            onClick={() => onSelect(template.constraints, template.suggestedCount)}
            className="
              group text-left rounded-xl border border-border bg-surface-raised
              p-4 transition-all hover:border-accent/40 hover:bg-surface-overlay
              focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent
            "
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text-primary truncate">
                  {template.name}
                </p>
                <p className="mt-1 text-xs text-text-secondary leading-relaxed line-clamp-2">
                  {template.description}
                </p>
              </div>
              <span className="shrink-0 mt-0.5">
                <ArrowIcon />
              </span>
            </div>

            <div className="mt-3 flex items-center gap-1.5">
              <span className="inline-flex items-center rounded-md bg-accent-muted px-2 py-0.5 text-xs font-medium text-accent">
                {template.suggestedCount} participants
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
