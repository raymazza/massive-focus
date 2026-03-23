'use client';

import { create } from 'zustand';
import type { Session, Message, SessionConfig, AsyncResponse } from '@/types/session';
import { generateId } from '@/lib/utils/id';
import { nowISO } from '@/lib/utils/date';
import { saveSession as persistSession, loadSessions, deleteSession as removeSession } from '@/lib/utils/storage';

interface SessionState {
  // Session list
  sessions: Session[];
  loadAllSessions: () => void;

  // Active session
  currentSession: Session | null;
  isStreaming: boolean;
  activeParticipantId: string | null;
  activeParticipantName: string | null;

  // Actions
  createSession: (config: SessionConfig) => Session;
  setCurrentSession: (session: Session | null) => void;
  updateSessionStatus: (status: Session['status']) => void;
  addMessage: (message: Omit<Message, 'id' | 'timestamp'>) => void;
  updateStreamingMessage: (participantId: string, content: string) => void;
  finalizeStreamingMessage: (participantId: string) => void;
  addAsyncResponse: (response: Omit<AsyncResponse, 'id' | 'timestamp'>) => void;
  setStreaming: (streaming: boolean) => void;
  setActiveParticipant: (id: string | null, name: string | null) => void;
  deleteSession: (id: string) => void;
  persistCurrentSession: () => void;
}

export const useSessionStore = create<SessionState>()((set, get) => ({
  sessions: [],
  currentSession: null,
  isStreaming: false,
  activeParticipantId: null,
  activeParticipantName: null,

  loadAllSessions: () => {
    set({ sessions: loadSessions() });
  },

  createSession: (config) => {
    const session: Session = {
      id: generateId(),
      config,
      status: 'draft',
      messages: [],
      asyncResponses: config.mode === 'async' ? [] : undefined,
      createdAt: nowISO(),
      updatedAt: nowISO(),
    };
    persistSession(session);
    set((state) => ({
      sessions: [session, ...state.sessions],
      currentSession: session,
    }));
    return session;
  },

  setCurrentSession: (session) => {
    set({ currentSession: session });
  },

  updateSessionStatus: (status) => {
    set((state) => {
      if (!state.currentSession) return state;
      const updated = { ...state.currentSession, status, updatedAt: nowISO() };
      persistSession(updated);
      return {
        currentSession: updated,
        sessions: state.sessions.map((s) => (s.id === updated.id ? updated : s)),
      };
    });
  },

  addMessage: (msgData) => {
    const message: Message = {
      ...msgData,
      id: generateId(),
      timestamp: nowISO(),
    };
    set((state) => {
      if (!state.currentSession) return state;
      const updated = {
        ...state.currentSession,
        messages: [...state.currentSession.messages, message],
        updatedAt: nowISO(),
      };
      return {
        currentSession: updated,
        sessions: state.sessions.map((s) => (s.id === updated.id ? updated : s)),
      };
    });
  },

  updateStreamingMessage: (participantId, content) => {
    set((state) => {
      if (!state.currentSession) return state;
      const messages = [...state.currentSession.messages];
      const lastMsg = messages[messages.length - 1];

      if (lastMsg && lastMsg.participantId === participantId && lastMsg.isStreaming) {
        // Append the new chunk to the existing content (content is a delta, not full text)
        messages[messages.length - 1] = { ...lastMsg, content: lastMsg.content + content };
      } else {
        messages.push({
          id: generateId(),
          sessionId: state.currentSession.id,
          role: 'participant',
          participantId,
          participantName: state.activeParticipantName || undefined,
          content,
          timestamp: nowISO(),
          isStreaming: true,
        });
      }

      return {
        currentSession: { ...state.currentSession, messages, updatedAt: nowISO() },
      };
    });
  },

  finalizeStreamingMessage: (participantId) => {
    set((state) => {
      if (!state.currentSession) return state;
      const messages = state.currentSession.messages.map((msg) =>
        msg.participantId === participantId && msg.isStreaming
          ? { ...msg, isStreaming: false }
          : msg,
      );
      return {
        currentSession: { ...state.currentSession, messages, updatedAt: nowISO() },
      };
    });
  },

  addAsyncResponse: (responseData) => {
    const response: AsyncResponse = {
      ...responseData,
      id: generateId(),
      timestamp: nowISO(),
    };
    set((state) => {
      if (!state.currentSession) return state;
      const updated = {
        ...state.currentSession,
        asyncResponses: [...(state.currentSession.asyncResponses || []), response],
        updatedAt: nowISO(),
      };
      return {
        currentSession: updated,
        sessions: state.sessions.map((s) => (s.id === updated.id ? updated : s)),
      };
    });
  },

  setStreaming: (streaming) => set({ isStreaming: streaming }),

  setActiveParticipant: (id, name) => set({
    activeParticipantId: id,
    activeParticipantName: name,
  }),

  deleteSession: (id) => {
    removeSession(id);
    set((state) => ({
      sessions: state.sessions.filter((s) => s.id !== id),
      currentSession: state.currentSession?.id === id ? null : state.currentSession,
    }));
  },

  persistCurrentSession: () => {
    const { currentSession } = get();
    if (currentSession) {
      persistSession(currentSession);
    }
  },
}));
