'use client';

import { useEffect, useRef, useCallback, useState, useMemo } from 'react';
import { useSessionStore } from '@/stores/session-store';
import { useSettingsStore } from '@/stores/settings-store';
import { ChatMessage } from './ChatMessage';
import { ChatInput } from './ChatInput';
import { TypingIndicator } from './TypingIndicator';
import type { LiveSessionConfig } from '@/types/session';

interface ChatInterfaceProps {
  sessionId: string;
}

/**
 * Build a color-index lookup so every participant gets a stable color (0-7)
 * based on their position in the session's persona list.
 */
function buildColorMap(participants: { id: string }[]): Record<string, number> {
  const map: Record<string, number> = {};
  participants.forEach((p, i) => {
    map[p.id] = i % 8;
  });
  return map;
}

export function ChatInterface({ sessionId }: ChatInterfaceProps) {
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [isUserScrolledUp, setIsUserScrolledUp] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  // ---- Store subscriptions ----
  const currentSession = useSessionStore((s) => s.currentSession);
  const isStreaming = useSessionStore((s) => s.isStreaming);
  const activeParticipantId = useSessionStore((s) => s.activeParticipantId);
  const activeParticipantName = useSessionStore((s) => s.activeParticipantName);

  const addMessage = useSessionStore((s) => s.addMessage);
  const setStreaming = useSessionStore((s) => s.setStreaming);
  const setActiveParticipant = useSessionStore((s) => s.setActiveParticipant);
  const updateStreamingMessage = useSessionStore((s) => s.updateStreamingMessage);
  const finalizeStreamingMessage = useSessionStore((s) => s.finalizeStreamingMessage);
  const persistCurrentSession = useSessionStore((s) => s.persistCurrentSession);

  const apiKey = useSettingsStore((s) => s.apiKey);

  // ---- Derived data ----
  const messages = currentSession?.messages ?? [];
  const participants = currentSession?.config.personas ?? [];
  const colorMap = buildColorMap(participants);

  // Active participant color for the typing indicator
  const activeColorIndex = activeParticipantId ? (colorMap[activeParticipantId] ?? 0) : 0;
  const activeColor = `var(--p${activeColorIndex + 1})`;

  // ---- Question Queue ----
  const sessionStructure = currentSession?.config.mode === 'live'
    ? (currentSession.config as LiveSessionConfig).sessionStructure
    : null;

  const allQuestions = useMemo(() => {
    if (!sessionStructure) return [];
    return [
      ...sessionStructure.warmUpQuestions.map((q) => ({ q, phase: 'Warm-Up' })),
      ...sessionStructure.transitionQuestions.map((q) => ({ q, phase: 'Transition' })),
      ...sessionStructure.keyQuestions.map((q) => ({ q, phase: 'Key' })),
      ...sessionStructure.closingQuestions.map((q) => ({ q, phase: 'Closing' })),
    ].filter((item) => item.q.trim() !== '');
  }, [sessionStructure]);

  // Derive used questions from moderator messages (persists across refresh)
  const usedQuestionIndices = useMemo(() => {
    const indices = new Set<number>();
    const moderatorContents = messages
      .filter((m) => m.role === 'moderator')
      .map((m) => m.content);
    allQuestions.forEach((item, index) => {
      if (moderatorContents.includes(item.q)) {
        indices.add(index);
      }
    });
    return indices;
  }, [messages, allQuestions]);

  const remainingQuestions = allQuestions
    .map((item, index) => ({ ...item, index }))
    .filter((item) => !usedQuestionIndices.has(item.index));

  // ---- Smart auto-scroll ----
  // Only auto-scroll if user is at/near the bottom
  useEffect(() => {
    if (!isUserScrolledUp) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, isStreaming, isUserScrolledUp, messages[messages.length - 1]?.content]);

  // Detect scroll position to determine if user has scrolled up
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      // Consider "at bottom" if within 80px of the bottom
      const atBottom = scrollHeight - scrollTop - clientHeight < 80;
      setIsUserScrolledUp(!atBottom);
    };

    container.addEventListener('scroll', handleScroll, { passive: true });
    return () => container.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    setIsUserScrolledUp(false);
  }, []);

  // ---- Pause / Resume handlers ----
  const handlePause = useCallback(() => {
    // Abort the in-flight request
    abortRef.current?.abort();
    abortRef.current = null;

    // Finalize any currently-streaming message so partial text is preserved
    if (activeParticipantId) {
      finalizeStreamingMessage(activeParticipantId);
    }

    setStreaming(false);
    setActiveParticipant(null, null);
    setIsPaused(true);
    persistCurrentSession();
  }, [activeParticipantId, finalizeStreamingMessage, setStreaming, setActiveParticipant, persistCurrentSession]);

  const handleResume = useCallback(() => {
    setIsPaused(false);
  }, []);

  // ---- Cleanup on unmount ----
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // ---- SSE streaming handler ----
  const handleSend = useCallback(
    async (text: string) => {
      if (!currentSession) return;

      // Clear paused state when sending a new message
      setIsPaused(false);

      // 1. Add the moderator message
      addMessage({
        sessionId: currentSession.id,
        role: 'moderator',
        content: text,
      });

      // 2. Start streaming
      setStreaming(true);

      // Abort any in-flight request
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            ...(apiKey ? { 'x-openrouter-key': apiKey } : {}),
          },
          body: JSON.stringify({
            moderatorMessage: text,
            participants: currentSession.config.personas,
            conversationHistory: currentSession.messages,
            modelId: currentSession.config.modelId,
            temperature: currentSession.config.temperature,
            topic: currentSession.config.topic,
            ...(currentSession.config.materials && currentSession.config.materials.length > 0 && {
              materials: currentSession.config.materials,
            }),
          }),
          signal: controller.signal,
        });

        if (!response.ok) {
          const errorText = await response.text().catch(() => 'Unknown error');
          throw new Error(`Chat API error ${response.status}: ${errorText}`);
        }

        if (!response.body) {
          throw new Error('No response body');
        }

        // 3. Read the SSE stream
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          // Keep the last potentially-incomplete line in the buffer
          buffer = lines.pop() ?? '';

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || !trimmed.startsWith('data: ')) continue;

            const data = trimmed.slice(6); // Remove "data: " prefix
            if (data === '[DONE]') continue;

            try {
              const event = JSON.parse(data) as SSEEvent;
              handleSSEEvent(event);
            } catch {
              // Skip malformed JSON lines
            }
          }
        }

        // Process any remaining buffer
        if (buffer.trim().startsWith('data: ')) {
          const data = buffer.trim().slice(6);
          if (data !== '[DONE]') {
            try {
              const event = JSON.parse(data) as SSEEvent;
              handleSSEEvent(event);
            } catch {
              // ignore
            }
          }
        }
      } catch (err: unknown) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          // Request was intentionally aborted -- not an error
          return;
        }

        // Surface the error as a system message
        const errorMessage =
          err instanceof Error ? err.message : 'An unexpected error occurred';
        addMessage({
          sessionId: currentSession.id,
          role: 'system',
          content: `Error: ${errorMessage}`,
        });
      } finally {
        setStreaming(false);
        setActiveParticipant(null, null);
        persistCurrentSession();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [currentSession, apiKey],
  );

  /**
   * Dispatch individual SSE events to the store.
   */
  function handleSSEEvent(event: SSEEvent) {
    switch (event.type) {
      case 'participant-start':
        setActiveParticipant(event.participantId, event.participantName);
        break;

      case 'content':
        if (event.participantId) {
          updateStreamingMessage(event.participantId, event.content);
        }
        break;

      case 'participant-end':
        if (event.participantId) {
          finalizeStreamingMessage(event.participantId);
        }
        setActiveParticipant(null, null);
        break;

      case 'done':
        setStreaming(false);
        persistCurrentSession();
        break;

      case 'error':
        if (currentSession) {
          addMessage({
            sessionId: currentSession.id,
            role: 'system',
            content: `Error: ${event.message ?? 'Unknown streaming error'}`,
          });
        }
        break;
    }
  }

  // ---- Render ----
  return (
    <div className="flex flex-col h-full">
      {/* Messages area */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4 relative">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-2">
              <p className="text-sm text-text-tertiary">
                {allQuestions.length > 0
                  ? 'Your discussion questions are ready below. Click one to start the session!'
                  : 'No messages yet. Start the discussion by sending a message.'}
              </p>
            </div>
          </div>
        )}

        {messages.map((msg) => (
          <ChatMessage
            key={msg.id}
            message={msg}
            colorIndex={
              msg.participantId ? (colorMap[msg.participantId] ?? 0) : 0
            }
          />
        ))}

        {/* Typing indicator */}
        {isStreaming && activeParticipantId && activeParticipantName && (
          <TypingIndicator
            participantName={activeParticipantName}
            color={activeColor}
          />
        )}

        {/* Scroll anchor */}
        <div ref={messagesEndRef} />
      </div>

      {/* Jump to present — shown when user has scrolled up */}
      {isUserScrolledUp && messages.length > 0 && (
        <div className="flex justify-center -mt-12 relative z-10 pointer-events-none">
          <button
            type="button"
            onClick={scrollToBottom}
            className="
              pointer-events-auto
              flex items-center gap-1.5 px-3 py-1.5 rounded-full
              bg-surface-overlay/90 backdrop-blur-sm border border-border
              text-text-secondary text-xs font-medium
              hover:text-text-primary hover:border-accent/50
              shadow-lg transition-all duration-200
              animate-fade-in-up
            "
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="6 9 12 15 18 9" />
            </svg>
            Jump to present
          </button>
        </div>
      )}

      {/* Pause / Resume bar */}
      {(isStreaming || isPaused) && (
        <div className="border-t border-border-subtle px-4 py-2 bg-surface flex items-center justify-center">
          {isStreaming ? (
            <button
              type="button"
              onClick={handlePause}
              className="
                flex items-center gap-2 px-4 py-1.5 rounded-lg
                border border-accent-warm/40 bg-accent-warm/10
                text-accent-warm text-xs font-medium
                hover:bg-accent-warm/20 hover:border-accent-warm/60
                transition-colors duration-150
              "
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <rect x="5" y="3" width="5" height="18" rx="1" />
                <rect x="14" y="3" width="5" height="18" rx="1" />
              </svg>
              Pause Discussion
            </button>
          ) : (
            <button
              type="button"
              onClick={handleResume}
              className="
                flex items-center gap-2 px-4 py-1.5 rounded-lg
                border border-accent/40 bg-accent/10
                text-accent text-xs font-medium
                hover:bg-accent/20 hover:border-accent/60
                transition-colors duration-150
              "
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
              Resume Discussion
            </button>
          )}
        </div>
      )}

      {/* Input area */}
      <div className="border-t border-border-subtle px-4 py-3 bg-surface">
        <ChatInput
          onSend={handleSend}
          disabled={isStreaming}
          placeholder={
            isStreaming
              ? 'Waiting for responses...'
              : 'Ask a question or follow up...'
          }
          questionQueue={remainingQuestions.map((q) => ({
            text: q.q,
            phase: q.phase,
          }))}
          totalQuestions={allQuestions.length}
        />
      </div>
    </div>
  );
}

// ---- SSE event types ----

type SSEEvent =
  | { type: 'participant-start'; participantId: string; participantName: string }
  | { type: 'content'; participantId: string; content: string }
  | { type: 'participant-end'; participantId: string }
  | { type: 'done' }
  | { type: 'error'; message?: string };
