'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useSessionStore } from '@/stores/session-store';
import { useSettingsStore } from '@/stores/settings-store';
import { ChatMessage } from './ChatMessage';
import { ChatInput } from './ChatInput';
import { TypingIndicator } from './TypingIndicator';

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
  const abortRef = useRef<AbortController | null>(null);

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

  // ---- Auto-scroll ----
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isStreaming, messages[messages.length - 1]?.content]);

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
            sessionId: currentSession.id,
            config: currentSession.config,
            messages: [
              ...currentSession.messages,
              // Include the message we just added (it may not be in the store snapshot yet)
              {
                id: 'pending',
                sessionId: currentSession.id,
                role: 'moderator' as const,
                content: text,
                timestamp: new Date().toISOString(),
              },
            ],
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
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-2">
              <p className="text-sm text-text-tertiary">
                No messages yet. Start the discussion by sending a message.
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
