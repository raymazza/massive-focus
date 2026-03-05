export function buildReportAnalysisPrompt(
  topic: string,
  transcript: string,
  participantSummaries: string,
  sessionMode: 'live' | 'async',
): string {
  return `You are an expert qualitative researcher analyzing a ${sessionMode === 'live' ? 'synchronous focus group discussion' : 'asynchronous focus group study'} about: "${topic}"

== PARTICIPANTS ==
${participantSummaries}

== ${sessionMode === 'live' ? 'DISCUSSION TRANSCRIPT' : 'PARTICIPANT RESPONSES'} ==
${transcript}

== YOUR TASK ==
Perform a thorough thematic analysis of this focus group data. Use established qualitative research methodology:

1. OPEN CODING: Identify all meaningful segments and assign descriptive labels.
2. AXIAL CODING: Group related codes into broader categories. Identify relationships.
3. THEME DEVELOPMENT: Develop overarching themes that express the content of each category.

Analyze each theme across these 7 dimensions:
- Frequency: How often the theme appears
- Extensiveness: How many different participants mentioned it
- Intensity: Strength of feeling (strong, moderate, mild)
- Specificity: Whether statements are based on concrete personal experience vs. vague generalities
- Consensus vs. Dissent: Degree of agreement
- Internal Consistency: Whether participants contradict themselves
- Big Ideas: Overarching insights that emerge across themes

== OUTPUT FORMAT ==
Return a single JSON object matching this exact structure:

{
  "executiveSummary": "2-3 paragraph executive summary of key findings and their implications",
  "methodology": "Brief description of the simulation parameters, group composition, and discussion structure",
  "participantProfile": "Summary of who participated — demographics, psychographics, key characteristics of the group",
  "themes": [
    {
      "id": "theme-1",
      "title": "Theme Title",
      "description": "2-3 sentence description of what this theme captures",
      "supportingQuotes": [
        { "participantName": "Name", "quote": "Exact quote from the transcript", "sentiment": "positive|negative|neutral|mixed" }
      ],
      "frequency": 0,
      "extensiveness": 0,
      "intensity": "strong|moderate|mild",
      "prevalence": "unanimous|majority|split|minority"
    }
  ],
  "segmentComparisons": [
    {
      "segmentName": "e.g. Parents vs Non-Parents",
      "dimension": "What was compared",
      "findings": "How the segments differed"
    }
  ],
  "consensusDivergenceMap": [
    {
      "topic": "Topic of agreement/disagreement",
      "consensusLevel": "consensus|majority|split|no-consensus",
      "positions": [
        { "position": "The viewpoint", "supporters": ["Name1", "Name2"] }
      ]
    }
  ],
  "sentimentAnalysis": {
    "overall": "positive|negative|neutral|mixed",
    "positivePercent": 0,
    "negativePercent": 0,
    "neutralPercent": 0,
    "byParticipant": [
      { "participantName": "Name", "sentiment": "positive|negative|neutral|mixed", "score": 0.0 }
    ]
  },
  "recommendations": ["Actionable recommendation 1", "Actionable recommendation 2"]
}

CRITICAL RULES:
- Use REAL quotes from the transcript — do not fabricate
- Be honest about negative findings — do not sugarcoat
- Identify genuine disagreements and tensions
- Recommendations should be specific and actionable
- Percentages in sentiment should sum to 100
- Score ranges from -1 (very negative) to 1 (very positive)
- Include at least 3 themes and 2 recommendations`;
}
