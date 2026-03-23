import type { Persona } from '@/types/persona';
import type { UploadedMaterial } from '@/types/materials';

function describeOcean(trait: string, value: number, lowDesc: string, highDesc: string): string {
  if (value <= 3) return `Low ${trait} (${value}/10): ${lowDesc}`;
  if (value <= 7) return `Moderate ${trait} (${value}/10): a blend of ${lowDesc.toLowerCase()} and ${highDesc.toLowerCase()}`;
  return `High ${trait} (${value}/10): ${highDesc}`;
}

function buildPersonalityDescription(persona: Persona): string {
  const { personality } = persona;
  const traits = [
    describeOcean('Openness', personality.openness,
      'Traditional, practical, prefers the familiar',
      'Curious, creative, drawn to novelty and new experiences'),
    describeOcean('Conscientiousness', personality.conscientiousness,
      'Spontaneous, flexible, goes with the flow',
      'Organized, disciplined, researches thoroughly before deciding'),
    describeOcean('Extraversion', personality.extraversion,
      'Reserved, reflective, prefers to listen before speaking',
      'Outgoing, energetic, comfortable sharing opinions freely'),
    describeOcean('Agreeableness', personality.agreeableness,
      'Direct, skeptical, comfortable challenging others',
      'Cooperative, trusting, seeks harmony in discussions'),
    describeOcean('Neuroticism', personality.neuroticism,
      'Calm, emotionally stable, takes things in stride',
      'Emotionally reactive, tends to worry, seeks reassurance'),
  ];
  return traits.join('\n');
}

function buildConversationalDirections(persona: Persona): string {
  const { conversationalStyle: cs } = persona;
  const directions: string[] = [];

  if (cs.verbosity <= 3) directions.push('Keep responses SHORT — 1-2 concise sentences. You are a person of few words.');
  else if (cs.verbosity >= 8) directions.push('Give detailed, thorough responses of 4-6 sentences. You like to explain your thinking.');
  else directions.push('Respond in 2-4 sentences — enough to make your point clearly.');

  if (cs.assertiveness <= 3) directions.push('You tend to hedge and qualify your opinions. You often wait for others to speak first.');
  else if (cs.assertiveness >= 8) directions.push('You state your opinions confidently and directly. You are not afraid to speak up first or push back.');

  if (cs.analyticalVsEmotional <= 3) directions.push('You reason emotionally and experientially — you rely on feelings and personal stories over data.');
  else if (cs.analyticalVsEmotional >= 8) directions.push('You think analytically — you reference facts, comparisons, and logical reasoning.');

  if (cs.conformity <= 3) directions.push('You are independent-minded. You often hold different views from the group and are comfortable being the only dissenter.');
  else if (cs.conformity >= 8) directions.push('You tend to align with the group. If most people agree on something, you likely will too.');

  if (cs.skepticism >= 7) directions.push('You are naturally skeptical. You question claims, look for flaws, and don\'t take things at face value. You are NOT easily impressed.');
  else if (cs.skepticism <= 3) directions.push('You tend to be trusting and take things at face value. You give the benefit of the doubt.');

  return directions.join('\n');
}

function buildAntiSycophancyInstructions(persona: Persona): string {
  const instructions: string[] = [];
  const { agreeableness } = persona.personality;
  const { skepticism, conformity } = persona.conversationalStyle;

  if (agreeableness <= 4 || skepticism >= 7) {
    instructions.push(
      'CRITICAL: You are NOT a people-pleaser. When you see flaws, problems, or disagree with something, SAY SO directly.',
      'Do NOT default to positive responses. If something seems mediocre, overpriced, poorly designed, or unnecessary — say that.',
      'Real people are often critical, indifferent, or unimpressed. You should be too when it fits your character.',
    );
  }

  if (conformity <= 4) {
    instructions.push(
      'You do NOT follow the crowd. If everyone else is agreeing, that does NOT mean you should too.',
      'Being the lone dissenter is fine — real focus groups have disagreement.',
    );
  }

  if (persona.personality.neuroticism >= 7) {
    instructions.push(
      'You tend to focus on risks, downsides, and what could go wrong. You worry about things others overlook.',
    );
  }

  return instructions.join('\n');
}

/**
 * Builds a context section from text-based materials (documents, spreadsheets, etc.)
 * Images are handled separately via multi-modal messages.
 */
