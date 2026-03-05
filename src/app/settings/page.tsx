'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSettingsStore } from '@/stores/settings-store';
import { RECOMMENDED_MODELS } from '@/types/openrouter';

export default function SettingsPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-[calc(100vh-64px)]"><div className="animate-spin h-8 w-8 border-2 border-accent border-t-transparent rounded-full" /></div>}>
      <SettingsContent />
    </Suspense>
  );
}

function SettingsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnTo = searchParams.get('returnTo');
  const { apiKey, defaultModelId, setApiKey, setDefaultModelId } = useSettingsStore();

  const [keyInput, setKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    setKeyInput(apiKey);
  }, [apiKey]);

  function handleSave() {
    setApiKey(keyInput.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  async function handleTestKey() {
    if (!keyInput.trim()) {
      setTestResult({ ok: false, message: 'Please enter an API key first.' });
      return;
    }
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch('/api/models', {
        headers: { 'x-openrouter-key': keyInput.trim() },
      });
      if (res.ok) {
        const data = await res.json();
        const total = RECOMMENDED_MODELS.length;
        const available = data.recommended?.length || 0;
        if (available === total) {
          setTestResult({ ok: true, message: `Connected! All ${total} recommended models available.` });
        } else {
          setTestResult({ ok: true, message: `Connected! ${available} of ${total} recommended models available.` });
        }
      } else {
        const err = await res.json().catch(() => ({ error: 'Unknown error' }));
        setTestResult({ ok: false, message: err.error || 'Failed to connect.' });
      }
    } catch {
      setTestResult({ ok: false, message: 'Network error. Check your connection.' });
    } finally {
      setTesting(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <h1 className="text-2xl font-bold text-text-primary mb-2">Settings</h1>
      <p className="text-text-secondary mb-10">Configure your OpenRouter API key and default preferences.</p>

      {/* API Key Section */}
      <section className="bg-surface rounded-xl border border-border-subtle p-6 mb-8">
        <h2 className="text-lg font-semibold text-text-primary mb-1">OpenRouter API Key</h2>
        <p className="text-sm text-text-tertiary mb-4">
          Get your API key from{' '}
          <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer" className="text-accent hover:text-accent-hover underline">
            openrouter.ai/keys
          </a>
          . Your key is stored locally in your browser and never sent to our servers.
        </p>

        <div className="flex gap-3 mb-3">
          <div className="relative flex-1">
            <input
              type={showKey ? 'text' : 'password'}
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="sk-or-v1-..."
              className="w-full rounded-lg bg-surface-raised border border-border px-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent font-[family-name:var(--font-jetbrains)]"
            />
            <button
              type="button"
              onClick={() => setShowKey(!showKey)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary hover:text-text-secondary text-xs"
            >
              {showKey ? 'Hide' : 'Show'}
            </button>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleSave}
            className="rounded-lg bg-accent px-5 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors"
          >
            {saved ? 'Saved!' : 'Save Key'}
          </button>
          <button
            onClick={handleTestKey}
            disabled={testing}
            className="rounded-lg bg-surface-raised border border-border px-5 py-2 text-sm font-medium text-text-secondary hover:text-text-primary hover:border-accent transition-colors disabled:opacity-50"
          >
            {testing ? 'Testing...' : 'Test Connection'}
          </button>
        </div>

        {testResult && (
          <div className={`mt-3 rounded-lg px-4 py-2.5 text-sm ${testResult.ok ? 'bg-success-muted text-success' : 'bg-danger-muted text-danger'}`}>
            {testResult.message}
          </div>
        )}
      </section>

      {/* Model Preferences */}
      <section className="bg-surface rounded-xl border border-border-subtle p-6">
        <h2 className="text-lg font-semibold text-text-primary mb-1">Default Model</h2>
        <p className="text-sm text-text-tertiary mb-4">
          Choose the default AI model for focus group sessions. You can override this per session.
        </p>

        <div className="space-y-2">
          {RECOMMENDED_MODELS.map((model) => (
            <label
              key={model.id}
              className={`flex items-center gap-3 rounded-lg border p-3 cursor-pointer transition-colors ${
                defaultModelId === model.id
                  ? 'border-accent bg-accent-muted'
                  : 'border-border-subtle hover:border-border'
              }`}
            >
              <input
                type="radio"
                name="model"
                value={model.id}
                checked={defaultModelId === model.id}
                onChange={() => setDefaultModelId(model.id)}
                className="accent-accent"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-text-primary">{model.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium uppercase tracking-wider ${
                    model.tier === 'premium' ? 'bg-accent-warm-muted text-accent-warm' : 'bg-success-muted text-success'
                  }`}>
                    {model.tier}
                  </span>
                </div>
                <span className="text-xs text-text-tertiary">{model.description}</span>
              </div>
            </label>
          ))}
        </div>
      </section>

      {/* Continue button — shown when API key is set */}
      {apiKey && (
        <div className="mt-8 flex justify-center">
          <button
            onClick={() => router.push(returnTo || '/sessions/new')}
            className="rounded-lg bg-accent px-8 py-3 text-sm font-semibold text-white hover:bg-accent-hover transition-colors shadow-lg shadow-accent/20 flex items-center gap-2"
          >
            Continue
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
          </button>
        </div>
      )}
    </div>
  );
}
