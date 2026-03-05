import type { Persona } from '@/types/persona';
import type { Message } from '@/types/session';

/**
 * Determines the order in which participants respond to a question.
 * Higher-extraversion participants tend to speak first, with controlled
 * randomization to avoid primacy effects across runs.
 */
export function getResponseOrder(participants: Persona[]): Persona[] {
  const scored = participants.map((p) => ({
    persona: p,
    score: p.personality.extraversion * 0.4
      + p.conversationalStyle.assertiveness * 0.4
      + Math.random() * 4, // randomization component
  }));

  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.persona);
}

/**
 * Decides whether a participant should be included in the current round.
 * In live mode, not everyone needs to speak every round — quieter participants
 * may sit out occasionally, more talkative ones almost always speak.
 */
export function shouldParticipateInRound(
  persona: Persona,
  roundNumber: number,
  totalRounds: number,
): boolean {
  const { extraversion } = persona.personality;
  const { assertiveness } = persona.conversationalStyle;

  // High-extraversion/assertiveness participants almost always speak
  if (extraversion >= 7 || assertiveness >= 7) return true;

  // On the first few rounds, everyone speaks to establish their voice
  if (roundNumber <= 2) return true;

  // On closing rounds, everyone speaks for final thoughts
  if (roundNumber >= totalRounds - 1) return true;

  // Middle rounds: lower extraversion = chance of sitting out
  const speakProbability = 0.5 + (extraversion / 20) + (assertiveness / 20);
  return Math.random() < speakProbability;
}

/**
 * Determines the suggested response length for a participant based on their
 * conversational style traits.
 */
export function getSuggestedResponseLength(persona: Persona): { min: number; max: number } {
  const { verbosity } = persona.conversationalStyle;
  const { conscientiousness } = persona.personality;

  // Base length on verbosity
  if (verbosity <= 3) return { min: 1, max: 2 }; // sentences
  if (verbosity >= 8) return { min: 4, max: 6 };

  // Conscientious people give more structured, slightly longer responses
  if (conscientiousness >= 7) return { min: 3, max: 5 };

  return { min: 2, max: 4 };
}

/**
 * Builds the conversation context for a specific participant's API call.
 * Includes their system prompt, recent conversation history, and any
 * messages from the current round (from prior speakers).
 */
export function buildParticipantContext(
  systemPrompt: string,
  conversationHistory: Message[],
  currentQuestion: string,
  currentRoundMessages: Message[],
  maxHistoryMessages = 30,
): { role: 'system' | 'user' | 'assistant'; content: string }[] {
  const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
    { role: 'system', content: systemPrompt },
  ];

  // Add recent history (sliding window)
  const recentHistory = conversationHistory.slice(-maxHistoryMessages);
  for (const msg of recentHistory) {
    if (msg.role === 'moderator') {
      messages.push({ role: 'user', content: `[Moderator]: ${msg.content}` });
    } else if (msg.role === 'participant') {
      messages.push({
        role: 'assistant',
        content: `[${msg.participantName}]: ${msg.content}`,
      });
    }
  }

  // Add the current moderator question
  messages.push({ role: 'user', content: `[Moderator]: ${currentQuestion}` });

  // Add responses from prior speakers in this round
  for (const msg of currentRoundMessages) {
    messages.push({
      role: 'user',
      content: `[${msg.participantName}]: ${msg.content}`,
    });
  }

  // Prompt this participant to respond
  messages.push({
    role: 'user',
    content: 'Now respond in character. Remember to stay natural and conversational. Do NOT prefix your response with your name.',
  });

  return messages;
}
