'use client';

import { useState, useCallback, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useSettingsStore } from '@/stores/settings-store';
import type { SavedAudience } from '@/stores/settings-store';
import { useSessionStore } from '@/stores/session-store';
import { RECOMMENDED_MODELS } from '@/types/openrouter';
import { QUICK_START_TEMPLATES } from '@/types/persona-constraints';
import type { PersonaConstraints } from '@/types/persona-constraints';
import type { Persona } from '@/types/persona';
import type { SessionMode, LiveSessionConfig, AsyncSessionConfig, SessionStructure, PromptSet } from '@/types/session';
import type { UploadedMaterial } from '@/types/materials';
import { generateId } from '@/lib/utils/id';
import { processFile } from '@/lib/file-processing/processor';
import { FileUploadZone } from '@/components/upload/FileUploadZone';
import { MaterialsList } from '@/components/upload/MaterialsList';

const AUDIENCE_THINKING_PHRASES = [
  'Analyzing your research topic...',
  'Identifying key demographics...',
  'Evaluating market segments...',
  'Considering behavioral patterns...',
  'Mapping audience psychographics...',
  'Balancing diversity and relevance...',
  'Refining audience constraints...',
  'Cross-referencing with research objectives...',
  'Almost there — finalizing recommendations...',
];

const PERSONA_THINKING_PHRASES = [
  'Crafting unique personalities...',
  'Generating diverse backgrounds...',
  'Assigning OCEAN traits...',
  'Building realistic life stories...',
  'Ensuring demographic diversity...',
  'Calibrating conversational styles...',
  'Adding depth to each participant...',
  'Checking for realistic variety...',
  'Finalizing participant profiles...',
];

function ThinkingIndicator({ title, phrases, completedCount, totalCount }: {
  title: string;
  phrases: string[];
  completedCount?: number;
  totalCount?: number;
}) {
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const phraseTimer = setInterval(() => {
      setPhraseIndex((i) => (i + 1) % phrases.length);
    }, 5000);
    const elapsedTimer = setInterval(() => {
      setElapsed((e) => e + 1);
    }, 1000);
    return () => { clearInterval(phraseTimer); clearInterval(elapsedTimer); };
  }, [phrases.length]);

  const progress = totalCount && completedCount !== undefined
    ? completedCount / totalCount
    : Math.min(elapsed / 45, 0.95);

  return (
    <div className="p-5 space-y-3">
      <div className="flex items-center gap-3">
        <svg className="animate-spin h-5 w-5 text-accent shrink-0" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
        <span className="text-sm font-medium text-accent">{title}</span>
        <span className="text-[11px] text-text-muted ml-auto">
          {completedCount !== undefined && totalCount ? `${completedCount}/${totalCount} · ` : ''}{elapsed}s
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-surface-raised overflow-hidden">
        <div
          className="h-full rounded-full bg-accent/60 transition-all duration-1000 ease-out"
          style={{ width: `${progress * 100}%` }}
        />
      </div>
      <p className="text-xs text-text-tertiary animate-pulse">{phrases[phraseIndex]}</p>
    </div>
  );
}

type WizardStep = 'mode' | 'topic' | 'participants' | 'structure' | 'review';
const STEPS: WizardStep[] = ['mode', 'topic', 'participants', 'structure', 'review'];

const ArrowIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14" /><path d="m12 5 7 7-7 7" /></svg>
);

export default function NewSessionPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center h-[calc(100vh-64px)]">
        <div className="animate-spin h-8 w-8 border-2 border-accent border-t-transparent rounded-full" />
      </div>
    }>
      <NewSessionWizard />
    </Suspense>
  );
}

