import { NextRequest, NextResponse } from 'next/server';
import { chatCompletion } from '@/lib/openrouter';

interface SuggestRequest {
  topic: string;
  description?: string;
  objectives?: string[];
  modelId: string;
}

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-openrouter-key');
  if (!apiKey) {
    return NextResponse.json({ error: 'API key required' }, { status: 401 });
  }

  try {
    const body: SuggestRequest = await req.json();
    const { topic, description, objectives, modelId } = body;

    const prompt = `You are a market research expert. Based on the following research topic, suggest the ideal target audience for a focus group study.

RESEARCH TOPIC: ${topic}
${description ? `DESCRIPTION: ${description}` : ''}
${objectives?.length ? `RESEARCH OBJECTIVES:\n${objectives.map((o, i) => `${i + 1}. ${o}`).join('\n')}` : ''}

Respond with a JSON object containing:
1. "audienceLabel" - A short, descriptive name for this audience (e.g., "Mobile Gamers 25-40", "Health-Conscious Parents")
2. "audienceDescription" - A 1-2 sentence description of why this audience is ideal for this research
3. "constraints" - An object with the following optional fields to define the audience:
   - "ageRange": { "min": number, "max": number } - if age matters for this topic
   - "genders": string[] - only if gender-specific audience makes sense
   - "locations": string[] - geographic constraints if relevant
   - "occupations": string[] - if occupation-specific
   - "interests": string[] - relevant interests/hobbies
   - "familyStatus": string[] - if family status matters
   - "customRequirements": string - any other specific requirements in plain English
4. "suggestedCount" - number of participants (6-8 for focused, 10-15 for broad)
5. "rationale" - Brief explanation of why these constraints will produce the best insights

Only include constraint fields that are genuinely relevant. Don't over-constrain — a good focus group needs internal diversity within the target audience.

Respond ONLY with valid JSON, no other text.`;

    const content = await chatCompletion(apiKey, {
      model: modelId,
      messages: [
        { role: 'system', content: 'You are a market research expert. Always respond with valid JSON only.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      maxTokens: 1500,
      jsonMode: true,
    });

    if (!content) {
      throw new Error('No response from model');
    }

    // Strip markdown code fences if the model wraps its JSON in ```json ... ```
    let cleaned = content.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
    }

    const suggestion = JSON.parse(cleaned);
    return NextResponse.json(suggestion);
  } catch (error) {
    console.error('[suggest-audience] Error:', error);
    const message = error instanceof Error ? error.message : 'Failed to suggest audience';
    return NextResponse.json(
      { error: message },
      { status: 500 },
    );
  }
}
