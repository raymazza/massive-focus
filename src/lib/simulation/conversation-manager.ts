import type { Message } from '@/types/session';

const CHARS_PER_TOKEN = 4;

/**
 * Estimates the token count for a string using the rough
 * 4 characters per token heuristic.
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / CHARS_PER_TOKEN);
}

/**
 * Manages the conversation context window by selecting which messages
 * to include in the context and optionally summarizing older messages.
 */
export function selectContextMessages(
  allMessages: Message[],
  maxTokenBudget: number,
  systemPromptTokens: number,
): { included: Message[]; summarized: Message[]; summary: string | null } {
  const availableBudget = maxTokenBudget - systemPromptTokens - 500; // reserve for response

  // Start from the most recent and work backward
  const included: Message[] = [];
  let usedTokens = 0;

  for (let i = allMessages.length - 1; i >= 0; i--) {
    const msg = allMessages[i];
    const msgTokens = estimateTokens(formatMessageForContext(msg));

    if (usedTokens + msgTokens > availableBudget) {
      break;
    }

    included.unshift(msg);
    usedTokens += msgTokens;
  }

  const summarized = allMessages.slice(0, allMessages.length - included.length);

  let summary: string | null = null;
  if (summarized.length > 0) {
    summary = generateConversationSummary(summarized);
  }

  return { included, summarized, summary };
}

function formatMessageForContext(msg: Message): string {
  if (msg.role === 'moderator') {
    return `[Moderator]: ${msg.content}`;
  }
  return `[${msg.participantName || 'Participant'}]: ${msg.content}`;
}

/**
 * Generates a brief summary of older messages that have been
 * pushed out of the context window. This summary is included
 * as a system message to maintain continuity.
 */
function generateConversationSummary(messages: Message[]): string {
  const topics: Set<string> = new Set();
  const speakers: Set<string> = new Set();

  for (const msg of messages) {
    if (msg.participantName) speakers.add(msg.participantName);
    if (msg.role === 'moderator') {
      topics.add(msg.content.slice(0, 80));
    }
  }

  return `[Earlier in the discussion, the group covered: ${[...topics].join('; ')}. ` +
    `Participants who spoke: ${[...speakers].join(', ')}. ` +
    `${messages.length} messages have been summarized to save context space.]`;
}

/**
 * Gets a reasonable max token budget based on the model's context length.
 * Reserves space for the system prompt and response.
 */
export function getTokenBudget(contextLength: number): number {
  // Use 75% of context for history, rest for system prompt + response
  return Math.floor(contextLength * 0.75);
}
