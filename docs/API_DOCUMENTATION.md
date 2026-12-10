# API Documentation — Darticle (`/api/v1`)

All mutating endpoints (`POST`, `PUT`, `PATCH`, `DELETE`) enforce origin/CSRF protection (`Origin`/`Host` match, `X-Requested-With: DarticleApp`, or `Authorization: Bearer`).

## Health
- `GET /api/health` — Service liveness probe.

## Auth & User Preferences (`/api/v1`)
- `POST /api/v1/auth/register` — Register email/password account + starter universes.
- `POST /api/v1/auth/login` — Authenticate and receive `HttpOnly` cookie + session token.
- `POST /api/v1/auth/guest` — Create one-click guest session with starter universes.
- `POST /api/v1/auth/logout` — Clear session cookie.
- `GET /api/v1/auth/me` — Return active user profile or `{ user: null }`.
- `PUT /api/v1/users/onboarding` *(auth)* — Save interests and initial domain ranks.
- `PUT /api/v1/users/preferences` *(auth)* — Update display name, briefing frequency, language, interests.
- `GET /api/v1/users/activity` *(auth)* — Return private `liked`, `saved`, `recentlyViewed`, `hiddenContent`, `hiddenPeople`.

## KOLs & Profiles
- `GET /api/v1/people` — Filterable directory (`q`, `domain`, `role`, `strategy`, `verification`, `sort`, `limit`).
- `POST /api/v1/people` *(auth)* — Submit an unverified KOL profile (also inserts pending `new_kol` moderation item).
- `GET /api/v1/people/compare?ids=a,b` — Side-by-side KOL metrics & topic stances (up to 4).
- `GET /api/v1/people/:id` — Detailed profile, segmented content (`articles`, `interviews`, `tweets`), verified relationships, beliefs timeline, and scorecard.

## Content Feed & Interactions
- `GET /api/v1/content` — Personalized (`tab=for_you`), `latest`, or `most_liked` feed with domain, type, topic, person, and dateRange filters.
- `POST /api/v1/content/:id/like` *(auth)* — Toggle public like.
- `POST /api/v1/content/:id/save` *(auth)* — Toggle private save (never returns global save count).
- `POST /api/v1/content/:id/view` *(auth)* — Record outbound read history.
- `POST /api/v1/content/:id/feedback` *(auth)* — Set `not_interested`, `hidden`, or `clear`.
- `POST /api/v1/content/hidden/person/:personId` *(auth)* — Hide/unhide a KOL from personal feed.

## My Universe, Collections, Topics, Graph, Briefings & Alerts
- `GET /api/v1/universes`, `POST /api/v1/universes`, `PUT /api/v1/universes/:id`, `POST /api/v1/universes/:id/reorder`, `DELETE /api/v1/universes/:id` *(auth)*.
- `GET /api/v1/collections`, `POST /api/v1/collections` *(auth)*, `POST /api/v1/collections/:id/follow` *(auth)*, `POST /api/v1/collections/:id/clone` *(auth)*.
- `GET /api/v1/topics`, `GET /api/v1/topics/:id`.
- `GET /api/v1/networks?mode=global|personal&domain=...&relationshipType=...`.
- `PUT /api/v1/networks/personal` *(auth)* — Persist private overlay nodes/edges/positions.
- `POST /api/v1/networks/propose-relationship` *(auth)* — Submit moderation-gated global edge proposal.
- `GET /api/v1/organizations`, `GET /api/v1/search?q=...`, `GET /api/v1/briefings?frequency=daily|weekly`.
- `GET /api/v1/alerts`, `POST /api/v1/alerts`, `PATCH /api/v1/alerts/:id`, `DELETE /api/v1/alerts/:id` *(auth)*.

## Admin Panel (`/api/v1/admin`)
- `GET /api/v1/admin/auth/status`, `POST /api/v1/admin/auth/claim`, `POST /api/v1/admin/auth/login`, `POST /api/v1/admin/auth/logout`.
- `GET /api/v1/admin/dashboard` *(admin)*.
- `PATCH /api/v1/admin/people/:id` *(admin)* — Verify/reject KOL or adjust editorial ranks.
- `POST /api/v1/admin/moderation/:id/resolve` *(admin)* — Approve/reject new KOL or relationship proposal.
- `PATCH /api/v1/admin/sources/:id` *(admin)* — Pause/resume source or update poll interval.
- `PUT /api/v1/admin/ranking-configs/:domain` *(admin)* — Tune feed weights.
- `PUT /api/v1/admin/ai-config` *(admin)* — Configure Gemini model, prompt template, and confidence thresholds.
- `POST /api/v1/admin/content/ingest` *(admin)* — Ingest & summarize URL/text via Gemini (`gemini-4-hydrogen`).
- `PATCH /api/v1/admin/content/:id` *(admin)* — Publish/reject or edit summary.