function NewSessionWizard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { apiKey, defaultModelId, setApiKey, savedAudiences, saveAudience, deleteAudience } = useSettingsStore();
  const { createSession } = useSessionStore();

  const [step, setStep] = useState<WizardStep>('mode');
  const [mode, setMode] = useState<SessionMode>((searchParams.get('mode') as SessionMode) || 'live');
  const [topic, setTopic] = useState('');
  const [description, setDescription] = useState('');
  const [objectives, setObjectives] = useState<string[]>(['']);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [selectedPersonaIds, setSelectedPersonaIds] = useState<Set<string>>(new Set());
  const [modelId, setModelId] = useState(defaultModelId);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generateError, setGenerateError] = useState('');
  const [isGeneratingQuestions, setIsGeneratingQuestions] = useState(false);
  const [revealedCount, setRevealedCount] = useState(0);
  const [isAddingPersona, setIsAddingPersona] = useState<number | null>(null); // index of slot being generated
  const [participantCount, setParticipantCount] = useState(mode === 'live' ? 6 : 15);

  // Inline API key state (no harsh redirect)
  const [inlineKeyInput, setInlineKeyInput] = useState('');
  const [inlineKeyError, setInlineKeyError] = useState('');

  // Audience suggestion state
  const [audienceSuggestion, setAudienceSuggestion] = useState<{
    audienceLabel: string;
    audienceDescription: string;
    constraints: PersonaConstraints;
    suggestedCount: number;
    rationale: string;
  } | null>(null);
  const [isSuggestingAudience, setIsSuggestingAudience] = useState(false);
  const [audienceSuggestionError, setAudienceSuggestionError] = useState('');
  const [showBrowseTemplates, setShowBrowseTemplates] = useState(false);
  const [showSavedAudiences, setShowSavedAudiences] = useState(false);

  // Constraints form state
  const [ageMin, setAgeMin] = useState('');
  const [ageMax, setAgeMax] = useState('');
  const [locationsInput, setLocationsInput] = useState('');
  const [occupationsInput, setOccupationsInput] = useState('');
  const [interestsInput, setInterestsInput] = useState('');
  const [familyStatusInput, setFamilyStatusInput] = useState('');
  const [customReqs, setCustomReqs] = useState('');

  // Session structure
  const [sessionStructure, setSessionStructure] = useState<SessionStructure>({
    warmUpQuestions: [],
    transitionQuestions: [],
    keyQuestions: [],
    closingQuestions: [],
  });

  // Research materials
  const [materials, setMaterials] = useState<UploadedMaterial[]>([]);
  const [materialError, setMaterialError] = useState('');
  const [isAnalyzingMaterials, setIsAnalyzingMaterials] = useState(false);

  // Track whether user has manually edited fields (so AI auto-fill doesn't overwrite)
  const topicManuallyEdited = useRef(false);
  const descriptionManuallyEdited = useRef(false);
  const objectivesManuallyEdited = useRef(false);

  // Question import
  const [isImportingQuestions, setIsImportingQuestions] = useState(false);
  const [importError, setImportError] = useState('');

  // Async prompt sets
  const [promptSets, setPromptSets] = useState<PromptSet[]>([]);
  const [allowPeerInteraction, setAllowPeerInteraction] = useState(true);

  useEffect(() => {
    setParticipantCount(mode === 'live' ? 6 : 15);
  }, [mode]);

  const currentStepIndex = STEPS.indexOf(step);

  function goNext() {
    const nextIndex = currentStepIndex + 1;
    if (nextIndex < STEPS.length) setStep(STEPS[nextIndex]);
  }
  function goBack() {
    const prevIndex = currentStepIndex - 1;
    if (prevIndex >= 0) setStep(STEPS[prevIndex]);
  }

  function handleInlineKeySave() {
    const key = inlineKeyInput.trim();
    if (!key) {
      setInlineKeyError('Please enter your API key.');
      return;
    }
    setApiKey(key);
    setInlineKeyError('');
  }

  function applyConstraints(c: PersonaConstraints, count: number) {
    setParticipantCount(mode === 'live' ? Math.min(count, 8) : count);
    if (c.ageRange) {
      setAgeMin(String(c.ageRange.min));
      setAgeMax(String(c.ageRange.max));
    } else {
      setAgeMin('');
      setAgeMax('');
    }
    setLocationsInput(c.locations?.join(', ') || '');
    setOccupationsInput(c.occupations?.join(', ') || '');
    setInterestsInput(c.interests?.join(', ') || '');
    setFamilyStatusInput(c.familyStatus?.join(', ') || '');
    setCustomReqs(c.customRequirements || '');
  }

  function buildConstraints(): PersonaConstraints {
    const c: PersonaConstraints = {};
    if (ageMin || ageMax) c.ageRange = { min: parseInt(ageMin) || 18, max: parseInt(ageMax) || 80 };
    if (locationsInput.trim()) c.locations = locationsInput.split(',').map((s) => s.trim()).filter(Boolean);
    if (occupationsInput.trim()) c.occupations = occupationsInput.split(',').map((s) => s.trim()).filter(Boolean);
    if (interestsInput.trim()) c.interests = interestsInput.split(',').map((s) => s.trim()).filter(Boolean);
    if (familyStatusInput.trim()) c.familyStatus = familyStatusInput.split(',').map((s) => s.trim()).filter(Boolean);
    if (customReqs.trim()) c.customRequirements = customReqs;
    return c;
  }

  async function handleSuggestAudience() {
    setIsSuggestingAudience(true);
    setAudienceSuggestionError('');
    try {
      const res = await fetch('/api/personas/suggest-audience', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-openrouter-key': apiKey,
        },
        body: JSON.stringify({
          topic,
          description: description || undefined,
          objectives: objectives.filter(Boolean),
          modelId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to suggest audience');
      }
      setAudienceSuggestion(data);
      if (data.constraints) {
        applyConstraints(data.constraints, data.suggestedCount || (mode === 'live' ? 6 : 15));
      }
    } catch (err) {
      setAudienceSuggestionError(err instanceof Error ? err.message : 'Failed to suggest audience. Please try again.');
    } finally {
      setIsSuggestingAudience(false);
    }
  }

  async function handleGeneratePersonas() {
    setIsGenerating(true);
    setGenerateError('');
    setRevealedCount(0);
    setPersonas([]);
    try {
      const c = buildConstraints();
      const res = await fetch('/api/personas/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-openrouter-key': apiKey,
        },
        body: JSON.stringify({
          constraints: c,
          count: participantCount,
          modelId,
          topic: topic || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate personas');
      }
      // Staggered reveal — show personas one by one
      const allPersonas: Persona[] = data.personas;
      setPersonas(allPersonas);
      setSelectedPersonaIds(new Set(allPersonas.map((p: Persona) => p.id)));
      for (let i = 1; i <= allPersonas.length; i++) {
        await new Promise((r) => setTimeout(r, 300));
        setRevealedCount(i);
      }
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : 'Failed to generate personas. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleAddPersona(slotIndex: number) {
    setIsAddingPersona(slotIndex);
    try {
      const c = buildConstraints();
      const existingNames = personas.map((p) => p.name);
      const res = await fetch('/api/personas/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-openrouter-key': apiKey,
        },
        body: JSON.stringify({
          constraints: c,
          count: 1,
          modelId,
          topic: topic || undefined,
          existingNames,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add persona');
      const newPersona: Persona = data.personas[0];
      setPersonas((prev) => [...prev, newPersona]);
      setSelectedPersonaIds((prev) => new Set([...prev, newPersona.id]));
      setRevealedCount((prev) => prev + 1);
    } catch (err) {
      setGenerateError(err instanceof Error ? err.message : 'Failed to add persona.');
    } finally {
      setIsAddingPersona(null);
    }
  }

  function handleSaveCustomAudience() {
    const c = buildConstraints();
    const hasConstraints = Object.keys(c).length > 0;
    if (!hasConstraints) return;
    const label = audienceSuggestion?.audienceLabel || `Custom Audience (${new Date().toLocaleDateString()})`;
    const desc = audienceSuggestion?.audienceDescription || [
      c.ageRange ? `Ages ${c.ageRange.min}-${c.ageRange.max}` : '',
      c.interests?.length ? `Interests: ${c.interests.join(', ')}` : '',
      c.locations?.length ? `In: ${c.locations.join(', ')}` : '',
      c.customRequirements ? c.customRequirements.slice(0, 80) : '',
    ].filter(Boolean).join(' · ') || 'Custom audience';
    saveAudience({
      id: generateId(),
      label,
      description: desc,
      constraints: c,
      suggestedCount: participantCount,
      createdAt: new Date().toISOString(),
    });
  }

  async function handleGenerateQuestions() {
    setIsGeneratingQuestions(true);
    try {
      const res = await fetch('/api/questions/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-openrouter-key': apiKey,
        },
        body: JSON.stringify({
          topic,
          description,
          objectives: objectives.filter(Boolean),
          modelId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate questions');

      setSessionStructure({
        warmUpQuestions: data.warmUpQuestions || [],
        transitionQuestions: data.transitionQuestions || [],
        keyQuestions: data.keyQuestions || [],
        closingQuestions: data.closingQuestions || [],
      });
    } catch (error) {
      console.error('Failed to generate questions via AI:', error);
      // Fallback to template-based approach
      setSessionStructure({
        warmUpQuestions: [`Tell us your name and what you do. What's been on your mind lately?`],
        transitionQuestions: [
          `When you think about ${topic}, what comes to mind first?`,
          `Describe the last time you encountered something related to ${topic}.`,
        ],
        keyQuestions: objectives.filter(Boolean).map((obj) => `What are your thoughts on: ${obj}?`),
        closingQuestions: [
          `Of everything we discussed today, what stands out as most important to you?`,
          `Is there anything about ${topic} that we haven't covered that you think is important?`,
        ],
      });
    } finally {
      setIsGeneratingQuestions(false);
    }
  }

  async function handleAnalyzeMaterials(allMaterials: UploadedMaterial[]) {
    // Only analyze text materials (images have no extractable topic info)
    const textMaterials = allMaterials.filter((m) => m.fileType !== 'image');
    if (textMaterials.length === 0) return;

    setIsAnalyzingMaterials(true);
    try {
      const res = await fetch('/api/materials/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-openrouter-key': apiKey,
        },
        body: JSON.stringify({
          materialTexts: textMaterials.map((m) => ({
            fileName: m.fileName,
            content: m.content,
          })),
          modelId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to analyze materials');

      // Only fill fields the user hasn't manually edited
      if (!topicManuallyEdited.current && data.topic) {
        setTopic(data.topic);
      }
      if (!descriptionManuallyEdited.current && data.description) {
        setDescription(data.description);
      }
      if (!objectivesManuallyEdited.current && data.objectives?.length) {
        setObjectives(data.objectives);
      }
    } catch (err) {
      // Silently fail — auto-fill is a convenience, not critical
      console.warn('Materials analysis failed:', err);
    } finally {
      setIsAnalyzingMaterials(false);
    }
  }

  async function handleImportQuestions(file: File) {
    setIsImportingQuestions(true);
    setImportError('');
    try {
      const material = await processFile(file);
      const res = await fetch('/api/questions/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-openrouter-key': apiKey,
        },
        body: JSON.stringify({
          documentText: material.content,
          topic,
          objectives: objectives.filter(Boolean),
          modelId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to extract questions');
      setSessionStructure(data.questions);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to import questions');
    } finally {
      setIsImportingQuestions(false);
    }
  }

  const handleSelectTemplate = useCallback((templateConstraints: PersonaConstraints, suggestedCount: number) => {
    applyConstraints(templateConstraints, suggestedCount);
    setAudienceSuggestion(null);
    setShowBrowseTemplates(false);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  function handleLaunch() {
    const selectedPersonas = personas.filter((p) => selectedPersonaIds.has(p.id));

    if (mode === 'live') {
      const config: LiveSessionConfig = {
        mode: 'live',
        topic,
        description,
        objectives: objectives.filter(Boolean),
        participantCount: selectedPersonas.length,
        personas: selectedPersonas,
        modelId,
        temperature: 0.75,
        sessionStructure,
        ...(materials.length > 0 && { materials }),
      };
      const session = createSession(config);
      router.push(`/sessions/${session.id}`);
    } else {
      const config: AsyncSessionConfig = {
        mode: 'async',
        topic,
        description,
        objectives: objectives.filter(Boolean),
        participantCount: selectedPersonas.length,
        personas: selectedPersonas,
        modelId,
        temperature: 0.75,
        promptSets: promptSets.length > 0 ? promptSets : [{
          id: generateId(),
          title: 'Initial Prompts',
          prompts: objectives.filter(Boolean).map((obj) => ({
            id: generateId(),
            type: 'open-discussion' as const,
            question: obj,
          })),
        }],
        allowPeerInteraction,
        ...(materials.length > 0 && { materials }),
      };
      const session = createSession(config);
      router.push(`/sessions/${session.id}/async`);
    }
  }

  // If no API key, show inline prompt instead of redirecting
  if (!apiKey) {
    return (
      <div className="mx-auto max-w-lg px-6 py-24">
        <div className="animate-fade-in-up">
          <div className="text-center mb-8">
            <div className="w-14 h-14 rounded-2xl bg-accent-muted flex items-center justify-center mx-auto mb-4">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" /><polyline points="10 17 15 12 10 7" /><line x1="15" y1="12" x2="3" y2="12" /></svg>
            </div>
            <h1 className="text-2xl font-bold text-text-primary mb-2">Connect to OpenRouter</h1>
            <p className="text-sm text-text-secondary">
              To generate AI focus group participants, you need an OpenRouter API key.
              Get one free at{' '}
              <a href="https://openrouter.ai/keys" target="_blank" rel="noopener noreferrer" className="text-accent hover:text-accent-hover underline">
                openrouter.ai/keys
              </a>
            </p>
          </div>

          <div className="bg-surface rounded-xl border border-border-subtle p-6">
            <label className="block text-sm font-medium text-text-secondary mb-2">API Key</label>
            <input
              type="password"
              value={inlineKeyInput}
              onChange={(e) => { setInlineKeyInput(e.target.value); setInlineKeyError(''); }}
              placeholder="sk-or-v1-..."
              className="w-full rounded-lg bg-surface-raised border border-border px-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent font-[family-name:var(--font-jetbrains)] mb-3"
              onKeyDown={(e) => e.key === 'Enter' && handleInlineKeySave()}
            />
            {inlineKeyError && (
              <p className="text-xs text-danger mb-3">{inlineKeyError}</p>
            )}
            <button
              onClick={handleInlineKeySave}
              className="w-full rounded-lg bg-accent px-6 py-2.5 text-sm font-medium text-white hover:bg-accent-hover transition-colors flex items-center justify-center gap-2"
            >
              Connect & Continue <ArrowIcon />
            </button>
            <p className="text-[11px] text-text-muted mt-3 text-center">
              Your key is stored locally and never sent to our servers.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-2xl font-bold text-text-primary mb-2">New Focus Group</h1>

      {/* Progress bar */}
      <div className="flex items-center gap-1 mb-10">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center flex-1">
            <div className={`h-1 rounded-full flex-1 transition-colors ${
              i <= currentStepIndex ? 'bg-accent' : 'bg-border'
            }`} />
          </div>
        ))}
      </div>

      {/* Step: Mode */}
      {step === 'mode' && (
        <div className="animate-fade-in-up">
          <h2 className="text-lg font-semibold text-text-primary mb-2">Choose Session Mode</h2>
          <p className="text-sm text-text-secondary mb-6">How would you like to run your focus group?</p>
          <div className="grid md:grid-cols-2 gap-4 mb-8">
            <button
              onClick={() => setMode('live')}
              className={`text-left rounded-xl border p-6 transition-all ${
                mode === 'live' ? 'border-accent bg-accent-muted' : 'border-border-subtle hover:border-border bg-surface'
              }`}
            >
              <h3 className="font-semibold text-text-primary mb-2">Live Focus Group</h3>
              <p className="text-sm text-text-secondary mb-3">
                Real-time moderated discussion. You ask questions, AI participants respond and interact with each other.
              </p>
              <div className="text-xs text-text-tertiary">6-8 participants · Real-time · You moderate</div>
            </button>
            <button
              onClick={() => setMode('async')}
              className={`text-left rounded-xl border p-6 transition-all ${
                mode === 'async' ? 'border-accent-warm bg-accent-warm-muted' : 'border-border-subtle hover:border-border bg-surface'
              }`}
            >
              <h3 className="font-semibold text-text-primary mb-2">Async Research</h3>
              <p className="text-sm text-text-secondary mb-3">
                Structured study with prompt sets. Participants respond independently with optional peer interaction.
              </p>
              <div className="text-xs text-text-tertiary">15-20 participants · Structured · Auto-analyzed</div>
            </button>
          </div>
          <div className="flex justify-end">
            <button onClick={goNext} className="rounded-lg bg-accent px-6 py-2.5 text-sm font-medium text-white hover:bg-accent-hover transition-colors flex items-center gap-2">
              Continue <ArrowIcon />
            </button>
          </div>
        </div>
      )}

      {/* Step: Topic */}
      {step === 'topic' && (
        <div className="animate-fade-in-up">
          <h2 className="text-lg font-semibold text-text-primary mb-2">Research Topic</h2>
          <p className="text-sm text-text-secondary mb-6">What are you testing or exploring?</p>

          <div className="space-y-5">
            {/* Research Materials Upload — first, so AI can pre-fill fields below */}
            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Research Materials (optional)</label>
              <p className="text-xs text-text-tertiary mb-2">Upload documents, images, or spreadsheets to provide context for the moderator and participants.</p>
              <FileUploadZone
                accept=".pdf,.docx,.txt,.md,.csv,.xlsx,.png,.jpg,.jpeg,.webp"
                multiple
                maxFiles={10}
                onFilesProcessed={(newMaterials) => {
                  const updatedMaterials = [...materials, ...newMaterials];
                  setMaterials(updatedMaterials);
                  setMaterialError('');
                  // Trigger AI analysis to auto-fill topic/description/objectives
                  handleAnalyzeMaterials(updatedMaterials);
                }}
                onError={setMaterialError}
                label="Drop files here or click to browse"
                description="PDF, DOCX, XLSX, CSV, TXT, MD, PNG, JPG, WEBP — max 10MB each"
              />
              {materialError && (
                <p className="text-xs text-danger mt-1">{materialError}</p>
              )}
              <MaterialsList
                materials={materials}
                onRemove={(id) => setMaterials((prev) => prev.filter((m) => m.id !== id))}
              />
              {isAnalyzingMaterials && (
                <div className="flex items-center gap-2 mt-2">
                  <svg className="animate-spin h-3.5 w-3.5 text-accent shrink-0" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                  <span className="text-xs text-accent">Analyzing materials to suggest topic details...</span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Topic</label>
              <input
                value={topic}
                onChange={(e) => { setTopic(e.target.value); topicManuallyEdited.current = true; }}
                placeholder="e.g., New plant-based protein snack bar for fitness enthusiasts"
                className={`w-full rounded-lg bg-surface-raised border px-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent transition-all duration-500 ${
                  isAnalyzingMaterials && !topicManuallyEdited.current
                    ? 'border-accent/50 ring-1 ring-accent/20 animate-pulse'
                    : 'border-border'
                }`}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Description (optional)</label>
              <textarea
                value={description}
                onChange={(e) => { setDescription(e.target.value); descriptionManuallyEdited.current = true; }}
                rows={6}
                placeholder="Additional context about the product, concept, or idea being tested..."
                className={`w-full rounded-lg bg-surface-raised border px-4 py-2.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent resize-y transition-all duration-500 ${
                  isAnalyzingMaterials && !descriptionManuallyEdited.current
                    ? 'border-accent/50 ring-1 ring-accent/20 animate-pulse'
                    : 'border-border'
                }`}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-text-secondary mb-1.5">Research Objectives</label>
              <p className="text-xs text-text-tertiary mb-2">What do you want to learn? These drive the discussion questions.</p>
              {objectives.map((obj, i) => (
                <div key={i} className="flex gap-2 mb-2">
                  <input
                    value={obj}
                    onChange={(e) => {
                      const updated = [...objectives];
                      updated[i] = e.target.value;
                      setObjectives(updated);
                      objectivesManuallyEdited.current = true;
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && i === objectives.length - 1) {
                        e.preventDefault();
                        setObjectives([...objectives, '']);
                        objectivesManuallyEdited.current = true;
                        // Focus new input on next render
                        setTimeout(() => {
                          const inputs = document.querySelectorAll<HTMLInputElement>('[data-objective-input]');
                          inputs[inputs.length - 1]?.focus();
                        }, 0);
                      }
                    }}
                    data-objective-input
                    placeholder={`Objective ${i + 1}`}
                    className={`flex-1 rounded-lg bg-surface-raised border px-4 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent transition-all duration-500 ${
                      isAnalyzingMaterials && !objectivesManuallyEdited.current
                        ? 'border-accent/50 ring-1 ring-accent/20 animate-pulse'
                        : 'border-border'
                    }`}
                  />
                  {objectives.length > 1 && (
                    <button
                      onClick={() => { setObjectives(objectives.filter((_, j) => j !== i)); objectivesManuallyEdited.current = true; }}
                      className="text-text-muted hover:text-danger px-2"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              <button
                onClick={() => { setObjectives([...objectives, '']); objectivesManuallyEdited.current = true; }}
                className="text-xs text-accent hover:text-accent-hover mt-1"
              >
                + Add objective
              </button>
            </div>
          </div>

          <div className="flex justify-between mt-8">
            <button onClick={goBack} className="rounded-lg border border-border px-6 py-2.5 text-sm text-text-secondary hover:text-text-primary transition-colors">
              Back
            </button>
            <button
              onClick={goNext}
              disabled={!topic.trim()}
              className="rounded-lg bg-accent px-6 py-2.5 text-sm font-medium text-white hover:bg-accent-hover transition-colors disabled:opacity-40 flex items-center gap-2"
            >
              Continue <ArrowIcon />
            </button>
          </div>
        </div>
      )}

      {/* Step: Participants */}
      {step === 'participants' && (
        <div className="animate-fade-in-up">
          <h2 className="text-lg font-semibold text-text-primary mb-2">Define Your Audience</h2>
          <p className="text-sm text-text-secondary mb-6">
            Let AI suggest the right audience for your topic, or define your own.
          </p>

          {/* AI Suggested Audience — primary option */}
          {personas.length === 0 && !showBrowseTemplates && !showSavedAudiences && (
            <div className="mb-6">
              {isSuggestingAudience ? (
                <div className="rounded-xl border-2 border-dashed border-accent/40 overflow-hidden">
                  <ThinkingIndicator title="Suggesting the ideal audience..." phrases={AUDIENCE_THINKING_PHRASES} />
                </div>
              ) : !audienceSuggestion ? (
                <>
                  <div className={`flex gap-2 ${savedAudiences.length > 0 ? '' : ''}`}>
                    <button
                      onClick={handleSuggestAudience}
                      className={`${savedAudiences.length > 0 ? 'flex-1' : 'w-full'} text-left rounded-xl border-2 border-dashed border-accent/40 p-5 hover:border-accent hover:bg-accent-muted/50 transition-all group`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-accent-muted flex items-center justify-center shrink-0">
                          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-text-primary group-hover:text-accent transition-colors">Suggest Audience</h3>
                          <p className="text-xs text-text-tertiary">AI analyzes your topic and recommends the ideal target audience</p>
                        </div>
                      </div>
                    </button>

                    {savedAudiences.length > 0 && (
                      <button
                        onClick={() => setShowSavedAudiences(true)}
                        className="rounded-xl border-2 border-dashed border-border p-5 hover:border-accent/40 hover:bg-surface-raised transition-all group min-w-[180px]"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-surface-raised flex items-center justify-center shrink-0">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-text-secondary group-hover:text-accent transition-colors"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                          </div>
                          <div>
                            <h3 className="text-sm font-semibold text-text-primary group-hover:text-accent transition-colors">Saved Audiences</h3>
                            <p className="text-xs text-text-tertiary">{savedAudiences.length} saved</p>
                          </div>
                        </div>
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <div className="rounded-xl border border-accent/30 bg-accent-muted/30 p-5 mb-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
                      <h3 className="text-sm font-semibold text-accent">{audienceSuggestion.audienceLabel}</h3>
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => {
                          saveAudience({
                            id: generateId(),
                            label: audienceSuggestion.audienceLabel,
                            description: audienceSuggestion.audienceDescription,
                            constraints: audienceSuggestion.constraints,
                            suggestedCount: audienceSuggestion.suggestedCount,
                            createdAt: new Date().toISOString(),
                          });
                        }}
                        className="text-xs text-accent hover:text-accent-hover flex items-center gap-1"
                        title="Save this audience for reuse"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                        Save
                      </button>
                      <button
                        onClick={() => { setAudienceSuggestion(null); applyConstraints({}, mode === 'live' ? 6 : 15); }}
                        className="text-xs text-text-tertiary hover:text-text-secondary"
                      >Clear</button>
                    </div>
                  </div>
                  <p className="text-xs text-text-secondary mb-2">{audienceSuggestion.audienceDescription}</p>
                  <p className="text-[11px] text-text-tertiary italic">{audienceSuggestion.rationale}</p>
                </div>
              )}

              {audienceSuggestionError && (
                <div className="mt-3 rounded-lg border border-danger/30 bg-danger/10 p-3 flex items-start gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-danger shrink-0 mt-0.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-danger">{audienceSuggestionError}</p>
                    <button onClick={handleSuggestAudience} className="text-xs text-accent hover:text-accent-hover mt-1">Try again</button>
                  </div>
                </div>
              )}

              {!audienceSuggestion && !isSuggestingAudience && (
                <button
                  onClick={() => setShowBrowseTemplates(true)}
                  className="text-xs text-text-tertiary hover:text-text-secondary mt-3 flex items-center gap-1"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>
                  Or browse audience templates
                </button>
              )}
            </div>
          )}

          {/* Saved Audiences Panel */}
          {personas.length === 0 && showSavedAudiences && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-medium text-text-tertiary uppercase tracking-wider">Saved Audiences</h3>
                <button
                  onClick={() => setShowSavedAudiences(false)}
                  className="text-xs text-text-tertiary hover:text-text-secondary"
                >← Back</button>
              </div>
              {savedAudiences.length === 0 ? (
                <p className="text-sm text-text-tertiary">No saved audiences yet. Suggest an audience and save it for reuse.</p>
              ) : (
                <div className="space-y-2">
                  {savedAudiences.map((audience) => (
                    <div key={audience.id} className="flex items-start gap-3 rounded-lg border border-border-subtle p-3 hover:border-border hover:bg-surface-raised transition-colors">
                      <button
                        onClick={() => {
                          applyConstraints(audience.constraints, audience.suggestedCount);
                          setAudienceSuggestion({
                            audienceLabel: audience.label,
                            audienceDescription: audience.description,
                            constraints: audience.constraints,
                            suggestedCount: audience.suggestedCount,
                            rationale: '',
                          });
                          setShowSavedAudiences(false);
                        }}
                        className="flex-1 text-left"
                      >
                        <div className="text-sm font-medium text-text-primary mb-0.5">{audience.label}</div>
                        <div className="text-[11px] text-text-tertiary line-clamp-1">{audience.description}</div>
                      </button>
                      <button
                        onClick={() => deleteAudience(audience.id)}
                        className="text-text-muted hover:text-danger text-xs px-1 pt-0.5 shrink-0"
                        title="Delete saved audience"
                      >×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Browse Templates Panel */}
          {personas.length === 0 && showBrowseTemplates && !showSavedAudiences && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-medium text-text-tertiary uppercase tracking-wider">Audience Templates</h3>
                <button
                  onClick={() => setShowBrowseTemplates(false)}
                  className="text-xs text-text-tertiary hover:text-text-secondary"
                >← Back to suggestions</button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {QUICK_START_TEMPLATES.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => handleSelectTemplate(template.constraints, mode === 'live' ? Math.min(template.suggestedCount, 8) : template.suggestedCount)}
                    className="text-left rounded-lg border border-border-subtle p-3 hover:border-border hover:bg-surface-raised transition-colors"
                  >
                    <div className="text-xs font-medium text-text-primary mb-1">{template.name}</div>
                    <div className="text-[10px] text-text-tertiary line-clamp-2">{template.description}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Constraint form */}
          <div className="bg-surface rounded-xl border border-border-subtle p-5 mb-5">
            <p className="text-xs text-text-tertiary mb-4">All fields below are optional — only fill in what matters for your research.</p>
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">Age Range</label>
                <div className="flex gap-2 items-center">
                  <input value={ageMin} onChange={(e) => setAgeMin(e.target.value)} placeholder="Min" type="number" className="w-20 rounded-lg bg-surface-raised border border-border px-3 py-1.5 text-sm text-text-primary focus:border-accent focus:outline-none" />
                  <span className="text-text-muted text-xs">to</span>
                  <input value={ageMax} onChange={(e) => setAgeMax(e.target.value)} placeholder="Max" type="number" className="w-20 rounded-lg bg-surface-raised border border-border px-3 py-1.5 text-sm text-text-primary focus:border-accent focus:outline-none" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">Participant Count</label>
                <input
                  type="number"
                  value={participantCount}
                  onChange={(e) => setParticipantCount(Math.max(1, Math.min(25, parseInt(e.target.value) || 1)))}
                  min={1} max={25}
                  className="w-20 rounded-lg bg-surface-raised border border-border px-3 py-1.5 text-sm text-text-primary focus:border-accent focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">Locations</label>
                <input value={locationsInput} onChange={(e) => setLocationsInput(e.target.value)} placeholder="e.g., east coast, rural midwest" className="w-full rounded-lg bg-surface-raised border border-border px-3 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none" />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">Occupations</label>
                <input value={occupationsInput} onChange={(e) => setOccupationsInput(e.target.value)} placeholder="e.g., teacher, nurse" className="w-full rounded-lg bg-surface-raised border border-border px-3 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">Interests</label>
                <input value={interestsInput} onChange={(e) => setInterestsInput(e.target.value)} placeholder="e.g., cooking, mobile games" className="w-full rounded-lg bg-surface-raised border border-border px-3 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none" />
              </div>
              <div>
                <label className="block text-xs font-medium text-text-secondary mb-1">Family Status</label>
                <input value={familyStatusInput} onChange={(e) => setFamilyStatusInput(e.target.value)} placeholder="e.g., married with children" className="w-full rounded-lg bg-surface-raised border border-border px-3 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none" />
              </div>
            </div>

            <div className="mb-4">
              <label className="block text-xs font-medium text-text-secondary mb-1">Custom Requirements</label>
              <textarea
                value={customReqs}
                onChange={(e) => setCustomReqs(e.target.value)}
                rows={6}
                placeholder="e.g., must walk over a mile to work, heavy social media users..."
                className="w-full rounded-lg bg-surface-raised border border-border px-3 py-1.5 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none resize-y"
              />
            </div>

            <div className="flex items-center">
              <div className="flex-1" />
              <button
                onClick={handleGeneratePersonas}
                disabled={isGenerating}
                className="rounded-lg bg-accent px-5 py-2 text-sm font-medium text-white hover:bg-accent-hover transition-colors disabled:opacity-50 flex items-center gap-2"
              >
                {`Generate ${participantCount} Personas`}
              </button>
              <div className="flex-1 flex justify-end">
                <button
                  onClick={handleSaveCustomAudience}
                  className="rounded-lg border border-border px-4 py-2 text-xs text-text-secondary hover:text-text-primary hover:border-accent/40 transition-colors flex items-center gap-1.5"
                  title="Save current audience settings for reuse"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                  Save Audience
                </button>
              </div>
            </div>

            {generateError && (
              <div className="mt-3 rounded-lg border border-danger/30 bg-danger/10 p-3 flex items-start gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-danger shrink-0 mt-0.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-danger">{generateError}</p>
                  <button onClick={handleGeneratePersonas} className="text-xs text-accent hover:text-accent-hover mt-1">Try again</button>
                </div>
              </div>
            )}
          </div>

          {/* Persona generation progress */}
          {isGenerating && personas.length === 0 && (
            <div className="rounded-xl border border-border-subtle overflow-hidden mb-5">
              <ThinkingIndicator
                title={`Generating ${participantCount} personas...`}
                phrases={PERSONA_THINKING_PHRASES}
              />
            </div>
          )}

          {/* Generated personas */}
          {personas.length > 0 && (
            <div className="bg-surface rounded-xl border border-border-subtle p-5 mb-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-medium text-text-primary">
                  {selectedPersonaIds.size} of {personas.length} selected
                </h3>
                <div className="flex gap-2">
                  <button onClick={() => setSelectedPersonaIds(new Set(personas.map((p) => p.id)))} className="text-xs text-accent hover:text-accent-hover">Select All</button>
                  <button onClick={() => setSelectedPersonaIds(new Set())} className="text-xs text-text-tertiary hover:text-text-secondary">Deselect All</button>
                  <button onClick={handleGeneratePersonas} disabled={isGenerating} className="text-xs text-accent-warm hover:text-accent-warm/80">Regenerate All</button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3">
                {personas.map((persona, i) => {
                  const selected = selectedPersonaIds.has(persona.id);
                  const revealed = i < revealedCount;
                  const colors = ['#818cf8', '#34d399', '#fbbf24', '#f472b6', '#38bdf8', '#fb923c', '#a78bfa', '#4ade80'];
                  const color = colors[i % colors.length];
                  const initials = persona.name.split(' ').map((w) => w[0]).join('').slice(0, 2);

                  if (!revealed) {
                    return (
                      <div key={persona.id} className="rounded-xl border border-border-subtle p-4 animate-pulse">
                        <div className="flex items-start gap-4">
                          <div className="flex flex-col items-center gap-2 shrink-0">
                            <div className="w-12 h-12 rounded-full bg-surface-raised" />
                            <div className="space-y-[3px] w-16">
                              {[1,2,3,4,5].map((n) => <div key={n} className="h-1.5 bg-surface-raised rounded" />)}
                            </div>
                          </div>
                          <div className="flex-1">
                            <div className="h-4 bg-surface-raised rounded w-1/3 mb-2" />
                            <div className="h-3 bg-surface-raised rounded w-2/3 mb-3" />
                            <div className="h-3 bg-surface-raised rounded w-full mb-1.5" />
                            <div className="h-3 bg-surface-raised rounded w-4/5" />
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <button
                      key={persona.id}
                      onClick={() => {
                        const next = new Set(selectedPersonaIds);
                        if (selected) next.delete(persona.id); else next.add(persona.id);
                        setSelectedPersonaIds(next);
                      }}
                      className={`text-left rounded-xl border p-4 transition-all animate-fade-in-up ${selected ? 'border-accent/40 bg-accent-muted' : 'border-border-subtle hover:border-border'}`}
                    >
                      <div className="flex items-start gap-4">
                        {/* Left: Avatar + OCEAN bars */}
                        <div className="flex flex-col items-center gap-2 shrink-0">
                          <div className="w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold" style={{ backgroundColor: color + '30', color }}>{initials}</div>
                          <div className="space-y-[3px] w-16">
                            {['O', 'C', 'E', 'A', 'N'].map((trait, ti) => {
                              const vals = [persona.personality.openness, persona.personality.conscientiousness, persona.personality.extraversion, persona.personality.agreeableness, persona.personality.neuroticism];
                              return (
                                <div key={trait} className="flex items-center gap-1">
                                  <span className="text-[9px] text-text-muted w-3 font-mono">{trait}</span>
                                  <div className="flex-1 h-1.5 rounded-full bg-surface-raised overflow-hidden">
                                    <div className="h-full rounded-full" style={{ width: `${vals[ti] * 10}%`, backgroundColor: color }} />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Right: Name, demographics, background */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-baseline gap-2 mb-1">
                            <span className="text-sm font-semibold text-text-primary">{persona.name}</span>
                            <span className="text-xs text-text-tertiary">
                              {persona.demographics.age} · {persona.demographics.gender} · {persona.demographics.ethnicity}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-text-secondary mb-2">
                            <span>{persona.demographics.occupation}</span>
                            <span>{persona.demographics.location} ({persona.demographics.locationType})</span>
                            {persona.demographics.familyStatus !== 'unspecified' && <span>{persona.demographics.familyStatus}</span>}
                            <span>{persona.demographics.education}</span>
                            <span>{persona.demographics.income}</span>
                          </div>
                          <p className="text-xs text-text-secondary leading-relaxed">{persona.background}</p>
                        </div>
                      </div>
                    </button>
                  );
                })}

                {/* Add Another Persona button */}
                {!isGenerating && revealedCount >= personas.length && (
                  <button
                    onClick={() => handleAddPersona(personas.length)}
                    disabled={isAddingPersona !== null}
                    className="rounded-xl border-2 border-dashed border-border hover:border-accent/40 hover:bg-accent-muted/30 p-4 transition-all flex items-center justify-center gap-2 min-h-[60px] disabled:opacity-50"
                  >
                    {isAddingPersona !== null ? (
                      <>
                        <svg className="animate-spin h-5 w-5 text-accent" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                        <span className="text-xs text-accent">Generating...</span>
                      </>
                    ) : (
                      <>
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-text-muted"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
                        <span className="text-xs text-text-tertiary">Add Another Persona</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="flex justify-between mt-8">
            <button onClick={goBack} className="rounded-lg border border-border px-6 py-2.5 text-sm text-text-secondary hover:text-text-primary transition-colors">Back</button>
            <button onClick={goNext} disabled={selectedPersonaIds.size === 0} className="rounded-lg bg-accent px-6 py-2.5 text-sm font-medium text-white hover:bg-accent-hover transition-colors disabled:opacity-40 flex items-center gap-2">
              {`Continue with ${selectedPersonaIds.size} Selected Participant${selectedPersonaIds.size !== 1 ? 's' : ''}`} <ArrowIcon />
            </button>
          </div>
        </div>
      )}

      {/* Step: Structure */}
      {step === 'structure' && (
        <div className="animate-fade-in-up">
          <h2 className="text-lg font-semibold text-text-primary mb-2">
            {mode === 'live' ? 'Discussion Structure' : 'Prompt Sets'}
          </h2>
          <p className="text-sm text-text-secondary mb-6">
            {mode === 'live'
              ? 'Define the questions for your session. They follow the Krueger funnel: warm-up → transition → key → closing.'
              : 'Define the prompts your participants will respond to.'}
          </p>

          {mode === 'live' ? (
            <>
              <div className="flex gap-2 mb-6">
                <button
                  onClick={handleGenerateQuestions}
                  disabled={isGeneratingQuestions}
                  className="rounded-lg bg-accent-warm/20 border border-accent-warm/30 px-4 py-2 text-sm text-accent-warm hover:bg-accent-warm/30 transition-colors flex items-center gap-2"
                >
                  {isGeneratingQuestions ? 'Generating...' : 'Auto-generate from objectives'}
                </button>
                <label className={`rounded-lg border border-border px-4 py-2 text-sm text-text-secondary hover:text-text-primary hover:border-accent/40 transition-colors flex items-center gap-2 cursor-pointer ${isImportingQuestions ? 'opacity-50 pointer-events-none' : ''}`}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>
                  {isImportingQuestions ? 'Importing...' : 'Import from document'}
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt,.md,.csv,.xlsx"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        handleImportQuestions(file);
                        e.target.value = '';
                      }
                    }}
                  />
                </label>
              </div>
              {importError && (
                <div className="rounded-lg border border-danger/30 bg-danger/10 p-3 mb-4">
                  <p className="text-xs text-danger">{importError}</p>
                </div>
              )}

              {(['warmUpQuestions', 'transitionQuestions', 'keyQuestions', 'closingQuestions'] as const).map((section) => {
                const labels: Record<string, string> = {
                  warmUpQuestions: 'Warm-Up Questions',
                  transitionQuestions: 'Transition Questions',
                  keyQuestions: 'Key Questions (Core)',
                  closingQuestions: 'Closing Questions',
                };
                return (
                  <div key={section} className="mb-5">
                    <label className="block text-xs font-medium text-text-secondary mb-2">{labels[section]}</label>
                    {sessionStructure[section].map((q, i) => (
                      <div key={i} className="flex gap-2 mb-2">
                        <input
                          value={q}
                          onChange={(e) => {
                            const updated = { ...sessionStructure };
                            updated[section] = [...updated[section]];
                            updated[section][i] = e.target.value;
                            setSessionStructure(updated);
                          }}
                          className="flex-1 rounded-lg bg-surface-raised border border-border px-3 py-1.5 text-sm text-text-primary focus:border-accent focus:outline-none"
                        />
                        <button onClick={() => { const updated = { ...sessionStructure }; updated[section] = updated[section].filter((_, j) => j !== i); setSessionStructure(updated); }} className="text-text-muted hover:text-danger px-2">×</button>
                      </div>
                    ))}
                    <button onClick={() => { const updated = { ...sessionStructure }; updated[section] = [...updated[section], '']; setSessionStructure(updated); }} className="text-xs text-accent hover:text-accent-hover">+ Add question</button>
                  </div>
                );
              })}
            </>
          ) : (
            <div>
              <div className="flex items-center gap-3 mb-4">
                <label className="flex items-center gap-2 text-sm text-text-secondary">
                  <input type="checkbox" checked={allowPeerInteraction} onChange={(e) => setAllowPeerInteraction(e.target.checked)} className="accent-accent" />
                  Enable peer interaction (participants can see and react to each other)
                </label>
              </div>
              {promptSets.length === 0 && (
                <p className="text-sm text-text-tertiary mb-4">Prompt sets will be auto-generated from your research objectives when you launch. You can also add custom prompts below.</p>
              )}
              <button
                onClick={() => setPromptSets([...promptSets, { id: generateId(), title: `Prompt Set ${promptSets.length + 1}`, prompts: [{ id: generateId(), type: 'open-discussion', question: '' }] }])}
                className="text-sm text-accent hover:text-accent-hover"
              >+ Add prompt set</button>
            </div>
          )}

          <div className="flex justify-between mt-8">
            <button onClick={goBack} className="rounded-lg border border-border px-6 py-2.5 text-sm text-text-secondary hover:text-text-primary transition-colors">Back</button>
            <button onClick={goNext} className="rounded-lg bg-accent px-6 py-2.5 text-sm font-medium text-white hover:bg-accent-hover transition-colors flex items-center gap-2">
              Continue <ArrowIcon />
            </button>
          </div>
        </div>
      )}

      {/* Step: Review */}
      {step === 'review' && (
        <div className="animate-fade-in-up">
          <h2 className="text-lg font-semibold text-text-primary mb-6">Review & Launch</h2>

          <div className="bg-surface rounded-xl border border-border-subtle p-5 space-y-4 mb-6">
            <div className="flex justify-between">
              <span className="text-sm text-text-secondary">Mode</span>
              <span className={`text-sm font-medium ${mode === 'live' ? 'text-accent' : 'text-accent-warm'}`}>
                {mode === 'live' ? 'Live Focus Group' : 'Async Research'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-text-secondary">Topic</span>
              <span className="text-sm text-text-primary max-w-[60%] text-right">{topic}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-text-secondary">Participants</span>
              <span className="text-sm text-text-primary">{selectedPersonaIds.size}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-text-secondary">Objectives</span>
              <span className="text-sm text-text-primary">{objectives.filter(Boolean).length}</span>
            </div>
            {materials.length > 0 && (
              <div className="flex justify-between">
                <span className="text-sm text-text-secondary">Materials</span>
                <span className="text-sm text-text-primary">
                  {materials.length} file{materials.length !== 1 ? 's' : ''}{' '}
                  ({materials.filter(m => m.fileType === 'image').length} image{materials.filter(m => m.fileType === 'image').length !== 1 ? 's' : ''})
                </span>
              </div>
            )}
          </div>

          {/* Model selection — compact, in review step */}
          <div className="bg-surface rounded-xl border border-border-subtle p-5 mb-8">
            <h3 className="text-sm font-medium text-text-primary mb-3">AI Model</h3>
            <div className="space-y-1.5">
              {RECOMMENDED_MODELS.map((model) => (
                <label
                  key={model.id}
                  className={`flex items-center gap-2.5 rounded-lg border p-2.5 cursor-pointer transition-colors text-sm ${
                    modelId === model.id ? 'border-accent bg-accent-muted' : 'border-border-subtle hover:border-border'
                  }`}
                >
                  <input type="radio" name="model" value={model.id} checked={modelId === model.id} onChange={() => setModelId(model.id)} className="accent-accent" />
                  <span className="font-medium text-text-primary">{model.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${model.tier === 'premium' ? 'bg-accent-warm-muted text-accent-warm' : 'bg-success-muted text-success'}`}>{model.tier}</span>
                  <span className="text-xs text-text-tertiary ml-auto hidden sm:inline">{model.description}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-between">
            <button onClick={goBack} className="rounded-lg border border-border px-6 py-2.5 text-sm text-text-secondary hover:text-text-primary transition-colors">Back</button>
            <button onClick={handleLaunch} className="rounded-lg bg-accent px-8 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover transition-colors shadow-lg shadow-accent/20 flex items-center gap-2">
              Launch Session <ArrowIcon />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
