'use client';

import { useMemo, useState, useEffect, useRef } from 'react';
import { useSettingsStore } from '@/stores/settings-store';
import type { Persona } from '@/types/persona';
import type { Message } from '@/types/session';

interface ParticipantPanelProps {
  participants: Persona[];
  activeParticipantId?: string | null;
  messages: Message[];
  onParticipantClick?: (persona: Persona) => void;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

/**
 * Simple keyword-based sentiment analysis.
 * Returns an emoji + label for the participant's general sentiment.
 */
function deriveSentiment(content: string): { emoji: string; label: string } {
  const lower = content.toLowerCase();

  const positiveWords = ['love', 'great', 'amazing', 'excited', 'enjoy', 'fantastic', 'wonderful', 'excellent', 'happy', 'like', 'prefer', 'impressed', 'helpful', 'useful', 'good', 'awesome', 'perfect', 'brilliant', 'agree', 'absolutely', 'definitely', 'interesting'];
  const negativeWords = ['hate', 'terrible', 'awful', 'bad', 'worst', 'dislike', 'disappoint', 'frustrat', 'annoying', 'horrible', 'useless', 'waste', 'concern', 'worry', 'doubt', 'skeptic', 'problem', 'issue', 'difficult', 'confus', 'expensive', 'disagree', 'unfortunately'];
  const mixedWords = ['but', 'however', 'although', 'on the other hand', 'mixed feelings', 'not sure', 'depends', 'both'];

  let posScore = 0;
  let negScore = 0;
  let hasMixed = false;

  for (const w of positiveWords) {
    if (lower.includes(w)) posScore++;
  }
  for (const w of negativeWords) {
    if (lower.includes(w)) negScore++;
  }
  for (const w of mixedWords) {
    if (lower.includes(w)) hasMixed = true;
  }

  if (posScore > 0 && negScore > 0) return { emoji: '\u2754', label: 'mixed' };
  if (hasMixed && (posScore > 0 || negScore > 0)) return { emoji: '\u2754', label: 'mixed' };
  if (posScore > negScore && posScore >= 2) return { emoji: '\u2764\uFE0F', label: 'positive' };
  if (negScore > posScore && negScore >= 2) return { emoji: '\u{1F9CA}', label: 'negative' };
  if (posScore > 0) return { emoji: '\u2764\uFE0F', label: 'positive' };
  if (negScore > 0) return { emoji: '\u{1F9CA}', label: 'negative' };
  return { emoji: '\u2754', label: 'neutral' };
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).length;
}

export function ParticipantPanel({
  participants,
  activeParticipantId,
  messages,
  onParticipantClick,
}: ParticipantPanelProps) {
  const apiKey = useSettingsStore((s) => s.apiKey);
  const modelId = useSettingsStore((s) => s.defaultModelId);

  const [summaries, setSummaries] = useState<Record<string, string>>({});
  const summarizedMsgIds = useRef<Set<string>>(new Set());

  // Build a map of participantId -> last message
  const lastMessageMap = useMemo(() => {
    const map: Record<string, Message> = {};
    for (const msg of messages) {
      if (msg.role === 'participant' && msg.participantId) {
        map[msg.participantId] = msg; // last one wins (messages are in order)
      }
    }
    return map;
  }, [messages]);

  // AI-summarize new finalized messages
  useEffect(() => {
    if (!apiKey || !modelId) return;

    const toSummarize: { id: string; content: string }[] = [];

    for (const [participantId, msg] of Object.entries(lastMessageMap)) {
      if (msg.isStreaming) continue;
      if (summarizedMsgIds.current.has(msg.id)) continue;
      summarizedMsgIds.current.add(msg.id);

      // Short messages (≤12 words) don't need AI summarization
      if (wordCount(msg.content) <= 12) {
        setSummaries((prev) => ({ ...prev, [participantId]: msg.content }));
        continue;
      }

      toSummarize.push({ id: participantId, content: msg.content });
    }

    if (toSummarize.length === 0) return;

    // Mark as "summarizing" for loading state
    setSummaries((prev) => {
      const next = { ...prev };
      for (const item of toSummarize) {
        next[item.id] = '__loading__';
      }
      return next;
    });

    fetch('/api/summarize', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-openrouter-key': apiKey,
      },
      body: JSON.stringify({
        items: toSummarize,
        modelId,
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.summaries) {
          setSummaries((prev) => ({ ...prev, ...data.summaries }));
        } else {
          // API error — fall back to truncated raw text
          setSummaries((prev) => {
            const next = { ...prev };
            for (const item of toSummarize) {
              if (next[item.id] === '__loading__') {
                next[item.id] = item.content.slice(0, 80) + '…';
              }
            }
            return next;
          });
        }
      })
      .catch(() => {
        // Network error — fall back to truncated raw text
        setSummaries((prev) => {
          const next = { ...prev };
          for (const item of toSummarize) {
            if (next[item.id] === '__loading__') {
              next[item.id] = item.content.slice(0, 80) + '…';
            }
          }
          return next;
        });
      });
  }, [lastMessageMap, apiKey, modelId]);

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
          const lastMessage = lastMessageMap[participant.id];
          const summary = summaries[participant.id];

          return (
            <ParticipantRow
              key={participant.id}
              participant={participant}
              participantNum={pNum}
              isActive={isActive}
              lastMessage={lastMessage}
              summary={summary}
              onClick={() => onParticipantClick?.(participant)}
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
  lastMessage?: Message;
  summary?: string;
  onClick?: () => void;
}

function ParticipantRow({
  participant,
  participantNum,
  isActive,
  lastMessage,
  summary,
  onClick,
}: ParticipantRowProps) {
  const { name, demographics } = participant;
  const traitSummary = `Age ${demographics.age} \u00B7 ${demographics.occupation}`;
  const sentiment = lastMessage ? deriveSentiment(lastMessage.content) : null;

  const isLoading = summary === '__loading__';

  return (
    <div
      onClick={onClick}
      className={`
        px-4 py-3 transition-colors duration-200 cursor-pointer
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
          <div className="flex items-center gap-1.5">
            <span
              className="text-sm font-semibold truncate"
              style={{ color: `var(--p${participantNum})` }}
            >
              {name}
            </span>
            {/* Emoji sentiment indicator */}
            {sentiment && (
              <span
                className="text-sm shrink-0"
                title={`Sentiment: ${sentiment.label}`}
              >
                {sentiment.emoji}
              </span>
            )}
            {isActive && (
              <span className="text-[10px] text-accent font-medium flex-shrink-0">
                Speaking...
              </span>
            )}
          </div>

          <p className="text-xs text-text-tertiary mt-0.5 truncate">
            {traitSummary}
          </p>

          {/* AI summary of last message */}
          {lastMessage ? (
            isLoading ? (
              <p className="text-[11px] text-text-muted mt-1.5 italic animate-pulse">
                Summarizing&hellip;
              </p>
            ) : summary ? (
              <p className="text-[11px] text-text-secondary mt-1.5 line-clamp-2 leading-relaxed">
                {summary}
              </p>
            ) : (
              <p className="text-[11px] text-text-secondary mt-1.5 line-clamp-2 leading-relaxed italic">
                &ldquo;{lastMessage.content}&rdquo;
              </p>
            )
          ) : (
            <p className="text-[11px] text-text-muted mt-1.5 italic">
              Hasn&apos;t spoken yet
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
