# Massive Focus — AI Focus Group Simulation Platform

## Context
Build a web application that uses AI to simulate realistic focus groups. Users can test products, ideas, concepts, or messaging against AI-generated participant personas. The platform is grounded in established qualitative research methodology (Krueger taxonomy, OCEAN personality model, thematic analysis) to produce results that mirror real focus group outcomes.

Two distinct modes map to traditional research formats:
- **Live Mode** = synchronous moderated discussion (6-8 AI personas, real-time, user moderates)
- **Async Mode** = online bulletin board / OBB (15-20 AI personas respond independently to prompts, optional peer interaction)

OpenRouter provides multi-model access (Claude, GPT, Gemini, etc.). User brings their own API key.

## Tech Stack
- **Framework:** Next.js 14+ (App Router, TypeScript)
- **Styling:** Tailwind CSS
- **State:** Zustand (selective subscriptions for streaming performance)
- **AI:** OpenRouter API (user-provided key, stored client-side)
- **Storage:** localStorage for MVP (structured for future DB migration)
- **Packages:** `zustand`, `nanoid`, `eventsource-parser`

---

## Implementation Plan

### Phase 1: Project Foundation ✅
1. ✅ **Scaffold Next.js project** — `create-next-app` with TypeScript, Tailwind, App Router, `src/` dir
2. ✅ **Install dependencies** — `zustand`, `nanoid`, `eventsource-parser`
3. ✅ **Create `.env.example`** and `future_todos.md`
4. ✅ **Define TypeScript types** in `src/types/`:

   **`persona.ts`** — Rich multi-dimensional profiles based on the research:
   ```
   Persona {
     id, name, avatarSeed
     demographics: {
       age, gender, ethnicity, income, education,
       occupation, location (urban/suburban/rural + region),
       familyStatus, employmentStatus
     }
     personality: {  // OCEAN Big Five (1-10 scales)
       openness, conscientiousness, extraversion,
       agreeableness, neuroticism
     }
     psychographics: {
       coreValues: string[]        // e.g. ["environmentalism", "family-first"]
       lifestyle: string           // e.g. "fitness enthusiast, urban professional"
       interests: string[]
       mediaConsumption: string[]  // where they get info
     }
     behavioral: {
       brandLoyalty: 'loyal' | 'switcher' | 'deal-hunter'
       techAdoption: 'innovator' | 'early-adopter' | 'early-majority' | 'late-majority' | 'laggard'
       purchaseBehavior: string
       categoryExperience: 'novice' | 'moderate' | 'experienced' | 'expert'
       decisionRole: 'primary' | 'influencer' | 'purchaser' | 'end-user'
     }
     conversationalStyle: {
       verbosity: number           // 1-10 (terse ↔ verbose)
       assertiveness: number       // 1-10 (passive ↔ dominant)
       analyticalVsEmotional: number // 1-10 (emotional ↔ analytical)
       conformity: number          // 1-10 (independent ↔ follower)
       skepticism: number          // 1-10 (trusting ↔ contrarian)
     }
     background: string            // 2-3 sentence backstory
     isPreset: boolean
   }
   ```

   **`persona-constraints.ts`** — Constraint system for dynamic generation:
   ```
   PersonaConstraints {
     ageRange?: { min, max }
     genders?: string[]
     locations?: string[]             // "east coast", "rural midwest", etc.
     occupations?: string[]           // specific jobs or broad categories
     incomeRange?: { min, max }
     education?: string[]
     familyStatus?: string[]          // "stay at home moms", "single", etc.
     interests?: string[]             // "loves cooking", "plays mobile games"
     customRequirements?: string      // free-text for anything else
     personalityConstraints?: Partial<{ [key in OceanTrait]: { min, max } }>
   }
   ```

   **`session.ts`** — Two distinct session types:
   ```
   SessionMode = 'live' | 'async'

   LiveSessionConfig {
     mode: 'live'
     topic, description
     objectives: string[]
     participantCount: 6-8 (default 6)
     personas: Persona[]
     modelId: string
     temperature: number
     sessionStructure: {           // Krueger funnel structure
       warmUpQuestions: string[]
       transitionQuestions: string[]
       keyQuestions: string[]
       closingQuestions: string[]
     }
   }

   AsyncSessionConfig {
     mode: 'async'
     topic, description
     objectives: string[]
     participantCount: 15-20 (default 15)
     personas: Persona[]
     modelId: string
     promptSets: PromptSet[]       // 3-5 sets of prompts
     allowPeerInteraction: boolean  // whether personas see/react to each other
   }

   PromptSet {
     id: string
     title: string
     prompts: AsyncPrompt[]
   }

   AsyncPrompt {
     id: string
     type: 'open-discussion' | 'private-response' | 'stimulus-evaluation' |
           'rating-scale' | 'ranking' | 'word-association'
     question: string
     stimulus?: string             // product description, ad copy, etc.
     ratingScale?: { min, max, labels }
     rankingItems?: string[]
   }

   Message {
     id, sessionId
     role: 'moderator' | 'participant' | 'system'
     participantId?, participantName?
     content: string
     timestamp: string
     referencedMessageId?: string
     sentiment?: 'positive' | 'negative' | 'neutral' | 'mixed'
     isStreaming?: boolean
   }
   ```

   **`report.ts`** — Structured per research methodology:
   ```
   Report {
     id, sessionId
     executiveSummary: string
     methodology: string           // group composition, structure, model used
     participantProfile: string    // demographic/psychographic summary
     themes: Theme[]
     segmentComparisons: SegmentComparison[]
     consensusDivergenceMap: ConsensusItem[]
     sentimentAnalysis: SentimentBreakdown
     recommendations: string[]
     generatedAt, modelUsed
   }

   Theme {
     title, description
     supportingQuotes: { participantName, quote, sentiment }[]
     frequency: number             // how many participants mentioned it
     extensiveness: number         // breadth across participants
     intensity: 'strong' | 'moderate' | 'mild'
     prevalence: 'unanimous' | 'majority' | 'split' | 'minority'
   }

   SegmentComparison {
     segmentName: string           // e.g. "Parents vs Non-Parents"
     dimension: string
     findings: string
   }

   ConsensusItem {
     topic: string
     consensusLevel: 'consensus' | 'majority' | 'split' | 'no-consensus'
     positions: { position: string, supporters: string[] }[]
   }
   ```

   **`openrouter.ts`** — API types for OpenRouter

