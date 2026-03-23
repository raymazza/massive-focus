# Future TODOs

## Deployment
- [ ] Deploy to Vercel (likely target)
- [ ] Set up custom domain
- [ ] Configure environment variables in production

## Authentication & Multi-User
- [ ] Add NextAuth.js or Clerk for user authentication
- [ ] Per-user session storage
- [ ] Team/organization support

## Database Migration
- [ ] Migrate from localStorage to PostgreSQL (Neon or Supabase)
- [ ] Prisma ORM setup
- [ ] Session sharing via URLs

## Enhanced AI Features
- [ ] Multi-model sessions (different participants use different models)
- [ ] Persona "memory" across sessions (returning focus group members)
- [ ] "Devil's advocate" mode — one participant always pushes back
- [ ] Concept testing with image/mockup upload (vision models)
- [ ] A/B testing mode — run same session with two different stimuli
- [ ] Competitive analysis mode — simulate reactions to competitor products

## Report Enhancements
- [ ] PDF export for reports
- [ ] Comparative reports (compare results across sessions)
- [ ] Chart.js or D3 visualizations
- [ ] Word cloud generation
- [ ] Exportable quotes for marketing use

## UX Improvements
- [ ] Mobile responsive design (full)
- [ ] Dark mode toggle
- [ ] Keyboard shortcuts for moderator
- [ ] Session templates (save and reuse session configs)
- [ ] Real-time participant "body language" indicators
- [ ] Drag-and-drop persona reordering

## Infrastructure
- [ ] Rate limiting on API routes
- [ ] Usage tracking and cost estimation per session
- [ ] WebSocket upgrade for real-time features
- [ ] Background job queue for report generation (BullMQ or Inngest)
- [ ] Analytics / telemetry (PostHog)

## Business
- [ ] Pricing tiers
- [ ] Stripe integration
- [ ] Usage-based billing tied to OpenRouter spend
- [ ] Marketing landing page
