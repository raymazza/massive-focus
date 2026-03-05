'use client';

import type { Persona, OceanTrait } from '@/types/persona';

interface ParticipantPanelProps {
  participants: Persona[];
  activeParticipantId?: string | null;
}

const OCEAN_TRAITS: { key: OceanTrait; label: string }[] = [
  { key: 'openness', label: 'O' },
  { key: 'conscientiousness', label: 'C' },
  { key: 'extraversion', label: 'E' },
  { key: 'agreeableness', label: 'A' },
  { key: 'neuroticism', label: 'N' },
];

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function ParticipantPanel({
  participants,
  activeParticipantId,
}: ParticipantPanelProps) {
  return (
    <div className="flex flex-col h-full">
      <div className="px-4 py-3 border-b border-border-subtle">
        <h3 className="text-sm font-semibold text-text-primary">
          Participants
        </h3>
        <p className="text-xs text-text-tertiary mt-0.5">
          {participants.length} member{participants.length !== 1 ? 's' : ''}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto py-2">
        {participants.map((participant, index) => {
          const pNum = (index % 8) + 1;
          const isActive = participant.id === activeParticipantId;

          return (
            <ParticipantRow
              key={participant.id}
              participant={participant}
              participantNum={pNum}
              isActive={isActive}
            />
          );
        })}
      </div>
    </div>
  );
}

interface ParticipantRowProps {
  participant: Persona;
  participantNum: number;
  isActive: boolean;
}

function ParticipantRow({
  participant,
  participantNum,
  isActive,
}: ParticipantRowProps) {
  const { name, demographics, personality } = participant;
  const traitSummary = `Age ${demographics.age} \u00B7 ${demographics.occupation}`;

  return (
    <div
      className={`
        px-4 py-3 transition-colors duration-200
        ${isActive ? 'bg-accent-muted animate-pulse-glow' : 'hover:bg-surface-raised'}
      `}
    >
      <div className="flex items-start gap-3">
        {/* Avatar */}
        <div
          className="flex-shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold"
          style={{
            backgroundColor: `var(--p${participantNum}-bg)`,
            color: `var(--p${participantNum})`,
            border: `1.5px solid var(--p${participantNum})`,
          }}
        >
          {getInitials(name)}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span
              className="text-sm font-semibold truncate"
              style={{ color: `var(--p${participantNum})` }}
            >
              {name}
            </span>
            {isActive && (
              <span className="text-[10px] text-accent font-medium flex-shrink-0">
                Speaking...
              </span>
            )}
          </div>

          <p className="text-xs text-text-tertiary mt-0.5 truncate">
            {traitSummary}
          </p>

          {/* Compact OCEAN bars */}
          <div className="mt-2 space-y-[3px]">
            {OCEAN_TRAITS.map(({ key, label }) => {
              const value = personality[key];
              const pct = ((value - 1) / 9) * 100;

              return (
                <div key={key} className="flex items-center gap-1.5">
                  <span className="text-[9px] text-text-muted w-3 font-mono leading-none">
                    {label}
                  </span>
                  <div className="flex-1 h-[3px] rounded-full bg-surface-overlay overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: `var(--p${participantNum})`,
                        opacity: 0.7,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
