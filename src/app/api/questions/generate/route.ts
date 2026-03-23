import { NextRequest, NextResponse } from 'next/server';
import { chatCompletion } from '@/lib/openrouter';

interface GenerateQuestionsRequest {
  topic: string;
  description?: string;
  objectives: string[];
  modelId: string;
}

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-openrouter-key');
  if (!apiKey) {
    return NextResponse.json({ error: 'API key required' }, { status: 401 });
  }

  try {
    const body: GenerateQuestionsRequest = await req.json();
    const { topic, description, objectives, modelId } = body;

    if (!topic) {
      return NextResponse.json({ error: 'Topic is required' }, { status: 400 });
    }

    const objectivesList = objectives?.filter(Boolean) ?? [];

    const prompt = `You are an expert focus group moderator and qualitative researcher. Create a structured discussion guide for a focus group study.

RESEARCH TOPIC: ${topic}
${description ? `DESCRIPTION: ${description}` : ''}
${objectivesList.length ? `RESEARCH OBJECTIVES:\n${objectivesList.map((o, i) => `${i + 1}. ${o}`).join('\n')}` : ''}

Create discussion questions following the Krueger funnel approach:

1. **Warm-Up Questions** (1-2 questions): Easy, non-threatening opening questions to help participants feel comfortable and start thinking about the topic. These should be broad and personal — NOT about the topic directly.

2. **Transition Questions** (2-3 questions): Bridge questions that move from general experiences to the specific topic. Help participants start connecting their everyday experiences to the research focus.

3. **Key Questions** (3-5 questions): The core research questions that directly address the objectives. These should be open-ended, probing, and designed to generate rich discussion. Each research objective should be addressed by at least one question.

4. **Closing Questions** (1-2 questions): Wrap-up questions that give participants a chance to share final thoughts, add anything missed, and reflect on what was most important.

Guidelines:
- Questions should be open-ended (never yes/no)
- Use natural, conversational language — as if a skilled moderator is speaking
- Avoid leading or loaded questions
- Each question should focus on one idea at a time
- Questions should flow logically from one to the next
- Key questions should be specific enough to yield actionable insights
- Do NOT use generic templates like "What are your thoughts on: X" — instead, craft thoughtful, context-specific questions
- Vary your question stems (avoid starting every question the same way)

Respond ONLY with valid JSON in this format:
{
  "warmUpQuestions": ["question1", "question2"],
  "transitionQuestions": ["question1", "question2"],
  "keyQuestions": ["question1", "question2", "question3"],
  "closingQuestions": ["question1", "question2"]
}`;

    const content = await chatCompletion(apiKey, {
      model: modelId,
      messages: [
        { role: 'system', content: 'You are an expert qualitative researcher and focus group moderator. Always respond with valid JSON only.' },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      maxTokens: 2000,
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
    console.error('[questions/generate] Error:', error);
    const message = error instanceof Error ? error.message : 'Failed to generate questions';
    return NextResponse.json(
      { error: message },
      { status: 500 },
    );
  }
}
