'use client';

import { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { useSessionStore } from '@/stores/session-store';
import { useSettingsStore } from '@/stores/settings-store';
import { getSession } from '@/lib/utils/storage';
import type { AsyncSessionConfig, AsyncPrompt, AsyncResponse } from '@/types/session';
import Link from 'next/link';

export default function AsyncSessionPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  const router = useRouter();
  const { currentSession, setCurrentSession, updateSessionStatus, addAsyncResponse, persistCurrentSession } = useSessionStore();
  const { apiKey } = useSettingsStore();
  const [mounted, setMounted] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [activePromptSetIndex, setActivePromptSetIndex] = useState(0);
  const [activePromptIndex, setActivePromptIndex] = useState(0);
  const [processedPrompts, setProcessedPrompts] = useState<Set<string>>(new Set());

  useEffect(() => {
    setMounted(true);
    const session = getSession(sessionId);
    if (session) {
      setCurrentSession(session);
      if (session.status === 'draft') updateSessionStatus('active');
      // Track already processed prompts
      const processed = new Set<string>();
      for (const r of session.asyncResponses || []) {
        processed.add(r.promptId);
      }
      setProcessedPrompts(processed);
    }
  }, [sessionId, setCurrentSession, updateSessionStatus]);

  if (!mounted || !currentSession) {
    return (
      <div className="flex items-center justify-center h-[calc(100vh-64px)]">
        <svg className="animate-spin h-8 w-8 text-accent" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
      </div>
    );
  }

  if (currentSession.config.mode !== 'async') {
    router.push(`/sessions/${sessionId}`);
    return null;
  }

  const config = currentSession.config as AsyncSessionConfig;
  const responses = currentSession.asyncResponses || [];

  async function runPrompt(prompt: AsyncPrompt) {
    if (!apiKey || processing) return;
    setProcessing(true);

    try {
      // First pass: independent responses
      const res = await fetch('/api/async-respond', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-openrouter-key': apiKey },
        body: JSON.stringify({
          prompt,
          participants: config.personas,
          modelId: config.modelId || 'anthropic/claude-sonnet-4',
          temperature: config.temperature || 0.8,
          topic: config.topic,
        }),
      });

      if (!res.ok) throw new Error('Failed to generate responses');
      const data = await res.json();

      for (const r of data.responses) {
        addAsyncResponse({
          ...r,
          sessionId,
          promptSetId: config.promptSets[activePromptSetIndex]?.id || '',
        });
      }

      // Second pass if peer interaction is enabled
      if (config.allowPeerInteraction) {
        const peerRes = await fetch('/api/async-respond', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-openrouter-key': apiKey },
          body: JSON.stringify({
            prompt,
            participants: config.personas.slice(0, 5), // Only a subset reacts
            modelId: config.modelId || 'anthropic/claude-sonnet-4',
            temperature: config.temperature || 0.8,
            topic: config.topic,
            priorResponses: data.responses,
          }),
        });

        if (peerRes.ok) {
          const peerData = await peerRes.json();
          for (const r of peerData.responses) {
            addAsyncResponse({
              ...r,
              sessionId,
              promptSetId: config.promptSets[activePromptSetIndex]?.id || '',
            });
          }
        }
      }

      setProcessedPrompts((prev) => new Set([...prev, prompt.id]));
      persistCurrentSession();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to generate responses');
    } finally {
      setProcessing(false);
    }
  }

  const currentPromptSet = config.promptSets[activePromptSetIndex];
  const currentPrompt = currentPromptSet?.prompts[activePromptIndex];
  const promptResponses = currentPrompt
    ? responses.filter((r) => r.promptId === currentPrompt.id)
    : [];

  const participantColors = ['#818cf8', '#34d399', '#fbbf24', '#f472b6', '#38bdf8', '#fb923c', '#a78bfa', '#4ade80'];

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] px-2 py-0.5 rounded-full font-medium uppercase tracking-wider bg-accent-warm-muted text-accent-warm">Async</span>
            <h1 className="text-xl font-bold text-text-primary">{config.topic}</h1>
          </div>
          <p className="text-sm text-text-tertiary">
            {config.personas.length} participants · {responses.length} responses collected
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => {
              updateSessionStatus('completed');
              persistCurrentSession();
            }}
            className="rounded-lg border border-border px-4 py-2 text-xs font-medium text-text-secondary hover:text-text-primary transition-colors"
          >
            Complete Session
          </button>
          <Link
            href={`/sessions/${sessionId}/report`}
            className="rounded-lg bg-accent-warm/20 border border-accent-warm/30 px-4 py-2 text-xs font-medium text-accent-warm hover:bg-accent-warm/30 transition-colors"
          >
            Generate Report
          </Link>
        </div>
      </div>

      {/* Prompt Set Tabs */}
      {config.promptSets.length > 1 && (
        <div className="flex gap-1 mb-6 bg-surface-raised rounded-lg p-1 w-fit">
          {config.promptSets.map((ps, i) => (
            <button
              key={ps.id}
              onClick={() => { setActivePromptSetIndex(i); setActivePromptIndex(0); }}
              className={`px-4 py-1.5 text-sm rounded-md transition-colors ${
                activePromptSetIndex === i
                  ? 'bg-surface-overlay text-text-primary font-medium'
                  : 'text-text-tertiary hover:text-text-secondary'
              }`}
            >
              {ps.title}
            </button>
          ))}
        </div>
      )}

      {/* Prompt Navigation */}
      {currentPromptSet && (
        <div className="flex gap-2 mb-6">
          {currentPromptSet.prompts.map((p, i) => (
            <button
              key={p.id}
              onClick={() => setActivePromptIndex(i)}
              className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
                activePromptIndex === i
                  ? 'border-accent bg-accent-muted text-accent'
                  : processedPrompts.has(p.id)
                    ? 'border-success/30 bg-success-muted text-success'
                    : 'border-border-subtle text-text-tertiary hover:border-border'
              }`}
            >
              Q{i + 1}: {p.type}
            </button>
          ))}
        </div>
      )}

      {/* Current Prompt */}
      {currentPrompt && (
        <div className="mb-6">
          <div className="bg-surface rounded-xl border border-border-subtle p-5 mb-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-surface-raised text-text-tertiary uppercase tracking-wider">{currentPrompt.type}</span>
              {!processedPrompts.has(currentPrompt.id) && (
                <button
                  onClick={() => runPrompt(currentPrompt)}
                  disabled={processing}
                  className="rounded-lg bg-accent px-4 py-1.5 text-xs font-medium text-white hover:bg-accent-hover transition-colors disabled:opacity-50 flex items-center gap-2"
                >
                  {processing ? (
                    <>
                      <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                      Processing...
                    </>
                  ) : 'Run Prompt'}
                </button>
              )}
            </div>
            <p className="text-sm text-text-primary">{currentPrompt.question}</p>
            {currentPrompt.stimulus && (
              <div className="mt-3 bg-surface-raised rounded-lg p-3 text-sm text-text-secondary border-l-2 border-accent-warm/30">
                {currentPrompt.stimulus}
              </div>
            )}
          </div>

          {/* Responses */}
          {promptResponses.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-medium text-text-tertiary uppercase tracking-wider">
                {promptResponses.filter((r) => !r.isPeerReaction).length} Responses
                {promptResponses.some((r) => r.isPeerReaction) && ` + ${promptResponses.filter((r) => r.isPeerReaction).length} Peer Reactions`}
              </h3>
              {promptResponses.map((response, ri) => {
                const pIndex = config.personas.findIndex((p) => p.id === response.participantId);
                const color = participantColors[pIndex % participantColors.length];
                const initials = response.participantName.split(' ').map((w) => w[0]).join('').slice(0, 2);

                return (
                  <div
                    key={response.id}
                    className={`bg-surface rounded-xl border p-4 animate-fade-in-up ${
                      response.isPeerReaction ? 'border-accent-warm/20 ml-8' : 'border-border-subtle'
                    }`}
                    style={{ animationDelay: `${ri * 0.05}s` }}
                  >
                    <div className="flex items-center gap-2.5 mb-2">
                      <div
                        className="w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                        style={{ backgroundColor: color + '25', color }}
                      >
                        {initials}
                      </div>
                      <span className="text-sm font-medium" style={{ color }}>{response.participantName}</span>
                      {response.isPeerReaction && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-accent-warm-muted text-accent-warm">peer reaction</span>
                      )}
                      {response.ratingValue !== undefined && (
                        <span className="text-xs font-medium text-accent ml-auto">Rating: {response.ratingValue}</span>
                      )}
                    </div>
                    <p className="text-sm text-text-secondary leading-relaxed">{response.content}</p>
                  </div>
                );
              })}
            </div>
          )}

          {promptResponses.length === 0 && processedPrompts.has(currentPrompt.id) && (
            <p className="text-sm text-text-tertiary text-center py-8">No responses collected for this prompt.</p>
          )}

          {promptResponses.length === 0 && !processedPrompts.has(currentPrompt.id) && (
            <p className="text-sm text-text-tertiary text-center py-8">
              Click &ldquo;Run Prompt&rdquo; to collect responses from all participants.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
