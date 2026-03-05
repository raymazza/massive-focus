'use client';

import { useRouter } from 'next/navigation';
import type { Session, SessionStatus } from '@/types/session';
import { formatRelative } from '@/lib/utils/date';
import { Badge } from '@/components/ui/Badge';

interface SessionCardProps {
  session: Session;
}

const statusConfig: Record<
  SessionStatus,
  { label: string; variant: 'default' | 'success' | 'warning' | 'danger' | 'info' }
> = {
  draft: { label: 'Draft', variant: 'default' },
  active: { label: 'Active', variant: 'info' },
  completed: { label: 'Completed', variant: 'success' },
  archived: { label: 'Archived', variant: 'warning' },
};

export function SessionCard({ session }: SessionCardProps) {
  const router = useRouter();
  const { config, status, createdAt } = session;
  const { label: statusLabel, variant: statusVariant } = statusConfig[status];
  const isLive = config.mode === 'live';

  return (
    <button
      type="button"
      onClick={() => router.push(`/sessions/${session.id}`)}
      className="
        w-full text-left rounded-xl border bg-surface border-border-subtle
        p-4 transition-all duration-200
        hover:border-accent/50 hover:bg-surface-raised
        focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50
        cursor-pointer group
      "
    >
      {/* Top row: topic + badges */}
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold text-text-primary truncate flex-1 group-hover:text-accent transition-colors duration-200">
          {config.topic}
        </h3>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <Badge variant={isLive ? 'info' : 'default'}>
            {isLive ? 'Live' : 'Async'}
          </Badge>
          <Badge variant={statusVariant}>{statusLabel}</Badge>
        </div>
      </div>

      {/* Description preview */}
      {config.description && (
        <p className="mt-1.5 text-xs text-text-tertiary line-clamp-2">
          {config.description}
        </p>
      )}

      {/* Bottom row: meta info */}
      <div className="mt-3 flex items-center gap-3 text-xs text-text-muted">
        {/* Participant count */}
        <span className="flex items-center gap-1">
          <UsersIcon />
          {config.participantCount} participant{config.participantCount !== 1 ? 's' : ''}
        </span>

        {/* Message count for live sessions */}
        {session.messages.length > 0 && (
          <span className="flex items-center gap-1">
            <ChatIcon />
            {session.messages.length} message{session.messages.length !== 1 ? 's' : ''}
          </span>
        )}

        {/* Created date */}
        <span className="ml-auto">{formatRelative(createdAt)}</span>
      </div>
    </button>
  );
}

function UsersIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
    </svg>
  );
}