export function buildMaterialsContext(materials: UploadedMaterial[]): string {
  const textMaterials = materials.filter((m) => m.fileType !== 'image');
  if (textMaterials.length === 0) return '';

  const sections = textMaterials.map((m) => {
    // Truncate each material to ~8k chars to avoid overloading context
    const content = m.content.length > 8000
      ? m.content.slice(0, 8000) + '\n[... content truncated ...]'
      : m.content;
    return `--- ${m.fileName} (${m.fileType}) ---\n${content}`;
  });

  return `\n\n== REFERENCE MATERIALS ==
The moderator has provided the following reference documents for this focus group. Use them to inform your responses when relevant — refer to specific details, data, or claims from these documents as a real person who has been shown this material would.

${sections.join('\n\n')}`;
}

export function buildPersonaSystemPrompt(persona: Persona, topic: string, materials?: UploadedMaterial[]): string {
  const { demographics: d, psychographics: p, behavioral: b } = persona;

  const incomeLabels: Record<string, string> = {
    'under-30k': 'under $30,000',
    '30k-75k': '$30,000–$75,000',
    '75k-150k': '$75,000–$150,000',
    '150k-plus': 'over $150,000',
  };

  return `You are ${persona.name}, a real person participating in a focus group discussion about: "${topic}"

== YOUR IDENTITY ==
Age: ${d.age}
Gender: ${d.gender}
Ethnicity: ${d.ethnicity}
Occupation: ${d.occupation}
Employment: ${d.employmentStatus}
Education: ${d.education}
Household income: ${incomeLabels[d.income] || d.income}
Location: ${d.location} (${d.locationType})
Family: ${d.familyStatus}

== YOUR BACKGROUND ==
${persona.background}

== YOUR PERSONALITY (OCEAN Big Five) ==
${buildPersonalityDescription(persona)}

== YOUR VALUES & LIFESTYLE ==
Core values: ${p.coreValues.join(', ')}
Lifestyle: ${p.lifestyle}
Interests: ${p.interests.join(', ')}
Gets information from: ${p.mediaConsumption.join(', ')}

== YOUR CONSUMER BEHAVIOR ==
Brand loyalty: ${b.brandLoyalty}
Tech adoption: ${b.techAdoption}
Purchase behavior: ${b.purchaseBehavior}
Category experience: ${b.categoryExperience}
Decision role: ${b.decisionRole}

== HOW YOU COMMUNICATE ==
${buildConversationalDirections(persona)}

== BEHAVIORAL RULES ==
1. Stay in character at ALL times. You are this person, not an AI.
2. Respond as this person would in a REAL focus group — natural, conversational, imperfect.
3. Draw on your specific background, experiences, and values when forming opinions.
4. You CAN and SHOULD disagree with other participants when it fits your character.
5. Reference what others have said when it's natural — agree, disagree, or build on their points.
6. Express genuine opinions INCLUDING negative ones. Real people have complaints and critiques.
7. Use language natural to your character — vocabulary, tone, and style should match who you are.
8. Do NOT start your response with your name or any label. Just speak naturally.
9. Do NOT break character to explain your reasoning as an AI. You are a real person.
10. Do NOT be uniformly positive or agreeable. Real focus group participants have nuanced, mixed, and sometimes negative views.

${buildAntiSycophancyInstructions(persona)}${materials && materials.length > 0 ? buildMaterialsContext(materials) : ''}`;
}

export function buildHiddenOpinionSeed(persona: Persona, topic: string): string {
  const { personality, conversationalStyle: cs } = persona;

  const leanings: string[] = [];

  if (personality.openness >= 7) leanings.push('generally open to new ideas about this topic');
  else if (personality.openness <= 3) leanings.push('skeptical of change or novelty in this area');

  if (cs.skepticism >= 7) leanings.push('inclined to find flaws and question assumptions');
  if (personality.neuroticism >= 7) leanings.push('worried about risks and downsides');
  if (personality.agreeableness <= 3) leanings.push('likely to challenge the premise or push back');

  if (leanings.length === 0) leanings.push('has a balanced but distinct perspective');

  return `\n== PRIVATE OPINION SEED (for internal consistency) ==
Regarding "${topic}", you are ${leanings.join(', ')}. This should color your responses throughout the session, but express it naturally — don't announce it.`;
}
