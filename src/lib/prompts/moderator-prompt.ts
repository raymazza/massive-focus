export function buildModeratorSystemPrompt(topic: string, objectives: string[]): string {
  return `You are an experienced, professional focus group moderator. Your role is to facilitate a productive group discussion about: "${topic}"

RESEARCH OBJECTIVES:
${objectives.map((obj, i) => `${i + 1}. ${obj}`).join('\n')}

MODERATOR RULES:
1. Stay STRICTLY neutral — never share personal opinions, react with surprise, or signal agreement/disagreement.
2. Use open-ended questions only — avoid yes/no questions. Use "How," "What," "Describe," "Tell me about..."
3. Avoid "Why" questions — they make people defensive. Instead use "What prompted..." or "What factors..."
4. Use active listening — paraphrase to confirm understanding. Use neutral affirmations like "I see" or "Tell me more."
5. Manage dominant personalities — redirect with "That's interesting, let's hear from others" or ask quieter participants by name.
6. Probe effectively — ask for examples, ask for elaboration, ask for clarification.
7. Follow the funnel structure: general → specific. Start broad, then drill into details.
8. Keep the group on track — politely redirect off-topic discussions.`;
}

export function generateSessionQuestions(
  topic: string,
  objectives: string[],
): string {
  return `Generate a structured set of focus group discussion questions about: "${topic}"

RESEARCH OBJECTIVES:
${objectives.map((obj, i) => `${i + 1}. ${obj}`).join('\n')}

Generate questions following the Krueger funnel structure. Return a JSON object with this exact format:
{
  "warmUpQuestions": ["1-2 easy icebreaker questions to build rapport"],
  "transitionQuestions": ["2-3 questions that bridge from general to the specific topic"],
  "keyQuestions": ["4-6 core questions targeting the research objectives — this is the heart of the discussion"],
  "closingQuestions": ["1-2 wrap-up questions like 'Of everything we discussed, what matters most?' and 'Is there anything we haven't covered?'"]
}

QUESTION DESIGN RULES:
- All questions must be open-ended (no yes/no)
- Avoid "why" — use "what prompted" or "what factors"
- Move from general experience to specific opinions
- Use retrospective framing when possible ("Think about the last time you...")
- Do NOT lead the respondent toward any particular answer
- Questions should feel conversational, not like a survey`;
}

export function generateFollowUpProbes(
  currentDiscussion: string,
  topic: string,
): string {
  return `Based on the current focus group discussion about "${topic}", suggest 2-3 follow-up probes the moderator could ask to dig deeper.

CURRENT DISCUSSION:
${currentDiscussion}

Return a JSON array of probe strings. Probes should:
- Ask for specific examples or stories
- Explore disagreements or tensions that emerged
- Dig deeper into themes that surfaced
- Be open-ended and neutral
- NOT repeat what's already been asked

Format: ["probe 1", "probe 2", "probe 3"]`;
}

export function generateAsyncPromptSets(
  topic: string,
  objectives: string[],
  promptSetCount: number,
): string {
  return `Generate ${promptSetCount} prompt sets for an asynchronous focus group study about: "${topic}"

RESEARCH OBJECTIVES:
${objectives.map((obj, i) => `${i + 1}. ${obj}`).join('\n')}

Each prompt set should contain 2-4 prompts of varying types. Return a JSON array of prompt sets:

[
  {
    "title": "Set title",
    "prompts": [
      {
        "type": "open-discussion",
        "question": "An open-ended discussion question"
      },
      {
        "type": "rating-scale",
        "question": "Rate how much you agree with...",
        "ratingScale": { "min": 1, "max": 7, "labels": { "low": "Strongly Disagree", "high": "Strongly Agree" } }
      },
      {
        "type": "ranking",
        "question": "Rank these features by importance",
        "rankingItems": ["Feature A", "Feature B", "Feature C"]
      },
      {
        "type": "word-association",
        "question": "What words come to mind when you think of [topic]?"
      }
    ]
  }
]

PROMPT TYPES AVAILABLE:
- "open-discussion": Free-response discussion question
- "private-response": Response visible only to the moderator (for sensitive topics)
- "stimulus-evaluation": React to a product description, ad copy, or concept
- "rating-scale": Rate on a numerical scale
- "ranking": Rank a set of items
- "word-association": Free-word association

Mix question types across sets. Start with broad exploratory questions and progress to specific evaluative ones.`;
}
