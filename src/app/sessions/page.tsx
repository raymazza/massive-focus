'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSessionStore } from '@/stores/session-store';
import { formatRelative, formatDate } from '@/lib/utils/date';

export default function SessionListPage() {
  const { sessions, loadAllSessions, deleteSession } = useSessionStore();
  const [mounted, setMounted] = useState(false);
  const [filter, setFilter] = useState<'all' | 'live' | 'async'>('all');

  useEffect(() => {
    setMounted(true);
    loadAllSessions();
  }, [loadAllSessions]);

  if (!mounted) return null;

  const filtered = filter === 'all'
    ? sessions
    : sessions.filter((s) => s.config.mode === filter);

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-text-primary mb-1">Sessions</h1>
          <p className="text-sm text-text-secondary">{sessions.length} total sessions</p>
        </div>
        <Link
          href="/sessions/new"
          className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 5v14M5 12h14" />
          </svg>
          New Session
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-1 mb-6 bg-surface-raised rounded-lg p-1 w-fit">
        {(['all', 'live', 'async'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-1.5 text-sm rounded-md transition-colors ${
              filter === f
                ? 'bg-surface-overlay text-text-primary font-medium'
                : 'text-text-tertiary hover:text-text-secondary'
            }`}
          >
            {f === 'all' ? 'All' : f === 'live' ? 'Live' : 'Async'}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20">
          <div className="w-16 h-16 rounded-full bg-surface-raised flex items-center justify-center mx-auto mb-4">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
            </svg>
          </div>
          <p className="text-text-secondary mb-2">No sessions yet</p>
          <p className="text-sm text-text-tertiary mb-6">Start your first AI focus group session.</p>
          <Link
            href="/sessions/new"
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
          >
            Create Session
          </Link>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((session) => (
            <div
              key={session.id}
              className="group flex items-center justify-between bg-surface rounded-xl border border-border-subtle px-5 py-4 hover:border-border transition-colors"
            >
              <Link
                href={session.config.mode === 'live' ? `/sessions/${session.id}` : `/sessions/${session.id}/async`}
                className="flex-1 min-w-0"
              >
                <div className="flex items-center gap-3 mb-1.5">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium uppercase tracking-wider shrink-0 ${
                    session.config.mode === 'live' ? 'bg-accent-muted text-accent' : 'bg-accent-warm-muted text-accent-warm'
                  }`}>
                    {session.config.mode}
                  </span>
                  <h3 className="text-sm font-medium text-text-primary truncate">{session.config.topic}</h3>
                </div>
                <div className="flex items-center gap-4 text-xs text-text-tertiary">
                  <span>{session.config.personas.length} participants</span>
                  <span>{formatDate(session.createdAt)}</span>
                  <span>{session.messages.length} messages</span>
                </div>
              </Link>

              <div className="flex items-center gap-3">
                <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium ${
                  session.status === 'completed' ? 'bg-success-muted text-success' :
                  session.status === 'active' ? 'bg-accent-muted text-accent' :
                  session.status === 'draft' ? 'bg-surface-raised text-text-tertiary' :
                  'bg-surface-raised text-text-muted'
                }`}>
                  {session.status}
                </span>

                {session.reportId && (
                  <Link
                    href={`/sessions/${session.id}/report`}
                    className="text-xs text-accent hover:text-accent-hover"
                  >
                    View Report
                  </Link>
                )}

                <span className="text-xs text-text-muted">{formatRelative(session.createdAt)}</span>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    if (confirm('Delete this session?')) deleteSession(session.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-text-muted hover:text-danger transition-all p-1"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                  </svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
