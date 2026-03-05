import { NextRequest, NextResponse } from 'next/server';
import { chatCompletion } from '@/lib/openrouter';
import { buildReportAnalysisPrompt } from '@/lib/prompts/report-prompt';
import type { Session, Message, AsyncResponse } from '@/types/session';
import type { Persona } from '@/types/persona';
import type { Report } from '@/types/report';
import { generateId } from '@/lib/utils/id';
import { nowISO } from '@/lib/utils/date';

interface ReportRequest {
  session: Session;
  modelId: string;
}

function formatTranscript(messages: Message[]): string {
  return messages
    .filter((m) => m.role !== 'system')
    .map((m) => {
      if (m.role === 'moderator') return `[Moderator]: ${m.content}`;
      return `[${m.participantName}]: ${m.content}`;
    })
    .join('\n\n');
}

function formatAsyncResponses(responses: AsyncResponse[]): string {
  const byPrompt: Record<string, AsyncResponse[]> = {};
  for (const r of responses) {
    const key = r.promptId;
    if (!byPrompt[key]) byPrompt[key] = [];
    byPrompt[key].push(r);
  }

  const parts: string[] = [];
  for (const [promptId, resps] of Object.entries(byPrompt)) {
    parts.push(`\n--- Prompt: ${promptId} ---`);
    for (const r of resps) {
      parts.push(`[${r.participantName}]${r.isPeerReaction ? ' (peer reaction)' : ''}: ${r.content}`);
      if (r.ratingValue !== undefined) {
        parts.push(`  Rating: ${r.ratingValue}`);
      }
    }
  }

  return parts.join('\n');
}

function formatParticipantSummaries(personas: Persona[]): string {
  return personas.map((p) =>
    `- ${p.name}: ${p.demographics.age}yo ${p.demographics.gender}, ${p.demographics.occupation}, ${p.demographics.locationType} ${p.demographics.location}. ` +
    `OCEAN: O${p.personality.openness}/C${p.personality.conscientiousness}/E${p.personality.extraversion}/A${p.personality.agreeableness}/N${p.personality.neuroticism}. ` +
    `${p.background}`,
  ).join('\n');
}

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-openrouter-key');
  if (!apiKey) {
    return NextResponse.json({ error: 'API key required' }, { status: 401 });
  }

  try {
    const body: ReportRequest = await req.json();
    const { session, modelId } = body;

    const { config } = session;
    const transcript = config.mode === 'live'
      ? formatTranscript(session.messages)
      : formatAsyncResponses(session.asyncResponses || []);

    const participantSummaries = formatParticipantSummaries(config.personas);

    const prompt = buildReportAnalysisPrompt(
      config.topic,
      transcript,
      participantSummaries,
      config.mode,
    );

    const response = await chatCompletion(apiKey, {
      model: modelId,
      messages: [
        {
          role: 'system',
          content: 'You are an expert qualitative researcher. Analyze focus group data and produce structured reports. Always respond with valid JSON.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.5,
      maxTokens: 4000,
      jsonMode: true,
    });

    // Strip markdown code fences if the model wraps its JSON in ```json ... ```
    let cleaned = response.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned.replace(/^```(?:json)?\s*\n?/, '').replace(/\n?```\s*$/, '');
    }

    const reportData = JSON.parse(cleaned);

    const report: Report = {
      id: generateId(),
      sessionId: session.id,
      executiveSummary: reportData.executiveSummary || '',
      methodology: reportData.methodology || '',
      participantProfile: reportData.participantProfile || '',
      themes: (reportData.themes || []).map((t: Record<string, unknown>, i: number) => ({
        id: `theme-${i + 1}`,
        ...t,
      })),
      segmentComparisons: reportData.segmentComparisons || [],
      consensusDivergenceMap: reportData.consensusDivergenceMap || [],
      sentimentAnalysis: reportData.sentimentAnalysis || {
        overall: 'neutral',
        positivePercent: 33,
        negativePercent: 33,
        neutralPercent: 34,
        byParticipant: [],
      },
      recommendations: reportData.recommendations || [],
      generatedAt: nowISO(),
      modelUsed: modelId,
    };

    return NextResponse.json({ report });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate report' },
      { status: 500 },
    );
  }
}
