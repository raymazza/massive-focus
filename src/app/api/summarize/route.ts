import { NextRequest, NextResponse } from 'next/server';
import { chatCompletion } from '@/lib/openrouter';

interface SummarizeRequest {
  items: { id: string; content: string }[];
  modelId: string;
}

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-openrouter-key');
  if (!apiKey) {
    return NextResponse.json({ error: 'API key required' }, { status: 401 });
  }

  try {
    const body: SummarizeRequest = await req.json();
    const { items, modelId } = body;

    if (!items || items.length === 0) {
      return NextResponse.json({ summaries: {} });
    }

    const numbered = items
      .map((item, i) => `[${i}]: "${item.content.slice(0, 600)}"`)
      .join('\n\n');

    const prompt = `Summarize each focus-group participant response below in exactly 8-12 words. Write in third person, capturing the main point and attitude. Use present tense. Do not start every summary the same way — vary sentence structure.

${numbered}

Respond ONLY with valid JSON mapping each index to its summary:
${JSON.stringify(Object.fromEntries(items.map((_, i) => [String(i), '8-12 word summary'])))}`;

    const content = await chatCompletion(apiKey, {
      model: modelId,
      messages: [
        { role: 'system', content: 'You create concise 8-12 word summaries. Always respond with valid JSON only.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.3,
      maxTokens: 800,
      jsonMode: true,
    });

    if (!content) {
      throw new Error('No response from model');
    }

    // Strip markdown code fences if present
    let cleaned = content.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
    }

    const parsed = JSON.parse(cleaned);

    // Map numeric indices back to participant IDs
    const summaries: Record<string, string> = {};
    items.forEach((item, i) => {
      const summary = parsed[String(i)];
      if (summary && typeof summary === 'string') {
        summaries[item.id] = summary;
      }
    });

    return NextResponse.json({ summaries });
  } catch (error) {
    console.error('[summarize] Error:', error);
    const message = error instanceof Error ? error.message : 'Failed to summarize';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