### Phase 2: OpenRouter Integration & Prompt Engine ✅
5. ✅ **Build OpenRouter client** (`src/lib/openrouter.ts`)
   - `chatCompletion()` — non-streaming
   - `streamChatCompletion()` — returns ReadableStream
   - `listModels()` — fetches and caches available models
   - Curated recommended models list with tier labels (premium/budget)

6. ✅ **Build persona prompt system** (`src/lib/prompts/persona-prompt.ts`) — THE critical file
   - Converts the full multi-dimensional `Persona` into a detailed system prompt
   - Must include: demographics, OCEAN traits mapped to behavior, values, lifestyle, conversational style
   - Must include behavioral rules: stay in character, keep responses concise (2-4 sentences for live), reference other participants, express genuine opinions including negative ones
   - Must counter the sycophancy problem: explicitly instruct low-agreeableness and high-skepticism personas to push back, express indifference, or give negative reactions
   - Generate a "hidden opinion seed" per persona per topic to prevent convergent responses

7. ✅ **Build moderator prompt system** (`src/lib/prompts/moderator-prompt.ts`)
   - For live mode: optional AI moderator assistance (suggesting follow-up probes)
   - For async mode: auto-generates prompts from research objectives following Krueger question taxonomy (opening → introductory → transition → key → ending)
   - Implements strict neutrality — no leading questions, no signaling desired responses

8. ✅ **Build report prompt** (`src/lib/prompts/report-prompt.ts`)
   - Instructs AI to perform thematic analysis: open coding → axial coding → theme development
   - Requires analysis on 7 dimensions: frequency, extensiveness, intensity, specificity, consensus/dissent, internal consistency, big ideas
   - Outputs structured JSON matching `Report` type

