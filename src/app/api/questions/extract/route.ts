import { NextRequest, NextResponse } from 'next/server';
import { chatCompletion } from '@/lib/openrouter';

interface ExtractRequest {
  documentText: string;
  topic: string;
  objectives: string[];
  modelId: string;
}

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-openrouter-key');
  if (!apiKey) {
    return NextResponse.json({ error: 'API key required' }, { status: 401 });
  }

  try {
    const body: ExtractRequest = await req.json();
    const { documentText, topic, objectives, modelId } = body;

    const prompt = `You are a focus group research expert. Extract and organize discussion questions from the following document.

RESEARCH TOPIC: ${topic}
${objectives.length ? `RESEARCH OBJECTIVES:\n${objectives.map((o, i) => `${i + 1}. ${o}`).join('\n')}` : ''}

DOCUMENT CONTENT:
${documentText.slice(0, 30000)}

INSTRUCTIONS:
1. Extract all questions or question-like statements from the document.
2. If the document contains topic outlines, talking points, or discussion prompts (not phrased as questions), rephrase them as open-ended focus group questions.
3. Categorize each question into the Krueger funnel structure:
   - warmUpQuestions: Easy icebreaker questions for rapport building (1-2 questions)
   - transitionQuestions: Bridge from general topic to specific research areas (2-3 questions)
   - keyQuestions: Core research questions targeting objectives (3-8 questions)
   - closingQuestions: Wrap-up, final thoughts, anything missed (1-2 questions)
4. Ensure all questions are open-ended (not yes/no) and suitable for a group discussion.
5. If the document has fewer questions than needed, generate appropriate ones based on the topic and document content.

Return ONLY valid JSON in this exact format:
{
  "warmUpQuestions": ["..."],
  "transitionQuestions": ["..."],
  "keyQuestions": ["..."],
  "closingQuestions": ["..."]
}`;

    const content = await chatCompletion(apiKey, {
      model: modelId,
      messages: [
        {
          role: 'system',
          content: 'You are a focus group research expert. Respond with valid JSON only.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.5,
      maxTokens: 2000,
      jsonMode: true,
    });

    // Strip markdown code fences
    let cleaned = content.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
    }

    const questions = JSON.parse(cleaned);

    return NextResponse.json({ questions });
  } catch (error) {
    console.error('Question extraction error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to extract questions' },
      { status: 500 },
    );
  }
}
