import type { Persona } from './persona';
import type { UploadedMaterial } from './materials';

export type SessionMode = 'live' | 'async';
export type SessionStatus = 'draft' | 'active' | 'completed' | 'archived';

export interface SessionStructure {
  warmUpQuestions: string[];
  transitionQuestions: string[];
  keyQuestions: string[];
  closingQuestions: string[];
}

export interface LiveSessionConfig {
  mode: 'live';
  topic: string;
  description: string;
  objectives: string[];
  participantCount: number;
  personas: Persona[];
  modelId: string;
  temperature: number;
  sessionStructure: SessionStructure;
  materials?: UploadedMaterial[];
}

export type AsyncPromptType =
  | 'open-discussion'
  | 'private-response'
  | 'stimulus-evaluation'
  | 'rating-scale'
  | 'ranking'
  | 'word-association';

export interface AsyncPrompt {
  id: string;
  type: AsyncPromptType;
  question: string;
  stimulus?: string;
  ratingScale?: {
    min: number;
    max: number;
    labels: { low: string; high: string };
  };
  rankingItems?: string[];
}

export interface PromptSet {
  id: string;
  title: string;
  prompts: AsyncPrompt[];
}

export interface AsyncSessionConfig {
  mode: 'async';
  topic: string;
  description: string;
  objectives: string[];
  participantCount: number;
  personas: Persona[];
  modelId: string;
  temperature: number;
  promptSets: PromptSet[];
  allowPeerInteraction: boolean;
  materials?: UploadedMaterial[];
}

export type SessionConfig = LiveSessionConfig | AsyncSessionConfig;

export type MessageRole = 'moderator' | 'participant' | 'system';
export type Sentiment = 'positive' | 'negative' | 'neutral' | 'mixed';

export interface Message {
  id: string;
  sessionId: string;
  role: MessageRole;
  participantId?: string;
  participantName?: string;
  content: string;
  timestamp: string;
  referencedMessageId?: string;
  sentiment?: Sentiment;
  isStreaming?: boolean;
}

export interface AsyncResponse {
  id: string;
  sessionId: string;
  promptSetId: string;
  promptId: string;
  participantId: string;
  participantName: string;
  content: string;
  ratingValue?: number;
  rankingOrder?: string[];
  timestamp: string;
  sentiment?: Sentiment;
  isPeerReaction?: boolean;
  reactingToResponseId?: string;
}

export interface Session {
  id: string;
  config: SessionConfig;
  status: SessionStatus;
  messages: Message[];
  asyncResponses?: AsyncResponse[];
  createdAt: string;
  updatedAt: string;
  reportId?: string;
}
