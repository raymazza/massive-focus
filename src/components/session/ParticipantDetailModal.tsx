'use client';

import { useEffect, useRef } from 'react';
import type { Persona, OceanTrait } from '@/types/persona';
import type { Message } from '@/types/session';

interface ParticipantDetailModalProps {
  persona: Persona;
  messages: Message[];
  participantNum: number;
  onClose: () => void;
}

const OCEAN_LABELS: Record<OceanTrait, string> = {
  openness: 'Openness',
  conscientiousness: 'Conscientiousness',
  extraversion: 'Extraversion',
  agreeableness: 'Agreeableness',
  neuroticism: 'Neuroticism',
};

const CONV_STYLE_LABELS: { key: keyof Persona['conversationalStyle']; label: string; low: string; high: string }[] = [
  { key: 'verbosity', label: 'Verbosity', low: 'Terse', high: 'Verbose' },
  { key: 'assertiveness', label: 'Assertiveness', low: 'Passive', high: 'Dominant' },
  { key: 'analyticalVsEmotional', label: 'Thinking Style', low: 'Emotional', high: 'Analytical' },
  { key: 'conformity', label: 'Conformity', low: 'Independent', high: 'Follower' },
  { key: 'skepticism', label: 'Skepticism', low: 'Trusting', high: 'Contrarian' },
];

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export function ParticipantDetailModal({
  persona,
  messages,
  participantNum,
  onClose,
}: ParticipantDetailModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const color = `var(--p${participantNum})`;
  const colorBg = `var(--p${participantNum}-bg)`;

  // Close on Escape key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  // Close on backdrop click
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === overlayRef.current) onClose();
  };

  const participantMessages = messages.filter(
    (m) => m.participantId === persona.id && m.role === 'participant',
  );

  const initials = persona.name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <div
      ref={overlayRef}
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
    >
      <div className="bg-surface rounded-2xl border border-border-subtle shadow-2xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden animate-fade-in-up">
        {/* Header */}
        <div className="px-6 py-4 border-b border-border-subtle flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold"
              style={{
                backgroundColor: colorBg,
                color,
                border: `1.5px solid ${color}`,
              }}
            >
              {initials}
            </div>
            <div>
              <h2 className="text-base font-semibold text-text-primary">{persona.name}</h2>
              <p className="text-xs text-text-tertiary">
                {persona.demographics.age} · {persona.demographics.gender} · {persona.demographics.occupation}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-text-muted hover:text-text-primary p-1.5 rounded-lg hover:bg-surface-raised transition-colors"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Scrollable content */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Demographics */}
          <section>
            <h3 className="text-xs font-medium text-text-tertiary uppercase tracking-wider mb-2">Demographics</h3>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
              <div><span className="text-text-muted">Location:</span> <span className="text-text-primary">{persona.demographics.location} ({persona.demographics.locationType})</span></div>
              <div><span className="text-text-muted">Education:</span> <span className="text-text-primary">{persona.demographics.education}</span></div>
              <div><span className="text-text-muted">Income:</span> <span className="text-text-primary">{persona.demographics.income}</span></div>
              <div><span className="text-text-muted">Family:</span> <span className="text-text-primary">{persona.demographics.familyStatus}</span></div>
              <div><span className="text-text-muted">Employment:</span> <span className="text-text-primary">{persona.demographics.employmentStatus}</span></div>
              <div><span className="text-text-muted">Ethnicity:</span> <span className="text-text-primary">{persona.demographics.ethnicity}</span></div>
            </div>
          </section>

          {/* Background */}
          <section>
            <h3 className="text-xs font-medium text-text-tertiary uppercase tracking-wider mb-2">Background</h3>
            <p className="text-sm text-text-primary leading-relaxed">{persona.background}</p>
          </section>

          {/* OCEAN Personality */}
          <section>
            <h3 className="text-xs font-medium text-text-tertiary uppercase tracking-wider mb-2">OCEAN Personality</h3>
            <div className="space-y-2">
              {(Object.keys(OCEAN_LABELS) as OceanTrait[]).map((trait) => (
                <div key={trait} className="flex items-center gap-2">
                  <span className="text-xs text-text-secondary w-28 shrink-0">{OCEAN_LABELS[trait]}</span>
                  <div className="flex-1 h-2 rounded-full bg-surface-raised overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${persona.personality[trait] * 10}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                  <span className="text-xs text-text-muted w-6 text-right">{persona.personality[trait]}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Conversational Style */}
          <section>
            <h3 className="text-xs font-medium text-text-tertiary uppercase tracking-wider mb-2">Conversational Style</h3>
            <div className="space-y-2">
              {CONV_STYLE_LABELS.map(({ key, label, low, high }) => (
                <div key={key} className="flex items-center gap-2">
                  <span className="text-xs text-text-secondary w-28 shrink-0">{label}</span>
                  <span className="text-[10px] text-text-muted w-16 text-right">{low}</span>
                  <div className="flex-1 h-2 rounded-full bg-surface-raised overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${persona.conversationalStyle[key] * 10}%`,
                        backgroundColor: color,
                        opacity: 0.7,
                      }}
                    />
                  </div>
                  <span className="text-[10px] text-text-muted w-16">{high}</span>
                  <span className="text-xs text-text-muted w-6 text-right">{persona.conversationalStyle[key]}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Psychographics */}
          <section>
            <h3 className="text-xs font-medium text-text-tertiary uppercase tracking-wider mb-2">Psychographics</h3>
            <div className="space-y-1.5 text-sm">
              {persona.psychographics.coreValues.length > 0 && (
                <div>
                  <span className="text-text-muted">Core Values:</span>{' '}
                  <span className="text-text-primary">{persona.psychographics.coreValues.join(', ')}</span>
                </div>
              )}
              {persona.psychographics.lifestyle && (
                <div>
                  <span className="text-text-muted">Lifestyle:</span>{' '}
                  <span className="text-text-primary">{persona.psychographics.lifestyle}</span>
                </div>
              )}
              {persona.psychographics.interests.length > 0 && (
                <div>
                  <span className="text-text-muted">Interests:</span>{' '}
                  <span className="text-text-primary">{persona.psychographics.interests.join(', ')}</span>
                </div>
              )}
              {persona.psychographics.mediaConsumption.length > 0 && (
                <div>
                  <span className="text-text-muted">Media:</span>{' '}
                  <span className="text-text-primary">{persona.psychographics.mediaConsumption.join(', ')}</span>
                </div>
              )}
            </div>
          </section>

          {/* Behavioral */}
          <section>
            <h3 className="text-xs font-medium text-text-tertiary uppercase tracking-wider mb-2">Behavioral Profile</h3>
            <div className="grid grid-cols-2 gap-x-6 gap-y-1.5 text-sm">
              <div><span className="text-text-muted">Brand Loyalty:</span> <span className="text-text-primary">{persona.behavioral.brandLoyalty}</span></div>
              <div><span className="text-text-muted">Tech Adoption:</span> <span className="text-text-primary">{persona.behavioral.techAdoption}</span></div>
              <div><span className="text-text-muted">Category Exp:</span> <span className="text-text-primary">{persona.behavioral.categoryExperience}</span></div>
              <div><span className="text-text-muted">Decision Role:</span> <span className="text-text-primary">{persona.behavioral.decisionRole}</span></div>
              {persona.behavioral.purchaseBehavior && (
                <div className="col-span-2"><span className="text-text-muted">Purchase Behavior:</span> <span className="text-text-primary">{persona.behavioral.purchaseBehavior}</span></div>
              )}
            </div>
          </section>

          {/* Comment History */}
          <section>
            <h3 className="text-xs font-medium text-text-tertiary uppercase tracking-wider mb-2">
              Message History ({participantMessages.length})
            </h3>
            {participantMessages.length === 0 ? (
              <p className="text-sm text-text-muted italic">No messages yet.</p>
            ) : (
              <div className="space-y-2">
                {participantMessages.map((msg) => (
                  <div key={msg.id} className="rounded-lg px-3 py-2" style={{ backgroundColor: colorBg }}>
                    <p className="text-sm text-text-primary whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                    <span className="text-[10px] text-text-muted mt-1 block">{formatTime(msg.timestamp)}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
