import { NextRequest, NextResponse } from 'next/server';
import { listModels } from '@/lib/openrouter';
import { RECOMMENDED_MODELS } from '@/types/openrouter';

export async function GET(req: NextRequest) {
  const apiKey = req.headers.get('x-openrouter-key');
  if (!apiKey) {
    return NextResponse.json({ error: 'API key required' }, { status: 401 });
  }

  try {
    const allModels = await listModels(apiKey);

    // Map recommended models with live data
    const recommended = RECOMMENDED_MODELS.map((rec) => {
      const liveData = allModels.find((m) => m.id === rec.id);
      return {
        ...rec,
        contextLength: liveData?.context_length ?? 128000,
        pricing: liveData?.pricing ?? { prompt: '0', completion: '0' },
        available: !!liveData,
      };
    }).filter((m) => m.available);

    // Also include other popular chat models
    const recommendedIds = new Set(RECOMMENDED_MODELS.map((m) => m.id));
    const otherModels = allModels
      .filter((m) => !recommendedIds.has(m.id) && m.context_length >= 8000)
      .map((m) => ({
        id: m.id,
        label: m.name,
        description: m.description?.slice(0, 100) || '',
        tier: 'other' as const,
        contextLength: m.context_length,
        pricing: m.pricing,
        available: true,
      }))
      .slice(0, 50); // cap at 50 extra models

    return NextResponse.json({ recommended, other: otherModels });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch models' },
      { status: 500 },
    );
  }
}