9. ✅ **Build dynamic persona generator** (`src/lib/persona-generator.ts`) — replaces static presets
   - `generatePersonas(constraints, count)` — AI-powered: takes user-defined demographic/psychographic constraints and generates `count` unique, diverse personas that fit within those constraints
   - **Generation approach**: send constraints to OpenRouter with a persona-generation prompt that returns fully populated `Persona` objects as structured JSON
   - **Diversity guarantees within constraints**: the generation prompt explicitly requires variation across OCEAN traits, conversational styles, and specific opinions — even within a narrow demographic, people are different
   - **Screening exclusions**: auto-apply standard exclusions (no market researchers, no industry insiders for the topic under study)
   - **API route**: `POST /api/personas/generate` — takes constraints + count, returns generated personas
   - **Quick-start templates** (constraint templates, not full presets): "General Consumer Panel", "Tech Early Adopters", "Parents 30-45", "Budget-Conscious Shoppers", etc. — pre-fill the constraint form, generate unique personas each time

10. ✅ **Build simulation engine** (`src/lib/simulation/`)
    - `orchestrator.ts`:
      - Response ordering: high-extraversion participants speak first, with controlled randomization to avoid primacy effects across runs
      - Talk-time distribution: high-extraversion contributes more often, high-conscientiousness gives longer/structured responses, high-neuroticism hedges more
      - Turn count: 12-18 turns for live sessions
    - `group-dynamics.ts`:
      - Agreement cascades: when multiple participants agree, subsequent responses influenced by conformity score
      - Disagreement modeling: low-agreeableness / high-openness personas push back on popular opinions
      - Building on ideas: participants reference and extend prior speakers
      - Social desirability bias: model gap between "public" and "private" opinion per persona
    - `conversation-manager.ts`:
      - Sliding context window with summarization
      - Token estimation (4 chars ≈ 1 token)

### Phase 3: Core UI Components ✅
11. ✅ **Build UI primitives** (`src/components/ui/`) — Button, Card, Input, Select, Textarea, Badge, Spinner, Slider, Tabs
12. ✅ **Build layout** (`src/components/layout/`) — Navbar, PageHeader
13. ✅ **Build persona components** (`src/components/persona/`)
    - `PersonaConstraintForm.tsx` — primary interface: define constraints + count → "Generate" → AI creates unique personas
    - `QuickStartTemplates.tsx` — grid of constraint template cards that pre-fill the constraint form
    - `PersonaCard.tsx` — compact display card (name, key demographics, OCEAN bars, conversational style)
    - `PersonaGrid.tsx` — batch display with select/deselect, regenerate individual, "regenerate all"
    - `OceanSliders.tsx` — OCEAN Big Five trait sliders with descriptive labels at each end
14. ✅ **Build session components** (`src/components/session/`)
    - Multi-step wizard built directly into `/sessions/new/page.tsx`
    - `ChatInterface.tsx` — main live chat view (SSE streaming, auto-scroll, color-coded participants)
    - `ChatMessage.tsx` — message bubble with avatar, name, timestamp, sentiment indicator
    - `ChatInput.tsx` — moderator input with suggested follow-up probes
    - `ParticipantPanel.tsx` — sidebar with all participants, OCEAN summary, highlights active speaker
    - `TypingIndicator.tsx` — animated indicator during streaming
    - `SessionCard.tsx` — card for session list display
15. ✅ **Build async session components** — built directly into async page
    - `AsyncSessionView.tsx` — prompt-by-prompt view of all persona responses
    - `PromptSetBuilder.tsx` — create prompt sets with different question types
    - `ResponseCard.tsx` — individual persona response to a prompt
    - `ResponseGrid.tsx` — all responses to a single prompt in a grid/list layout
    - `RatingResults.tsx` — aggregated rating/ranking results visualization
    - `StimulusInput.tsx` — text area for product descriptions, ad copy, etc.

### Phase 4: API Routes & State Management ✅
16. ✅ **`POST /api/chat`** — core streaming endpoint for live mode
    - Orchestrator determines response order based on personality traits
    - Calls OpenRouter sequentially per participant (each sees prior responses in that round)
    - Streams via custom SSE: `participant-start`, `content`, `participant-end`, `done`
17. ✅ **`POST /api/async-respond`** — async mode endpoint
    - Takes a prompt + list of personas
    - Generates individual responses (can be parallel since async personas respond independently unless peer interaction is enabled)
    - If peer interaction enabled: first pass independent, second pass with visibility of others' responses
