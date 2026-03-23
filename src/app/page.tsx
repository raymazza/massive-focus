'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSessionStore } from '@/stores/session-store';
import { useSettingsStore } from '@/stores/settings-store';
import { formatRelative } from '@/lib/utils/date';

export default function HomePage() {
  const { sessions, loadAllSessions } = useSessionStore();
  const { apiKey } = useSettingsStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    loadAllSessions();
  }, [loadAllSessions]);

  const recentSessions = sessions.slice(0, 3);

  return (
    <div className="relative">
      {/* Hero gradient backdrop */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-200px] left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-accent/5 rounded-full blur-[120px]" />
        <div className="absolute top-[-100px] left-1/3 w-[400px] h-[400px] bg-accent-warm/3 rounded-full blur-[100px]" />
      </div>

      <div className="relative mx-auto max-w-5xl px-6 pt-20 pb-16">
        {/* Hero */}
        <div className="text-center mb-20">
          <div className="inline-flex items-center gap-2 rounded-full bg-accent-muted px-4 py-1.5 text-xs font-medium text-accent mb-6 animate-fade-in-up">
            <span className="w-1.5 h-1.5 rounded-full bg-accent" />
            AI-Powered Qualitative Research
          </div>

          <h1 className="text-5xl md:text-6xl font-bold text-text-primary mb-5 tracking-tight animate-fade-in-up" style={{ animationDelay: '0.1s' }}>
            Focus groups,
            <br />
            <span className="bg-gradient-to-r from-accent to-accent-warm bg-clip-text text-transparent">
              massively accelerated.
            </span>
          </h1>

          <p className="text-lg text-text-secondary max-w-xl mx-auto mb-10 animate-fade-in-up" style={{ animationDelay: '0.2s' }}>
            Simulate realistic focus groups with AI personas grounded in the OCEAN personality model.
            Test products, messaging, and concepts against diverse audiences — in minutes, not weeks.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in-up" style={{ animationDelay: '0.3s' }}>
            <Link
              href="/sessions/new"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-8 py-3.5 text-sm font-semibold text-white hover:bg-accent-hover transition-colors shadow-lg shadow-accent/20"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Start a Session
            </Link>
            {!apiKey && mounted && (
              <Link
                href="/settings"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-surface-raised border border-border px-8 py-3.5 text-sm font-medium text-text-secondary hover:text-text-primary hover:border-accent transition-colors"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M15 7h3a5 5 0 015 5 5 5 0 01-5 5h-3m-6 0H6a5 5 0 01-5-5 5 5 0 015-5h3" />
                  <line x1="8" y1="12" x2="16" y2="12" />
                </svg>
                Connect API Key
              </Link>
            )}
          </div>
        </div>

        {/* Two Modes */}
        <div className="grid md:grid-cols-2 gap-5 mb-20">
          <Link
            href="/sessions/new?mode=live"
            className="group bg-surface rounded-xl border border-border-subtle p-7 hover:border-accent/40 transition-all duration-300 hover:shadow-lg hover:shadow-accent/5"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-accent-muted flex items-center justify-center">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
                </svg>
              </div>
              <h2 className="text-lg font-semibold text-text-primary group-hover:text-accent transition-colors">Live Focus Group</h2>
            </div>
            <p className="text-sm text-text-secondary leading-relaxed mb-4">
              Moderate a real-time discussion with 6-8 AI participants. Ask questions, probe deeper,
              and watch participants debate and build on each other&apos;s ideas.
            </p>
            <div className="flex gap-2 flex-wrap">
              <span className="text-[10px] px-2 py-1 rounded-full bg-surface-raised text-text-tertiary">Real-time streaming</span>
              <span className="text-[10px] px-2 py-1 rounded-full bg-surface-raised text-text-tertiary">6-8 participants</span>
              <span className="text-[10px] px-2 py-1 rounded-full bg-surface-raised text-text-tertiary">You moderate</span>
            </div>
          </Link>

          <Link
            href="/sessions/new?mode=async"
            className="group bg-surface rounded-xl border border-border-subtle p-7 hover:border-accent-warm/40 transition-all duration-300 hover:shadow-lg hover:shadow-accent-warm/5"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-accent-warm-muted flex items-center justify-center">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--accent-warm)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
              </div>
              <h2 className="text-lg font-semibold text-text-primary group-hover:text-accent-warm transition-colors">Async Research</h2>
            </div>
            <p className="text-sm text-text-secondary leading-relaxed mb-4">
              Run a structured study with 15-20 participants responding to prompt sets independently.
              Get individual responses, ratings, rankings, and a full analysis report.
            </p>
            <div className="flex gap-2 flex-wrap">
              <span className="text-[10px] px-2 py-1 rounded-full bg-surface-raised text-text-tertiary">Structured prompts</span>
              <span className="text-[10px] px-2 py-1 rounded-full bg-surface-raised text-text-tertiary">15-20 participants</span>
              <span className="text-[10px] px-2 py-1 rounded-full bg-surface-raised text-text-tertiary">Auto-analyzed</span>
            </div>
          </Link>
        </div>

        {/* How It Works */}
        <div className="mb-20">
          <h2 className="text-xl font-semibold text-text-primary mb-8 text-center">How it works</h2>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              {
                step: '01',
                title: 'Define your audience',
                desc: 'Describe your target demographics — age, location, interests, lifestyle. AI generates diverse, realistic personas within your constraints.',
              },
              {
                step: '02',
                title: 'Run the session',
                desc: 'Moderate a live discussion or set up structured prompts. AI personas respond in character with genuine, varied opinions — including disagreements.',
              },
              {
                step: '03',
                title: 'Get actionable insights',
                desc: 'Receive a structured report with themes, sentiment analysis, consensus mapping, and recommendations backed by direct quotes.',
              },
            ].map((item, i) => (
              <div key={item.step} className="animate-fade-in-up" style={{ animationDelay: `${0.1 * i}s` }}>
                <span className="text-4xl font-bold text-accent/20">{item.step}</span>
                <h3 className="text-sm font-semibold text-text-primary mt-1 mb-2">{item.title}</h3>
                <p className="text-sm text-text-tertiary leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Sessions */}
        {mounted && recentSessions.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-text-primary">Recent Sessions</h2>
              <Link href="/sessions" className="text-sm text-accent hover:text-accent-hover">
                View all →
              </Link>
            </div>
            <div className="space-y-2">
              {recentSessions.map((session) => (
                <Link
                  key={session.id}
                  href={session.config.mode === 'live' ? `/sessions/${session.id}` : `/sessions/${session.id}/async`}
                  className="flex items-center justify-between bg-surface rounded-lg border border-border-subtle px-5 py-3.5 hover:border-border transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium uppercase tracking-wider ${
                      session.config.mode === 'live' ? 'bg-accent-muted text-accent' : 'bg-accent-warm-muted text-accent-warm'
                    }`}>
                      {session.config.mode}
                    </span>
                    <span className="text-sm font-medium text-text-primary">{session.config.topic}</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs text-text-tertiary">
                    <span>{session.config.personas.length} participants</span>
                    <span>{formatRelative(session.createdAt)}</span>
                    <span className={`px-2 py-0.5 rounded-full ${
                      session.status === 'completed' ? 'bg-success-muted text-success' :
                      session.status === 'active' ? 'bg-accent-muted text-accent' :
                      'bg-surface-raised text-text-tertiary'
                    }`}>
                      {session.status}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
