'use client';

import type { Persona, OceanPersonality, OceanTrait, ConversationalStyle } from '@/types/persona';

/* -------------------------------------------------------------------------- */
/*  Constants                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Participant colors (CSS custom properties defined in globals.css).
 * Index wraps via modulo so any colorIndex is safe.
 */
const PARTICIPANT_COLORS = [
  'var(--p1)',
  'var(--p2)',
  'var(--p3)',
  'var(--p4)',
  'var(--p5)',
  'var(--p6)',
  'var(--p7)',
  'var(--p8)',
] as const;

const OCEAN_KEYS: { key: OceanTrait; letter: string }[] = [
  { key: 'openness', letter: 'O' },
  { key: 'conscientiousness', letter: 'C' },
  { key: 'extraversion', letter: 'E' },
  { key: 'agreeableness', letter: 'A' },
  { key: 'neuroticism', letter: 'N' },
];

/* -------------------------------------------------------------------------- */
/*  Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/**
 * Derive 2-3 human-readable personality tags from the persona's
 * OCEAN personality and conversational style.
 */
function deriveTraitTags(
  personality: OceanPersonality,
  style: ConversationalStyle,
): string[] {
  const tags: string[] = [];

  // Extraversion
  if (personality.extraversion <= 3) tags.push('Introvert');
  else if (personality.extraversion >= 8) tags.push('Extrovert');

  // Openness
  if (personality.openness >= 8) tags.push('Creative');
  else if (personality.openness <= 3) tags.push('Conventional');

  // Agreeableness
  if (personality.agreeableness >= 8) tags.push('Empathetic');
  else if (personality.agreeableness <= 3) tags.push('Challenger');

  // Conscientiousness
  if (personality.conscientiousness >= 8) tags.push('Methodical');

  // Neuroticism
  if (personality.neuroticism >= 8) tags.push('Sensitive');
  else if (personality.neuroticism <= 3) tags.push('Resilient');

  // Conversational style enrichment
  if (style.skepticism >= 7) tags.push('Skeptic');
  if (style.analyticalVsEmotional >= 7) tags.push('Analytical');
  else if (style.analyticalVsEmotional <= 3) tags.push('Emotional');
  if (style.assertiveness >= 8) tags.push('Assertive');

  // Return the first 3 unique tags
  return [...new Set(tags)].slice(0, 3);
}

/* -------------------------------------------------------------------------- */
/*  Sub-components                                                             */
/* -------------------------------------------------------------------------- */

function OceanBars({ personality }: { personality: OceanPersonality }) {
  return (
    <div className="flex items-end gap-1.5">
      {OCEAN_KEYS.map(({ key, letter }) => {
        const value = personality[key];
        const pct = (value / 10) * 100;
        return (
          <div key={key} className="flex flex-col items-center gap-0.5">
            <div className="w-5 h-8 rounded-sm bg-surface-overlay overflow-hidden flex items-end">
              <div
                className="w-full rounded-sm bg-accent transition-all"
                style={{ height: `${pct}%` }}
              />
            </div>
            <span className="text-[10px] font-semibold text-text-tertiary leading-none">
              {letter}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Icons                                                                      */
/* -------------------------------------------------------------------------- */

function EditIcon() {
  return (
    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none">
      <path
        d="M11.5 1.5l3 3L5 14H2v-3L11.5 1.5z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function RegenerateIcon() {
  return (
    <svg className="w-3.5 h-3.5" viewBox="0 0 16 16" fill="none">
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

interface PersonaCardProps {
  persona: Persona;
  selected?: boolean;
  onToggleSelect?: () => void;
  onEdit?: () => void;
  onRegenerate?: () => void;
  colorIndex?: number;
}

export function PersonaCard({
  persona,
  selected = false,
  onToggleSelect,
  onEdit,
  onRegenerate,
  colorIndex = 0,
}: PersonaCardProps) {
  const color = PARTICIPANT_COLORS[colorIndex % PARTICIPANT_COLORS.length];
  const tags = deriveTraitTags(persona.personality, persona.conversationalStyle);

  return (
    <div
      className={`
        relative rounded-xl border p-4 transition-all
        ${
          selected
            ? 'border-accent bg-accent-muted/30'
            : 'border-border bg-surface-raised hover:border-border-subtle hover:bg-surface-overlay'
        }
      `}
    >
      {/* Top row: avatar + name + actions */}
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div
          className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold"
          style={{ backgroundColor: `color-mix(in srgb, ${color} 20%, transparent)`, color }}
        >
          {getInitials(persona.name)}
        </div>

        {/* Name & demographics */}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-text-primary truncate">{persona.name}</p>
          <p className="text-xs text-text-secondary truncate">
            {persona.demographics.age}, {persona.demographics.occupation},{' '}
            {persona.demographics.location}
          </p>
        </div>

        {/* Select checkbox */}
        {onToggleSelect && (
          <button
            type="button"
            onClick={onToggleSelect}
            aria-label={selected ? 'Deselect persona' : 'Select persona'}
            className={`
              shrink-0 w-5 h-5 rounded border flex items-center justify-center transition-colors
              ${
                selected
                  ? 'bg-accent border-accent'
                  : 'border-border hover:border-accent/50'
              }
            `}
          >
            {selected && (
              <svg className="w-3 h-3 text-white" viewBox="0 0 12 12" fill="none">
                <path
                  d="M2 6l3 3 5-5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </button>
        )}
      </div>

      {/* OCEAN bars */}
      <div className="mt-3">
        <OceanBars personality={persona.personality} />
      </div>

      {/* Trait tags */}
      {tags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center rounded-md bg-surface-overlay px-2 py-0.5 text-[11px] font-medium text-text-secondary"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Action buttons */}
      {(onEdit || onRegenerate) && (
        <div className="mt-3 pt-3 border-t border-border flex items-center gap-2">
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="inline-flex items-center gap-1 text-xs text-text-tertiary hover:text-text-primary transition-colors"
            >
              <EditIcon />
              Edit
            </button>
          )}
          {onRegenerate && (
            <button
              type="button"
              onClick={onRegenerate}
              className="inline-flex items-center gap-1 text-xs text-text-tertiary hover:text-text-primary transition-colors"
            >
              <RegenerateIcon />
              Regenerate
            </button>
          )}
        </div>
      )}
    </div>
  );
}