18. ✅ **`GET /api/models`** — proxy to OpenRouter models, filtered/cached
19. ✅ **`POST /api/personas/generate`** — takes PersonaConstraints + count, calls OpenRouter to generate diverse personas matching constraints, returns fully populated Persona[] as structured JSON
20. ✅ **`POST /api/report/generate`** — generates report from session transcript using thematic analysis prompt
21. ✅ **Session CRUD** — handled via Zustand store + localStorage
22. ✅ **Zustand stores** (`src/stores/`)
    - `session-store.ts` — active session state, messages, streaming status
    - `settings-store.ts` — API key, model preferences, temperature defaults
    - `persona-store.ts` — saved custom personas
23. ✅ **localStorage abstraction** (`src/lib/utils/storage.ts`)

### Phase 5: Pages ✅
24. ✅ **Settings page** (`/settings`) — API key, default model, temperature
25. ✅ **New session page** (`/sessions/new`) — 6-step wizard (mode, topic, participants, structure, model, review)
26. ✅ **Live session page** (`/sessions/[id]`) — ChatInterface + ParticipantPanel + controls
27. ✅ **Async session page** (`/sessions/[id]/async`) — prompt-by-prompt responses with peer reactions
28. ✅ **Report page** (`/sessions/[id]/report`) — themes, sentiment, consensus map, recommendations
29. ✅ **Session list page** (`/sessions`) — history with status badges, mode indicators, filters
30. ✅ **Landing/dashboard** (`/`) — hero section, two mode options, recent sessions

### Phase 6: Report & Analysis ✅
31. ✅ **Report generation pipeline** — API route at `/api/report/generate` + prompt at `src/lib/prompts/report-prompt.ts`
    - For live mode: analyzes the conversation transcript
    - For async mode: analyzes all individual responses + any peer interactions
    - Performs thematic analysis (open coding → axial coding → theme development)
    - Generates: executive summary, methodology, participant profiles, themes with quotes, segment comparisons, consensus/divergence map, sentiment analysis, recommendations
32. ✅ **Report display** — built directly into `/sessions/[sessionId]/report/page.tsx`
    - Executive summary, methodology, participant profile
    - Themes with supporting quotes, intensity & prevalence badges
    - Sentiment analysis with bar visualization
    - Consensus/divergence map
    - Recommendations

### Phase 7: Multi-Group Studies (MVP stretch) ⬜
33. ⬜ **Study concept** — ability to run 3-5 groups per segment with varied composition
34. ⬜ **Cross-group theme aggregation** — identify themes that appear across multiple groups vs. one-off findings
35. ⬜ **Study-level report** — aggregated findings across all groups in a study

### Phase 8: Polish ⬜
36. ⬜ **Error handling** — API key not set → redirect to settings, OpenRouter errors → friendly messages, empty states
37. ⬜ **Loading states** — skeletons, spinners, transitions
38. ⬜ **Responsive design** — desktop + tablet

---

## Key Architecture Decisions

| Decision | Choice | Why |
|----------|--------|-----|
| Persona model | OCEAN Big Five + psychographics + behavioral | Validated personality psychology framework; research shows demographics alone produce stereotypical responses |
| Persona creation | AI-generated from user constraints, not static presets | Users need personas matching specific demographics ("40+ stay-at-home moms who love cooking"); static presets can't cover infinite combinations. AI generates diverse individuals within any constraint set |
| Live mode responses | Sequential, not parallel | Each participant must see prior responses for group dynamics (agreement cascades, building on ideas) |
| Async mode responses | Parallel first pass, sequential second pass (if peer interaction) | Mirrors real bulletin board: independent answers first, then react to peers |
| Session structure | Krueger funnel (warm-up → transition → key → closing) | Established methodology that produces better data than unstructured discussion |
| Sycophancy mitigation | Hidden opinion seeds + explicit contrarian instructions for low-agreeableness personas | Research shows AI personas are overly agreeable; must deliberately model skepticism |
| Report analysis | Thematic analysis with 7 analytical dimensions | Standard qualitative research methodology (frequency, extensiveness, intensity, specificity, consensus/dissent, consistency, big ideas) |
| State management | Zustand | Selective subscriptions prevent re-renders during streaming |
| API key | User-provided, client-side localStorage | No server-side auth needed for MVP |
| Storage | localStorage | Zero infrastructure; structured types enable future DB migration |

