'use client';

import { useEffect, useState, use } from 'react';
import { useSettingsStore } from '@/stores/settings-store';
import { getSession } from '@/lib/utils/storage';
import type { Session } from '@/types/session';
import type { Report } from '@/types/report';
import Link from 'next/link';

export default function ReportPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = use(params);
  const { apiKey, defaultModelId } = useSettingsStore();
  const [session, setSession] = useState<Session | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const s = getSession(sessionId);
    setSession(s);
  }, [sessionId]);

  async function handleGenerate() {
    if (!session || !apiKey) return;
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch('/api/report/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-openrouter-key': apiKey,
        },
        body: JSON.stringify({ session, modelId: defaultModelId }),
      });
      if (!res.ok) throw new Error('Failed to generate report');
      const data = await res.json();
      setReport(data.report);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate report');
    } finally {
      setGenerating(false);
    }
  }

  if (!mounted) return null;

  if (!session) {
    return (
      <div className="mx-auto max-w-4xl px-6 py-12 text-center">
        <p className="text-text-secondary">Session not found.</p>
        <Link href="/sessions" className="text-accent hover:text-accent-hover text-sm mt-4 inline-block">
          Back to Sessions
        </Link>
      </div>
    );
  }

  const hasData = session.messages.length > 0 || (session.asyncResponses?.length ?? 0) > 0;

  if (!report && !generating) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <div className="w-16 h-16 rounded-full bg-accent-warm-muted flex items-center justify-center mx-auto mb-6">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--accent-warm)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
          </svg>
        </div>
        <h1 className="text-xl font-bold text-text-primary mb-2">Generate Report</h1>
        <p className="text-sm text-text-secondary mb-6">
          Analyze the focus group {session.config.mode === 'live' ? 'discussion' : 'responses'} and produce a structured research report
          with themes, sentiment analysis, and recommendations.
        </p>
        <p className="text-xs text-text-tertiary mb-6">
          {session.messages.length} messages from {session.config.personas.length} participants
        </p>
        {!hasData && (
          <p className="text-sm text-danger mb-4">No data to analyze. Run the session first.</p>
        )}
        {error && <p className="text-sm text-danger mb-4">{error}</p>}
        <button
          onClick={handleGenerate}
          disabled={!hasData}
          className="rounded-lg bg-accent px-8 py-3 text-sm font-semibold text-white hover:bg-accent-hover transition-colors disabled:opacity-40 shadow-lg shadow-accent/20"
        >
          Generate Report
        </button>
      </div>
    );
  }

  if (generating) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-20 text-center">
        <svg className="animate-spin h-10 w-10 text-accent mx-auto mb-6" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
        </svg>
        <h2 className="text-lg font-semibold text-text-primary mb-2">Analyzing Discussion...</h2>
        <p className="text-sm text-text-secondary">
          Performing thematic analysis, sentiment scoring, and generating recommendations.
          This typically takes 30-60 seconds.
        </p>
      </div>
    );
  }

  if (!report) return null;

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href={`/sessions/${sessionId}`} className="text-sm text-accent hover:text-accent-hover">
              ← Back to Session
            </Link>
          </div>
          <h1 className="text-2xl font-bold text-text-primary">Research Report</h1>
          <p className="text-sm text-text-tertiary mt-1">{session.config.topic}</p>
        </div>
        <div className="text-xs text-text-muted">
          Generated {new Date(report.generatedAt).toLocaleString()}
          <br />Model: {report.modelUsed}
        </div>
      </div>

      {/* Executive Summary */}
      <section className="bg-surface rounded-xl border border-border-subtle p-6 mb-6">
        <h2 className="text-lg font-semibold text-text-primary mb-3">Executive Summary</h2>
        <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-line">{report.executiveSummary}</p>
      </section>

      {/* Methodology */}
      <section className="bg-surface rounded-xl border border-border-subtle p-6 mb-6">
        <h2 className="text-lg font-semibold text-text-primary mb-3">Methodology</h2>
        <p className="text-sm text-text-secondary leading-relaxed">{report.methodology}</p>
      </section>

      {/* Participant Profile */}
      <section className="bg-surface rounded-xl border border-border-subtle p-6 mb-6">
        <h2 className="text-lg font-semibold text-text-primary mb-3">Participant Profile</h2>
        <p className="text-sm text-text-secondary leading-relaxed">{report.participantProfile}</p>
      </section>

      {/* Themes */}
      <section className="mb-6">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Key Themes</h2>
        <div className="space-y-4">
          {report.themes.map((theme) => (
            <div key={theme.id} className="bg-surface rounded-xl border border-border-subtle p-6">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-text-primary">{theme.title}</h3>
                <div className="flex gap-2">
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                    theme.intensity === 'strong' ? 'bg-danger-muted text-danger' :
                    theme.intensity === 'moderate' ? 'bg-accent-warm-muted text-accent-warm' :
                    'bg-surface-raised text-text-tertiary'
                  }`}>{theme.intensity}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ${
                    theme.prevalence === 'unanimous' ? 'bg-success-muted text-success' :
                    theme.prevalence === 'majority' ? 'bg-accent-muted text-accent' :
                    theme.prevalence === 'split' ? 'bg-accent-warm-muted text-accent-warm' :
                    'bg-surface-raised text-text-tertiary'
                  }`}>{theme.prevalence}</span>
                </div>
              </div>
              <p className="text-sm text-text-secondary mb-4">{theme.description}</p>

              {theme.supportingQuotes.length > 0 && (
                <div className="space-y-2">
                  {theme.supportingQuotes.map((quote, qi) => (
                    <div key={qi} className="bg-surface-raised rounded-lg px-4 py-3 border-l-2 border-accent/30">
                      <p className="text-sm text-text-primary italic">&ldquo;{quote.quote}&rdquo;</p>
                      <p className="text-xs text-text-tertiary mt-1">— {quote.participantName}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Sentiment Analysis */}
      <section className="bg-surface rounded-xl border border-border-subtle p-6 mb-6">
        <h2 className="text-lg font-semibold text-text-primary mb-4">Sentiment Analysis</h2>
        <div className="flex gap-6 mb-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-success">{report.sentimentAnalysis.positivePercent}%</div>
            <div className="text-xs text-text-tertiary">Positive</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-text-secondary">{report.sentimentAnalysis.neutralPercent}%</div>
            <div className="text-xs text-text-tertiary">Neutral</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-danger">{report.sentimentAnalysis.negativePercent}%</div>
            <div className="text-xs text-text-tertiary">Negative</div>
          </div>
        </div>
        {/* Sentiment bar */}
        <div className="flex h-3 rounded-full overflow-hidden mb-6">
          <div style={{ width: `${report.sentimentAnalysis.positivePercent}%` }} className="bg-success" />
          <div style={{ width: `${report.sentimentAnalysis.neutralPercent}%` }} className="bg-text-tertiary" />
          <div style={{ width: `${report.sentimentAnalysis.negativePercent}%` }} className="bg-danger" />
        </div>
        {/* Per-participant */}
        <div className="space-y-1.5">
          {report.sentimentAnalysis.byParticipant.map((p, i) => (
            <div key={i} className="flex items-center gap-3 text-sm">
              <span className="text-text-secondary w-36 truncate">{p.participantName}</span>
              <div className="flex-1 h-2 bg-surface-raised rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full ${p.score > 0.3 ? 'bg-success' : p.score < -0.3 ? 'bg-danger' : 'bg-text-tertiary'}`}
                  style={{ width: `${Math.abs(p.score) * 50 + 50}%` }}
                />
              </div>
              <span className={`text-xs tabular-nums w-10 text-right ${p.score > 0 ? 'text-success' : p.score < 0 ? 'text-danger' : 'text-text-tertiary'}`}>
                {p.score > 0 ? '+' : ''}{p.score.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Consensus/Divergence Map */}
      {report.consensusDivergenceMap.length > 0 && (
        <section className="bg-surface rounded-xl border border-border-subtle p-6 mb-6">
          <h2 className="text-lg font-semibold text-text-primary mb-4">Consensus & Divergence</h2>
          <div className="space-y-4">
            {report.consensusDivergenceMap.map((item, i) => (
              <div key={i} className="border-b border-border-subtle pb-4 last:border-0 last:pb-0">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-sm font-medium text-text-primary">{item.topic}</span>
                  <span className={`text-[10px] px-2 py-0.5 rounded-full ${
                    item.consensusLevel === 'consensus' ? 'bg-success-muted text-success' :
                    item.consensusLevel === 'split' ? 'bg-danger-muted text-danger' :
                    'bg-surface-raised text-text-tertiary'
                  }`}>{item.consensusLevel}</span>
                </div>
                <div className="space-y-1">
                  {item.positions.map((pos, pi) => (
                    <div key={pi} className="text-xs text-text-secondary">
                      <span className="text-text-primary">{pos.position}:</span>{' '}
                      {pos.supporters.join(', ')}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recommendations */}
      <section className="bg-surface rounded-xl border border-accent/20 p-6 mb-6">
        <h2 className="text-lg font-semibold text-text-primary mb-3">Recommendations</h2>
        <ul className="space-y-2">
          {report.recommendations.map((rec, i) => (
            <li key={i} className="flex gap-3 text-sm text-text-secondary">
              <span className="text-accent font-medium shrink-0">{i + 1}.</span>
              {rec}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
