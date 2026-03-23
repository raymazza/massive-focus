'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/stores/session-store';
import { useSettingsStore } from '@/stores/settings-store';
import { getSession } from '@/lib/utils/storage';
import { ChatInterface } from '@/components/session/ChatInterface';
import { ParticipantPanel } from '@/components/session/ParticipantPanel';
import { ParticipantDetailModal } from '@/components/session/ParticipantDetailModal';
import { MaterialsList } from '@/components/upload/MaterialsList';
import Link from 'next/link';
import type { Persona } from '@/types/persona';

export default function LiveSessionPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  const router = useRouter();
  const { currentSession, setCurrentSession, updateSessionStatus } = useSessionStore();
  const { apiKey } = useSettingsStore();
  const [mounted, setMounted] = useState(false);
  const [selectedParticipant, setSelectedParticipant] = useState<Persona | null>(null);

  useEffect(() => {
    setMounted(true);
    const session = getSession(sessionId);
    if (session) {
      setCurrentSession(session);
      if (session.status === 'draft') {
        updateSessionStatus('active');
      }
    }
  }, [sessionId, setCurrentSession, updateSessionStatus]);

  if (!mounted || !currentSession) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-64px)]">
        <div className="text-center">
          <svg className="animate-spin h-8 w-8 text-accent mx-auto mb-4" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-text-secondary">Loading session...</p>
        </div>
      </div>
    );
  }

  if (currentSession.config.mode !== 'live') {
    router.push(`/sessions/${sessionId}/async`);
    return null;
  }

  const isCompleted = currentSession.status === 'completed';

  return (
    <>
      <div className="flex h-[calc(100vh-64px)]">
        {/* Participant Panel (left sidebar) */}
        <div className="w-72 shrink-0 border-r border-border-subtle bg-surface overflow-y-auto">
          <div className="p-4 border-b border-border-subtle">
            <h2 className="text-sm font-semibold text-text-primary truncate">{currentSession.config.topic}</h2>
            <p className="text-xs text-text-tertiary mt-1">
              {currentSession.config.personas.length} participants ·{' '}
              {currentSession.messages.length} messages
            </p>
          </div>
          <ParticipantPanel
            participants={currentSession.config.personas}
            activeParticipantId={useSessionStore.getState().activeParticipantId}
            messages={currentSession.messages}
            onParticipantClick={(persona) => setSelectedParticipant(persona)}
          />
          {currentSession.config.materials && currentSession.config.materials.length > 0 && (
            <div className="px-4 py-3 border-t border-border-subtle">
              <h3 className="text-[10px] font-medium text-text-tertiary uppercase tracking-wider mb-2">Reference Materials</h3>
              <MaterialsList materials={currentSession.config.materials} compact />
            </div>
          )}
          <div className="p-4 border-t border-border-subtle space-y-2">
            {!isCompleted && (
              <button
                onClick={() => {
                  updateSessionStatus('completed');
                  useSessionStore.getState().persistCurrentSession();
                }}
                className="w-full rounded-lg border border-border px-4 py-2 text-xs font-medium text-text-secondary hover:text-text-primary hover:border-accent transition-colors"
              >
                End Session
              </button>
            )}
            <Link
              href={`/sessions/${sessionId}/report`}
              className="block w-full rounded-lg bg-accent-warm/20 border border-accent-warm/30 px-4 py-2 text-xs font-medium text-accent-warm hover:bg-accent-warm/30 transition-colors text-center"
            >
              {isCompleted ? 'View Report' : 'Generate Report'}
            </Link>
          </div>
        </div>

        {/* Chat area */}
        <div className="flex-1 flex flex-col">
          <ChatInterface sessionId={sessionId} />
        </div>
      </div>

      {/* Participant detail modal */}
      {selectedParticipant && (
        <ParticipantDetailModal
          persona={selectedParticipant}
          messages={currentSession.messages}
          participantNum={(currentSession.config.personas.findIndex(p => p.id === selectedParticipant.id) % 8) + 1}
          onClose={() => setSelectedParticipant(null)}
        />
      )}
    </>
  );
}
