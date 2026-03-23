'use client';

import type { Message } from '@/types/session';
import { formatTime } from '@/lib/utils/date';

interface ChatMessageProps {
  message: Message;
  colorIndex?: number;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function ChatMessage({ message, colorIndex = 0 }: ChatMessageProps) {
  const { role, content, timestamp, isStreaming, participantName } = message;
  const participantNum = colorIndex + 1; // CSS vars are 1-indexed (--p1 through --p8)

  // Split into paragraphs for multi-bubble rendering (skip during streaming)
  const paragraphs = isStreaming
    ? [content]
    : content.split(/\n\n+/).filter((p) => p.trim());

  // Ensure at least one bubble even if content is empty/whitespace
  if (paragraphs.length === 0) paragraphs.push(content);

  // ---- System messages ----
  if (role === 'system') {
    return (
      <div className="flex justify-center py-2 animate-fade-in-up">
        <p className="text-xs italic text-text-tertiary text-center max-w-md">
          {content}
        </p>
      </div>
    );
  }

  // ---- Moderator messages ----
  if (role === 'moderator') {
    return (
      <div className="flex justify-end animate-fade-in-up">
        <div className="max-w-md flex flex-col items-end gap-1.5">
          {paragraphs.map((para, i) => (
            <div
              key={i}
              className={`${i === paragraphs.length - 1 ? 'rounded-2xl rounded-br-sm' : 'rounded-2xl'} bg-accent-muted px-4 py-2.5`}
            >
              <p className="text-base text-text-primary whitespace-pre-wrap leading-relaxed">
                {para}
                {isStreaming && i === paragraphs.length - 1 && <StreamingCursor />}
              </p>
            </div>
          ))}
          <span className="text-[10px] text-text-tertiary tabular-nums px-1">
            {formatTime(timestamp)}
          </span>
        </div>
      </div>
    );
  }

  // ---- Participant messages ----
  return (
    <div className="flex items-start gap-3 animate-fade-in-up">
      {/* Avatar */}
      <div
        className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-[11px] font-bold"
        style={{
          backgroundColor: `var(--p${participantNum}-bg)`,
          color: `var(--p${participantNum})`,
          border: `1.5px solid var(--p${participantNum})`,
        }}
      >
        {participantName ? getInitials(participantName) : '?'}
      </div>

      {/* Message body */}
      <div className="max-w-md flex flex-col gap-1.5">
        {/* Name */}
        <span
          className="text-xs font-semibold leading-none"
          style={{ color: `var(--p${participantNum})` }}
        >
          {participantName || 'Participant'}
        </span>

        {/* Bubbles — one per paragraph */}
        {paragraphs.map((para, i) => (
          <div
            key={i}
            className={`${i === 0 ? 'rounded-2xl rounded-tl-sm' : 'rounded-2xl'} px-4 py-2.5`}
            style={{
              backgroundColor: `var(--p${participantNum}-bg)`,
              borderLeft: `2px solid var(--p${participantNum})`,
            }}
          >
            <p className="text-base text-text-primary whitespace-pre-wrap leading-relaxed">
              {para}
              {isStreaming && i === paragraphs.length - 1 && <StreamingCursor />}
            </p>
          </div>
        ))}

        {/* Timestamp */}
        <span className="text-[10px] text-text-tertiary tabular-nums px-1">
          {formatTime(timestamp)}
        </span>
      </div>
    </div>
  );
}

function StreamingCursor() {
  return (
    <span
      className="inline-block w-[2px] h-[14px] ml-0.5 bg-accent align-text-bottom animate-pulse"
      aria-hidden="true"
    />
  );
}
