import { NextRequest } from 'next/server';
import { streamChatCompletion } from '@/lib/openrouter';
import { buildPersonaSystemPrompt, buildHiddenOpinionSeed } from '@/lib/prompts/persona-prompt';
import { getResponseOrder, buildParticipantContext } from '@/lib/simulation/orchestrator';
import { detectAgreementCascade, generateBehavioralNudge } from '@/lib/simulation/group-dynamics';
import { EventSourceParserStream } from 'eventsource-parser/stream';
import type { Persona } from '@/types/persona';
import type { Message } from '@/types/session';
import type { UploadedMaterial } from '@/types/materials';

interface ChatRequest {
  moderatorMessage: string;
  participants: Persona[];
  conversationHistory: Message[];
  modelId: string;
  temperature?: number;
  topic: string;
  materials?: UploadedMaterial[];
}

function getParticipantTemperature(persona: Persona, baseTemp?: number): number {
  const base = baseTemp ?? 0.75;
  // Vary temperature based on personality: high openness/extraversion → slightly higher temp
  const opennessFactor = (persona.personality.openness - 5) * 0.02;
  const extraversionFactor = (persona.personality.extraversion - 5) * 0.015;
  const temp = base + opennessFactor + extraversionFactor;
  return Math.max(0.3, Math.min(1.0, parseFloat(temp.toFixed(2))));
}

export async function POST(req: NextRequest) {
  const apiKey = req.headers.get('x-openrouter-key');
  if (!apiKey) {
    return new Response(JSON.stringify({ error: 'API key required' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const body: ChatRequest = await req.json();
  const { moderatorMessage, participants, conversationHistory, modelId, temperature, topic, materials } = body;

  // Split materials into text (for system prompt) and images (for multi-modal messages)
  const textMaterials = materials?.filter((m) => m.fileType !== 'image') ?? [];
  const imageMaterials = materials?.filter((m) => m.fileType === 'image') ?? [];

  const orderedParticipants = getResponseOrder(participants);
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const roundMessages: Message[] = [];

      try {
        for (const participant of orderedParticipants) {
          // Signal participant start
          controller.enqueue(encoder.encode(
            `data: ${JSON.stringify({
              type: 'participant-start',
              participantId: participant.id,
              participantName: participant.name,
            })}\n\n`,
          ));

          // Build system prompt with behavioral nudges
          const cascade = detectAgreementCascade(roundMessages);
          const nudge = generateBehavioralNudge(participant, cascade, roundMessages);
          const basePrompt = buildPersonaSystemPrompt(participant, topic, textMaterials.length > 0 ? textMaterials : undefined);
          const opinionSeed = buildHiddenOpinionSeed(participant, topic);
          const systemPrompt = basePrompt + opinionSeed + (nudge ? `\n\n${nudge}` : '');

          // Build context with conversation history + current round + optional images
          const messages = buildParticipantContext(
            systemPrompt,
            conversationHistory,
            moderatorMessage,
            roundMessages,
            30,
            imageMaterials.length > 0 ? imageMaterials : undefined,
          );

          // Stream response from OpenRouter — per-participant temperature variation
          const participantTemp = getParticipantTemperature(participant, temperature);
          const responseStream = await streamChatCompletion(apiKey, {
            model: modelId,
            messages,
            temperature: participantTemp,
            maxTokens: 300,
          });

          let fullResponse = '';

          // Parse the SSE stream from OpenRouter
          const parser = responseStream.pipeThrough(new TextDecoderStream() as unknown as TransformStream<Uint8Array, string>).pipeThrough(new EventSourceParserStream());
          const reader = parser.getReader();

          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            if (value.data === '[DONE]') break;

            try {
              const chunk = JSON.parse(value.data);
              const content = chunk.choices?.[0]?.delta?.content;
              if (content) {
                fullResponse += content;
                controller.enqueue(encoder.encode(
                  `data: ${JSON.stringify({
                    type: 'content',
                    participantId: participant.id,
                    content,
                  })}\n\n`,
                ));
              }
            } catch {
              // Skip malformed chunks
            }
          }

          // Add to round messages for next participant's context
          roundMessages.push({
            id: '',
            sessionId: '',
            role: 'participant',
            participantId: participant.id,
            participantName: participant.name,
            content: fullResponse,
            timestamp: new Date().toISOString(),
          });

          controller.enqueue(encoder.encode(
            `data: ${JSON.stringify({
              type: 'participant-end',
              participantId: participant.id,
            })}\n\n`,
          ));
        }

        controller.enqueue(encoder.encode('data: {"type":"done"}\n\n'));
      } catch (error) {
        controller.enqueue(encoder.encode(
          `data: ${JSON.stringify({
            type: 'error',
            message: error instanceof Error ? error.message : 'Unknown error',
          })}\n\n`,
        ));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    },
  });
}
