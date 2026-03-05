import { NextRequest, NextResponse } from 'next/server';
import { generatePersonas } from '@/lib/persona-generator';
import type { PersonaConstraints } from '@/types/persona-constraints';

interface GenerateRequest {
  constraints: PersonaConstraints;
  count: number;
  modelId: string;
  topic?: string;
}

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-openrouter-key');
  if (!apiKey) {
    return NextResponse.json({ error: 'API key required' }, { status: 401 });
  }

  try {
    const body: GenerateRequest = await req.json();
    const { constraints, count, modelId, topic } = body;

    if (!count || count < 1 || count > 25) {
      return NextResponse.json(
        { error: 'Count must be between 1 and 25' },
        { status: 400 },
      );
    }

    const personas = await generatePersonas(
      apiKey,
      modelId,
      constraints,
      count,
      topic,
    );

    return NextResponse.json({ personas });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate personas' },
      { status: 500 },
    );
  }
}
