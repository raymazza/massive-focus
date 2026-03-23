import type { PersonaConstraints } from '@/types/persona-constraints';

export function buildPersonaGenerationPrompt(
  constraints: PersonaConstraints,
  count: number,
  topic?: string,
  existingNames?: string[],
): string {
  const constraintParts: string[] = [];

  if (constraints.ageRange) {
    constraintParts.push(`Age range: ${constraints.ageRange.min}–${constraints.ageRange.max}`);
  }
  if (constraints.genders?.length) {
    constraintParts.push(`Gender(s): ${constraints.genders.join(', ')}`);
  }
  if (constraints.locations?.length) {
    constraintParts.push(`Location(s): ${constraints.locations.join(', ')}`);
  }
  if (constraints.occupations?.length) {
    constraintParts.push(`Occupation(s): ${constraints.occupations.join(', ')}`);
  }
  if (constraints.incomeRange) {
    constraintParts.push(`Income range: $${constraints.incomeRange.min.toLocaleString()}–$${constraints.incomeRange.max.toLocaleString()}`);
  }
  if (constraints.education?.length) {
    constraintParts.push(`Education: ${constraints.education.join(', ')}`);
  }
  if (constraints.familyStatus?.length) {
    constraintParts.push(`Family status: ${constraints.familyStatus.join(', ')}`);
  }
  if (constraints.interests?.length) {
    constraintParts.push(`Key interests: ${constraints.interests.join(', ')}`);
  }
  if (constraints.customRequirements) {
    constraintParts.push(`Additional requirements: ${constraints.customRequirements}`);
  }
  if (constraints.personalityConstraints) {
    const traitConstraints = Object.entries(constraints.personalityConstraints)
      .map(([trait, range]) => `${trait}: ${range.min}–${range.max}`)
      .join(', ');
    constraintParts.push(`Personality trait ranges: ${traitConstraints}`);
  }

  const constraintBlock = constraintParts.length > 0
    ? constraintParts.join('\n')
    : 'No specific constraints — generate a diverse general consumer panel.';

  return `Generate ${count} unique, realistic focus group participant personas.${topic ? ` The focus group topic is: "${topic}"` : ''}

== CONSTRAINTS ==
${constraintBlock}

== DIVERSITY REQUIREMENTS ==
Even within the constraints above, generate DIVERSE individuals. Real people who match the same demographics are still very different from each other:

1. VARY OCEAN personality traits widely — include introverts AND extroverts, skeptics AND enthusiasts, analytical AND emotional thinkers
2. VARY conversational styles — some terse, some verbose; some assertive, some quiet; some conforming, some independent
3. VARY life experiences and backgrounds — different backstories, different perspectives
4. VARY consumer behaviors — different brand loyalties, different tech adoption levels
5. INCLUDE at least one person who is naturally skeptical/contrarian (high skepticism, low agreeableness)
6. INCLUDE at least one person who is more reserved/quiet (low extraversion, low assertiveness)
7. Give each person a DISTINCT communication style that feels authentic to their character

== SCREENING EXCLUSIONS ==
None of the personas should work in:
- Market research, advertising, marketing, or public relations
- Journalism or media${topic ? `\n- The specific industry being studied ("${topic}")` : ''}
None should have participated in a focus group in the past 6 months.

== OUTPUT FORMAT ==
Return a JSON array of ${count} persona objects. Each persona must have this EXACT structure:

[
  {
    "name": "Full Name",
    "avatarSeed": "unique-seed-string",
    "demographics": {
      "age": 34,
      "gender": "female",
      "ethnicity": "specific ethnicity",
      "income": "under-30k|30k-75k|75k-150k|150k-plus",
      "education": "high-school|some-college|bachelors|masters|doctorate",
      "occupation": "specific job title",
      "location": "City/Region description",
      "locationType": "urban|suburban|rural",
      "familyStatus": "specific family situation",
      "employmentStatus": "full-time|part-time|self-employed|unemployed|retired|student|homemaker"
    },
    "personality": {
      "openness": 7,
      "conscientiousness": 4,
      "extraversion": 8,
      "agreeableness": 3,
      "neuroticism": 5
    },
    "psychographics": {
      "coreValues": ["value1", "value2"],
      "lifestyle": "brief lifestyle description",
      "interests": ["interest1", "interest2", "interest3"],
      "mediaConsumption": ["source1", "source2"]
    },
    "behavioral": {
      "brandLoyalty": "loyal|switcher|deal-hunter",
      "techAdoption": "innovator|early-adopter|early-majority|late-majority|laggard",
      "purchaseBehavior": "brief description of how they shop",
      "categoryExperience": "novice|moderate|experienced|expert",
      "decisionRole": "primary|influencer|purchaser|end-user"
    },
    "conversationalStyle": {
      "verbosity": 6,
      "assertiveness": 7,
      "analyticalVsEmotional": 4,
      "conformity": 3,
      "skepticism": 8
    },
    "background": "2-3 sentence backstory that gives this person depth and specificity"
  }
]

CRITICAL:
- Each persona must feel like a REAL, specific individual — not a stereotype or archetype
- Names should be realistic and culturally appropriate for their background
- Backgrounds should include specific details that make them feel real
- All numerical trait values must be between 1 and 10
- Do NOT make everyone agreeable and positive — include difficult, skeptical, quiet, and opinionated personalities${existingNames && existingNames.length > 0 ? `

== EXISTING NAMES (DO NOT REUSE) ==
The following names are already in use. You MUST generate completely different names — do not duplicate or slightly vary any of these:
${existingNames.join(', ')}` : ''}`;
}
