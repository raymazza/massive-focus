'use client';

interface TypingIndicatorProps {
  participantName: string;
  color?: string;
}

export function TypingIndicator({
  participantName,
  color = 'var(--text-secondary)',
}: TypingIndicatorProps) {
  return (
    <div className="flex items-center gap-2 py-2 px-1 animate-fade-in-up">
      <span className="text-xs font-medium" style={{ color }}>
        {participantName} is responding
      </span>
      <span className="flex items-center gap-[3px]">
        <span
          className="typing-dot w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: color }}
        />
        <span
          className="typing-dot w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: color }}
        />
        <span
          className="typing-dot w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: color }}
        />
      </span>
    </div>
  );
}
