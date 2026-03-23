import type { Persona } from '@/types/persona';
import type { PersonaConstraints } from '@/types/persona-constraints';
import { chatCompletion } from '@/lib/openrouter';
import { buildPersonaGenerationPrompt } from '@/lib/prompts/generation-prompt';
import { generateId, generateAvatarSeed } from '@/lib/utils/id';
import { nowISO } from '@/lib/utils/date';

export async function generatePersonas(
  apiKey: string,
  modelId: string,
  constraints: PersonaConstraints,
  count: number,
  topic?: string,
  existingNames?: string[],
): Promise<Persona[]> {
  const prompt = buildPersonaGenerationPrompt(constraints, count, topic, existingNames);

  const response = await chatCompletion(apiKey, {
    model: modelId,
    messages: [
      {
        role: 'system',
        content: 'You are a qualitative research expert who creates realistic, diverse focus group participant profiles. Always respond with valid JSON.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ],
    temperature: 0.9,
    maxTokens: count * 800,
    jsonMode: true,
  });

  // Strip markdown code fences if the model wraps its JSON in ```json ... ```
  let cleaned = response.trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
  }

  const parsed = JSON.parse(cleaned);
  const rawPersonas: unknown[] = Array.isArray(parsed) ? parsed : parsed.personas || [];

  return rawPersonas.map((raw) => hydratePersona(raw as RawPersona));
}

interface RawPersona {
  name: string;
  avatarSeed?: string;
  demographics: {
    age: number;
    gender: string;
    ethnicity: string;
    income: string;
    education: string;
    occupation: string;
    location: string;
    locationType: string;
    familyStatus: string;
    employmentStatus: string;
  };
  personality: {
    openness: number;
    conscientiousness: number;
    extraversion: number;
    agreeableness: number;
    neuroticism: number;
  };
  psychographics: {
    coreValues: string[];
    lifestyle: string;
    interests: string[];
    mediaConsumption: string[];
  };
  behavioral: {
    brandLoyalty: string;
    techAdoption: string;
    purchaseBehavior: string;
    categoryExperience: string;
    decisionRole: string;
  };
  conversationalStyle: {
    verbosity: number;
    assertiveness: number;
    analyticalVsEmotional: number;
    conformity: number;
    skepticism: number;
  };
  background: string;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(val)));
}

function hydratePersona(raw: RawPersona): Persona {
  return {
    id: generateId(),
    name: raw.name || 'Unknown Participant',
    avatarSeed: raw.avatarSeed || generateAvatarSeed(),
    demographics: {
      age: raw.demographics?.age ?? 30,
      gender: raw.demographics?.gender ?? 'unspecified',
      ethnicity: raw.demographics?.ethnicity ?? 'unspecified',
      income: validateEnum(raw.demographics?.income, ['under-30k', '30k-75k', '75k-150k', '150k-plus'], '30k-75k'),
      education: validateEnum(raw.demographics?.education, ['high-school', 'some-college', 'bachelors', 'masters', 'doctorate'], 'bachelors'),
      occupation: raw.demographics?.occupation ?? 'unspecified',
      location: raw.demographics?.location ?? 'unspecified',
      locationType: validateEnum(raw.demographics?.locationType, ['urban', 'suburban', 'rural'], 'suburban'),
      familyStatus: raw.demographics?.familyStatus ?? 'unspecified',
      employmentStatus: validateEnum(raw.demographics?.employmentStatus, ['full-time', 'part-time', 'self-employed', 'unemployed', 'retired', 'student', 'homemaker'], 'full-time'),
    },
    personality: {
      openness: clamp(raw.personality?.openness ?? 5, 1, 10),
      conscientiousness: clamp(raw.personality?.conscientiousness ?? 5, 1, 10),
      extraversion: clamp(raw.personality?.extraversion ?? 5, 1, 10),
      agreeableness: clamp(raw.personality?.agreeableness ?? 5, 1, 10),
      neuroticism: clamp(raw.personality?.neuroticism ?? 5, 1, 10),
    },
    psychographics: {
      coreValues: raw.psychographics?.coreValues ?? [],
      lifestyle: raw.psychographics?.lifestyle ?? '',
      interests: raw.psychographics?.interests ?? [],
      mediaConsumption: raw.psychographics?.mediaConsumption ?? [],
    },
    behavioral: {
      brandLoyalty: validateEnum(raw.behavioral?.brandLoyalty, ['loyal', 'switcher', 'deal-hunter'], 'switcher'),
      techAdoption: validateEnum(raw.behavioral?.techAdoption, ['innovator', 'early-adopter', 'early-majority', 'late-majority', 'laggard'], 'early-majority'),
      purchaseBehavior: raw.behavioral?.purchaseBehavior ?? '',
      categoryExperience: validateEnum(raw.behavioral?.categoryExperience, ['novice', 'moderate', 'experienced', 'expert'], 'moderate'),
      decisionRole: validateEnum(raw.behavioral?.decisionRole, ['primary', 'influencer', 'purchaser', 'end-user'], 'primary'),
    },
    conversationalStyle: {
      verbosity: clamp(raw.conversationalStyle?.verbosity ?? 5, 1, 10),
      assertiveness: clamp(raw.conversationalStyle?.assertiveness ?? 5, 1, 10),
      analyticalVsEmotional: clamp(raw.conversationalStyle?.analyticalVsEmotional ?? 5, 1, 10),
      conformity: clamp(raw.conversationalStyle?.conformity ?? 5, 1, 10),
      skepticism: clamp(raw.conversationalStyle?.skepticism ?? 5, 1, 10),
    },
    background: raw.background ?? '',
    isPreset: false,
    createdAt: nowISO(),
  };
}

function validateEnum<T extends string>(value: string | undefined, valid: T[], fallback: T): T {
  if (value && valid.includes(value as T)) return value as T;
  return fallback;
}
