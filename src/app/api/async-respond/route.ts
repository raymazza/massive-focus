import { NextRequest, NextResponse } from 'next/server';
import { chatCompletion } from '@/lib/openrouter';
import { buildPersonaSystemPrompt, buildHiddenOpinionSeed } from '@/lib/prompts/persona-prompt';
import type { Persona } from '@/types/persona';
import type { AsyncPrompt, AsyncResponse } from '@/types/session';

interface AsyncRespondRequest {
  prompt: AsyncPrompt;
  participants: Persona[];
  modelId: string;
  temperature?: number;
  topic: string;
  priorResponses?: AsyncResponse[];
}

function getParticipantTemperature(persona: Persona, baseTemp?: number): number {
  const base = baseTemp ?? 0.75;
  const opennessFactor = (persona.personality.openness - 5) * 0.02;
  const extraversionFactor = (persona.personality.extraversion - 5) * 0.015;
  const temp = base + opennessFactor + extraversionFactor;
  return Math.max(0.3, Math.min(1.0, parseFloat(temp.toFixed(2))));
}

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-openrouter-key');
  if (!apiKey) {
    return NextResponse.json({ error: 'API key required' }, { status: 401 });
  }

  try {
    const body: AsyncRespondRequest = await req.json();
    const { prompt, participants, modelId, temperature, topic, priorResponses } = body;

    const responses: Omit<AsyncResponse, 'id' | 'timestamp'>[] = [];

    // Generate responses in parallel (async mode = independent responses)
    const promises = participants.map(async (participant) => {
      const basePrompt = buildPersonaSystemPrompt(participant, topic);
      const opinionSeed = buildHiddenOpinionSeed(participant, topic);
      const systemPrompt = basePrompt + opinionSeed;

      let userContent = '';
      if (prompt.type === 'stimulus-evaluation' && prompt.stimulus) {
        userContent = `[Moderator presents the following for your evaluation]:\n\n"${prompt.stimulus}"\n\n${prompt.question}`;
      } else if (prompt.type === 'rating-scale' && prompt.ratingScale) {
        userContent = `${prompt.question}\n\nPlease rate on a scale of ${prompt.ratingScale.min} (${prompt.ratingScale.labels.low}) to ${prompt.ratingScale.max} (${prompt.ratingScale.labels.high}). Provide your numerical rating AND explain your reasoning.`;
      } else if (prompt.type === 'ranking' && prompt.rankingItems) {
        userContent = `${prompt.question}\n\nItems to rank:\n${prompt.rankingItems.map((item, i) => `${i + 1}. ${item}`).join('\n')}\n\nProvide your ranking order and explain your reasoning.`;
      } else if (prompt.type === 'word-association') {
        userContent = `${prompt.question}\n\nList 3-5 words or short phrases that come to mind, then briefly explain why each comes to mind for you.`;
      } else {
        userContent = prompt.question;
      }

      // If peer interaction is enabled and there are prior responses, include them
      if (priorResponses?.length) {
        userContent += '\n\n[Other participants have shared the following responses]:\n';
        for (const pr of priorResponses) {
          userContent += `\n${pr.participantName}: "${pr.content}"`;
        }
        userContent += '\n\nFeel free to respond to, agree with, or disagree with their views.';
      }

      const messages: { role: 'system' | 'user'; content: string }[] = [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userContent },
      ];

      const participantTemp = getParticipantTemperature(participant, temperature);
      const content = await chatCompletion(apiKey, {
        model: modelId,
        messages,
        temperature: participantTemp,
        maxTokens: prompt.type === 'word-association' ? 200 : 400,
      });

      // Extract rating value if applicable
      let ratingValue: number | undefined;
      if (prompt.type === 'rating-scale' && prompt.ratingScale) {
        const match = content.match(/\b(\d+)\b/);
        if (match) {
          const val = parseInt(match[1]);
          if (val >= prompt.ratingScale.min && val <= prompt.ratingScale.max) {
            ratingValue = val;
          }
        }
      }

      return {
        sessionId: '',
        promptSetId: '',
        promptId: prompt.id,
        participantId: participant.id,
        participantName: participant.name,
        content,
        ratingValue,
        isPeerReaction: !!priorResponses?.length,
      };
    });

    const results = await Promise.all(promises);
    responses.push(...results);

    return NextResponse.json({ responses });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to generate responses' },
      { status: 500 },
    );
  }
}
