import { NextRequest, NextResponse } from 'next/server';
import { chatCompletion } from '@/lib/openrouter';

interface AnalyzeRequest {
  materialTexts: { fileName: string; content: string }[];
  modelId: string;
}

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-openrouter-key');
  if (!apiKey) {
    return NextResponse.json({ error: 'API key required' }, { status: 401 });
  }

  try {
    const body: AnalyzeRequest = await req.json();
    const { materialTexts, modelId } = body;

    if (!materialTexts?.length) {
      return NextResponse.json({ error: 'No materials provided' }, { status: 400 });
    }

    // Build a combined document summary for the LLM
    const documentSections = materialTexts.map((m) => {
      // Limit each document to ~6k chars to stay within context
      const content = m.content.length > 6000
        ? m.content.slice(0, 6000) + '\n[... truncated ...]'
        : m.content;
      return `--- ${m.fileName} ---\n${content}`;
    }).join('\n\n');

    const prompt = `You are a market research assistant. The user has uploaded documents for a focus group study. Analyze the documents and extract the following information if it can be determined from the content.

UPLOADED DOCUMENTS:
${documentSections}

Based on these documents, respond with a JSON object containing:
1. "topic" - A concise topic title for what is being researched or tested (e.g., "New mobile banking app redesign", "Plant-based protein snack for fitness enthusiasts"). If the documents don't clearly indicate a specific topic, set this to an empty string.
2. "description" - A 2-4 sentence description summarizing what is being tested, explored, or researched, drawn from the document content. Include key details about the product, concept, or idea. If unclear, set this to an empty string.
3. "objectives" - An array of 2-5 specific research objectives or questions that the focus group should explore, based on what the documents discuss or imply. Focus on what the researcher likely wants to learn. If the documents don't suggest clear objectives, return an empty array.

Important:
- Only include information that is clearly present or strongly implied in the documents.
- Keep the topic short and descriptive (under 80 characters).
- Make objectives specific and actionable, not generic.
- If a field cannot be determined, use empty string or empty array — do NOT make things up.

Respond ONLY with valid JSON, no other text.`;

    const content = await chatCompletion(apiKey, {
      model: modelId,
      messages: [
        { role: 'system', content: 'You are a market research assistant. Always respond with valid JSON only.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.5,
      maxTokens: 1500,
      jsonMode: true,
    });

    if (!content) {
      throw new Error('No response from model');
    }

    // Strip markdown code fences if the model wraps its JSON
    let cleaned = content.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
    }

    const result = JSON.parse(cleaned);
    return NextResponse.json(result);
  } catch (error) {
    console.error('[materials/analyze] Error:', error);
    const message = error instanceof Error ? error.message : 'Failed to analyze materials';
    return NextResponse.json(
      { error: message },
      { status: 500 },
    );
  }
}