## Critical Files
- `src/lib/persona-generator.ts` — AI-driven persona generation from constraints (core differentiator)
- `src/lib/prompts/persona-prompt.ts` — Persona → system prompt (product quality lives here)
- `src/lib/prompts/moderator-prompt.ts` — Krueger-structured question generation
- `src/lib/simulation/orchestrator.ts` — who speaks when, group dynamics
- `src/lib/simulation/group-dynamics.ts` — agreement cascades, conformity, social desirability
- `src/app/api/chat/route.ts` — streaming SSE orchestration for live mode
- `src/app/api/async-respond/route.ts` — async response generation
- `src/lib/report/generator.ts` — thematic analysis pipeline
- `src/components/session/ChatInterface.tsx` — primary live mode UI

## Folder Structure
```
massive-focus/
├── .env.example
├── future_todos.md
├── focus-group-research.md          (existing)
├── plan.md                          (this file)
├── next.config.ts
├── tailwind.config.ts
├── package.json
└── src/
    ├── app/
    │   ├── layout.tsx, page.tsx, globals.css
    │   ├── settings/page.tsx
    │   ├── sessions/
    │   │   ├── page.tsx              (session list)
    │   │   ├── new/page.tsx          (creation wizard)
    │   │   └── [sessionId]/
    │   │       ├── page.tsx          (live session view)
    │   │       ├── async/page.tsx    (async session view)
    │   │       └── report/page.tsx   (report view)
    │   └── api/
    │       ├── chat/route.ts         (live mode streaming)
    │       ├── async-respond/route.ts (async mode responses)
    │       ├── personas/generate/route.ts (AI persona generation)
    │       ├── models/route.ts
    │       ├── report/generate/route.ts
    │       └── sessions/route.ts
    ├── components/
    │   ├── ui/           (Button, Card, Input, Select, Slider, Tabs, etc.)
    │   ├── layout/       (Navbar, Sidebar, PageHeader)
    │   ├── session/      (ChatInterface, SessionSetup, ChatMessage, etc.)
    │   ├── async/        (AsyncSessionView, PromptSetBuilder, ResponseCard, etc.)
    │   ├── persona/      (PersonaConstraintForm, PersonaGrid, PersonaCard, etc.)
    │   └── report/       (ReportView, ThemeCard, ConsensusMap, etc.)
    ├── lib/
    │   ├── openrouter.ts
    │   ├── persona-generator.ts  (dynamic AI persona generation from constraints)
    │   ├── prompts/      (persona-prompt, moderator-prompt, report-prompt, generation-prompt)
    │   ├── simulation/   (orchestrator, group-dynamics, conversation-manager)
    │   ├── report/       (generator, analyzer)
    │   └── utils/        (storage, id, date)
    ├── stores/           (session-store, settings-store, persona-store)
    └── types/            (persona, persona-constraints, session, report, openrouter)
```

## Verification Plan
1. **Settings flow:** Enter OpenRouter API key → saves and persists across refresh
2. **Model loading:** Available models load from OpenRouter via settings
3. **Dynamic persona generation:** Define constraints ("20-25 year old males, east coast, walk to work") → generate 6 personas → verify they are diverse within constraints (varied OCEAN, different occupations, different communication styles) → edit one persona manually → regenerate another
4. **Quick-start templates:** Select "General Consumer Panel" template → verify constraint form pre-fills → generate → verify diverse output
5. **Live session creation:** Walk through wizard → topic, objectives, generate personas from constraints, choose model → launch
6. **Live session dynamics:** Send a moderator question → participants respond sequentially with streaming → verify they reference each other, express varied opinions (including negative), and contrarian personas push back
7. **Session structure:** Verify funnel flow: warm-up → transition → key questions → wrap-up
8. **Async session:** Create async session → define prompt sets with mixed question types → personas respond independently → enable peer interaction → verify second-pass reactions
9. **Report generation:** From completed session → generate report → verify: executive summary, themes with quotes, sentiment, consensus/divergence map, segment comparisons, recommendations
10. **Session persistence:** End session → find in history → click to review full transcript
11. **Sycophancy check:** Run a session about a mediocre product → verify that at least some personas express skepticism, indifference, or negative opinions rather than uniform positivity
