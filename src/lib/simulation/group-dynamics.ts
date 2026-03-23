import type { Persona } from '@/types/persona';
import type { Message } from '@/types/session';

/**
 * Analyzes the sentiment direction of recent messages to detect
 * agreement cascades — when multiple participants agree, it should
 * influence (but not determine) subsequent responses.
 */
export function detectAgreementCascade(
  recentMessages: Message[],
): { isActive: boolean; dominantSentiment: string | null; agreementCount: number } {
  if (recentMessages.length < 2) {
    return { isActive: false, dominantSentiment: null, agreementCount: 0 };
  }

  const sentiments = recentMessages
    .filter((m) => m.sentiment)
    .map((m) => m.sentiment!);

  const counts: Record<string, number> = {};
  for (const s of sentiments) {
    counts[s] = (counts[s] || 0) + 1;
  }

  const entries = Object.entries(counts);
  if (entries.length === 0) return { isActive: false, dominantSentiment: null, agreementCount: 0 };

  const [dominant, count] = entries.sort((a, b) => b[1] - a[1])[0];
  const threshold = Math.ceil(sentiments.length * 0.6);

  return {
    isActive: count >= threshold && sentiments.length >= 2,
    dominantSentiment: dominant,
    agreementCount: count,
  };
}

/**
 * Generates a behavioral nudge for a participant based on their personality
 * and the current group dynamics. This is appended to the system prompt
 * to guide behavior without breaking character.
 */
export function generateBehavioralNudge(
  persona: Persona,
  cascade: ReturnType<typeof detectAgreementCascade>,
  roundMessages: Message[],
): string {
  const nudges: string[] = [];
  const { personality, conversationalStyle: cs } = persona;

  // Anti-conformity nudge: if there's an agreement cascade and this persona
  // is independent/skeptical, push them to offer a contrasting view
  if (cascade.isActive && cs.conformity <= 4) {
    nudges.push(
      `Note: Most participants have been expressing ${cascade.dominantSentiment} views. ` +
      `As someone who thinks independently, you might have a different perspective. ` +
      `Don't feel pressured to agree with the group.`
    );
  }

  // Conformity nudge: if cascade is active and this persona is a conformist,
  // they'll naturally tend to agree — but still bring their own flavor
  if (cascade.isActive && cs.conformity >= 7) {
    nudges.push(
      `Note: Most participants seem to agree. You tend to align with the group, ` +
      `but add your own specific angle or experience — don't just repeat what others said.`
    );
  }

  // Building-on nudge: if there's a prior speaker, reference their points
  if (roundMessages.length > 0 && personality.agreeableness >= 5) {
    const lastSpeaker = roundMessages[roundMessages.length - 1];
    nudges.push(
      `You just heard ${lastSpeaker.participantName} share their thoughts. ` +
      `Feel free to respond to, agree with, build on, or respectfully disagree with their points.`
    );
  }

  // Skepticism nudge
  if (cs.skepticism >= 8 && roundMessages.length > 0) {
    nudges.push(
      `As a naturally skeptical person, look for gaps in what others have said. ` +
      `Question assumptions if something doesn't ring true to you.`
    );
  }

  // Neuroticism nudge
  if (personality.neuroticism >= 7) {
    nudges.push(
      `Remember to express any concerns, worries, or reservations you have. ` +
      `What could go wrong? What risks are others overlooking?`
    );
  }

  return nudges.join('\n\n');
}

/**
 * Calculates a rough "social desirability" modifier that represents
 * the gap between what someone might say publicly vs privately.
 * Higher values mean the person is more likely to give socially
 * acceptable answers rather than their true opinion.
 */
export function socialDesirabilityScore(persona: Persona): number {
  const { agreeableness, neuroticism } = persona.personality;
  const { conformity, skepticism } = persona.conversationalStyle;

  // High agreeableness + high conformity + low skepticism = high social desirability
  const score =
    (agreeableness / 10) * 0.3 +
    (conformity / 10) * 0.3 +
    ((10 - skepticism) / 10) * 0.2 +
    (neuroticism / 10) * 0.2; // neurotic people worry about judgment

  return Math.round(score * 100) / 100;
}
