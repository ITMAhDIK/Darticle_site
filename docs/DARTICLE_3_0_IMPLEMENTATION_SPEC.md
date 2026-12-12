
# Darticle 3.0 — Product & Engineering Implementation Specification

**Status:** Authoritative product direction and implementation requirements  
**Product:** Darticle (دارتیکل)  
**Primary UX language:** Persian (fa-IR), full RTL  
**Current repository baseline:** React 19 + TypeScript + Vite, Express, SQLite via node:sqlite with WAL, server-side Gemini integration  
**Relationship to earlier specifications:** This document supersedes conflicting Darticle 2.1 product assumptions. Existing working architecture, editorial provenance rules, security controls, source attribution, and useful data must be preserved unless an audit demonstrates a concrete reason to change them.

---

## 1. Product mission: a knowledge platform for everyone

Darticle must become useful to people from **any field**, not only finance, AI, startups, or technology. Potential audiences include people interested in science, medicine, education, design, arts, culture, history, sports, law, public policy, entrepreneurship, technology, finance, and subjects not yet anticipated.

The product must not force a visitor to choose one of a fixed set of domains before using the site. The initial experience is person- and group-led:

- A user chooses the people they care about.
- The user organizes those people into personally meaningful groups.
- Darticle discovers and processes relevant public content from those people.
- Darticle presents the content in the user's Home / Analytical Home and, when enabled, Telegram.
- Users can optionally discover useful groups made by the Darticle team and Pro users.

The initial internal domain labels (finance, ai, startups, technology) may remain useful metadata for search, ranking, analysis, and legacy content. They must not define the limits of the product or be imposed as the main onboarding choices. A KOL does not need a domain classification to be added to a user's group.

**Core product model:** People → Groups → Content → Evidence → Relationships → Personalized delivery.

## 2. First-use experience and personal groups

### 2.1 First visit

After registration or first authenticated visit, make the primary next action immediately clear:

**«ساخت گروه شخصی»**

Do not force a domain-selection questionnaire. The user may create a group immediately, explore public groups, or skip and return later. The first screen should be welcoming to someone who has no interest in finance, AI, startups, or technology.

### 2.2 Group creation

A personal group is a user-defined collection of people/KOLs. The group name is required. Description, cover image, tags, and category are optional. Do not require users to classify the group into a predefined domain.

Examples may include «پزشکان موردعلاقه من»، «طراحان محصول»، «تاریخ‌نگاران»، «منتقدان سینما»، «متخصصان امنیت»، or any user-defined subject.

Users must be able to create, rename, reorder, archive/delete, and manage groups. Group membership is independent of a person's global domain metadata. The same canonical KOL may appear in multiple groups without duplicating the person or their content.

### 2.3 Free and Pro quotas

- Free users: at most **3 personal groups**, with at most **10 KOLs in each group**.
- Free users cannot create/use a Darticle Telegram API key.
- Pro limits must be configurable rather than hard-coded throughout the application.
- Pro users can publish/share eligible groups in **«اکسپلور حوزه‌ها»**.
- Only the owner can edit a private group. Publishing must be an explicit opt-in action with a privacy preview.
- Enforce all limits server-side and test boundary conditions. Client-side hiding alone is not entitlement enforcement.

If an existing user has more groups or members than the new Free limits when this specification is deployed, do not silently delete data. Preserve existing records and define a clear grandfathering or upgrade path.

### 2.4 Adding a KOL: name-first, low-friction

The user should only need to type a person's name. Do not require them to provide a biography, profession, domain, social handle, or source URL.

Expected flow:

1. User types a name in the add-person search field.
2. Search canonical Darticle people, aliases, transliterations, Persian/English spellings, and reliable indexed external identities where supported.
3. Show likely matches with enough disambiguation context: profile photo if verified, name, short title or organization if known, and official profile/source links where available.
4. If multiple people share the same name, ask the user to select the intended identity. Never merge two people based only on similar names.
5. If one match is sufficiently certain, allow one-tap selection. Do not falsely claim certainty where ambiguity remains.
6. If no reliable match exists, allow the user to submit only the name. Create a minimal pending person request/profile shell and queue enrichment. The user should not be forced to complete a long form.
7. Once the person is added to a group, automatically create/enable that user's follow relationship with the canonical person.
8. Show clear states such as «در حال آماده‌سازی پروفایل»، «در حال یافتن منابع»، «پروفایل آماده»، or «نیازمند بررسی».

Group membership and following are related but distinct records. A person followed through multiple groups must not be unintentionally unfollowed when removed from just one group. Define and test predictable behavior: remove a membership independently; only remove the global follow when the user explicitly unfollows or no remaining group/follow source requires it.

### 2.5 Search and identity resolution

Use a single canonical person/entity record wherever possible. Identity resolution should normalize whitespace, punctuation, diacritics, Persian/Arabic character variants, transliterations, known aliases, official account IDs, and canonical profile URLs. Use confidence thresholds and human choice for ambiguous cases.

Do not create a duplicate KOL for each user or each group. User-created KOL submissions must resolve to an existing canonical person when possible. Keep the requester/submission/audit relationship without duplicating the global person.

## 3. KOL profile and content pipeline

### 3.1 Immediate profile shell

After the user submits a new KOL name, create or resolve a canonical profile quickly. A minimal profile shell is enough to make the person visible in the user's group immediately. It may initially contain a name, stable ID, status, and fallback initials avatar.

The profile should progressively receive:

- Verified display name and aliases.
- A short, source-backed biography.
- Career and life-path timeline.
- Current and former roles/organizations where documented.
- Profile photo with provenance.
- Official websites and verified public social profiles.
- Relevant articles, tweets/threads, interviews, and podcasts.
- Topics and optional domain metadata.
- Evidence-backed relationships to other people and organizations.

Do not block the user interface while enrichment runs. Do not invent missing fields, career events, relationships, quotes, or images.

### 3.2 Articles, tweets, interviews

The content experience for user-added KOLs must be the same as for existing Darticle KOLs. Use the same canonical content tables, source adapters, summarization/quality gates, and profile feed components.

- Articles: only include work genuinely authored or co-authored by the KOL.
- Tweets/threads: include original posts from the KOL's verified or sufficiently attributed account.
- Interviews/podcasts: include items where the KOL is a substantive guest, host, or participant.
- A third-party mention is not proof of authorship or participation.
- Preserve the original URL, source title, source date, content type, attribution role, and provenance.
- Produce concise Persian summaries appropriate to the subject. Do not force an economic/technology newsroom angle on medicine, art, sports, history, or unrelated topics.
- Preserve the existing source-first, evidence-based, anti-hallucination, and quality-confidence rules.
- Respect API terms, copyright, licensing, paywalls, robots policies, and rate limits. Prefer official APIs, RSS, official sites, and permitted public sources.

### 3.3 One canonical content ingestion for all users

A KOL's content must be collected and processed **once globally**, then shown to every user/group that follows that canonical KOL. Do not redownload, re-summarize, or store duplicate copies for each user or each group.

Use global deduplication keys (source-specific ID, canonical/normalized URL, content fingerprint, and other reliable identity keys), idempotent jobs, and unique database constraints. User feeds should be query projections over the shared content store, filtered by their group membership/follows and preferences.

If the same KOL appears in 10 groups or is followed by 10,000 users, the content pipeline still maintains one canonical content record per underlying source item.

## 4. Home / Analytical Home and Explore Groups

### 4.1 Home / Analytical Home

The Home / Analytical Home module must show the user's personal groups alongside team-prepared and discovered group recommendations. The user must be able to open a group and see its selected/followed KOLs and their latest eligible content.

Make it clear which people are followed. A group is a user organization layer; it is not a claim that the KOL belongs to that user's chosen professional category.

### 4.2 Explore Groups — «اکسپلور حوزه‌ها»

This module is a discovery surface for curated groups, not a mandatory list of fixed global industries.

It may contain:
- Editorial groups prepared by the Darticle team.
- Public groups voluntarily shared by Pro users.
- Appropriate recommendations based on group popularity and user context.

Public group cards should show the group name, short description, creator/editor attribution, KOL count, preview of members, likes, and follow/clone actions.

Pro owners may publish or unpublish their own groups. Private groups must remain private unless explicitly published. Other users may follow a public group for ongoing updates or clone it into a personal editable copy; choose and document semantics clearly.

Sort the default popularity view by **most likes**, with deterministic tie-breakers such as recent activity. Prevent duplicate likes per account, validate ownership, rate-limit suspicious activity, and do not let likes alter global KOL editorial rankings. Include separate tabs/filters for editorial groups, community groups, and recent groups where useful.

Do not expose a fixed domain menu as the only way to discover content. Optional tags/categories can assist discovery without constraining creation.

## 5. User interests and reset control

Create a distinct personalization/interest layer that can learn from browsing/explore behavior and content likes. Keep this layer separate from the user's durable choices and records.

Add a settings action such as **«بازنشانی علایق و پیشنهادها»**. It must reset the system's inferred knowledge of the user's interests and make their recommendations behave as though the system has no prior interest signal from that point onward.

The reset must **not** delete:
- Followed KOLs/entities.
- Personal groups or group membership.
- Public likes themselves.
- Private saves/bookmarks.
- User profile/account information.
- Telegram preferences or active subscriptions.
- Wallet, purchases, referrals, or payment records.

A good implementation is to clear materialized interest profiles/caches and store a personalization_reset_at / generation marker. Ignore pre-reset events when reconstructing current interest scores, while retaining the original likes and user activity. New activity after reset can build a new interest profile. Explain exactly what resets before confirmation and log the reset event without retaining the old inferred profile.

## 6. Telegram delivery product and Darticle API key

### 6.1 Commercial rule

The Telegram/API access price is **449,000 Toman for 30 days** (equivalent to 4,490,000 Rial if all financial amounts are stored in Rial). The price and duration must be centralized in configuration/product tables, not scattered as literals.

A Free account must not receive a Telegram API key. Enforce the entitlement server-side. Model the Telegram delivery subscription as an explicit paid entitlement and keep it distinct from a Pro plan unless the product owner deliberately changes this policy.

### 6.2 Key lifecycle

After an eligible signed-in user completes a verified payment:

1. Create or renew a 30-day Telegram delivery entitlement.
2. Generate a cryptographically random, high-entropy Darticle API credential.
3. Display the raw key only once.
4. Store only a secure hash (and a non-secret prefix/key ID for lookup) in the database.
5. Support revoke, rotate, expiry, and last-used metadata.
6. Never store a Telegram BotFather token as a user API key; never expose server secrets to the browser.
7. Rate-limit key authentication and scope it only to the intended Darticle Telegram linking/delivery functions.

The user sends the Darticle API key to **@Darticle_ir_BOT** in a private chat. The bot validates it server-side, binds the Telegram chat/user ID to the Darticle account, and acknowledges the connection. Avoid logging or echoing raw keys. Delete the key message where Telegram permissions/API behavior allow; never rely on deletion as the only protection. The user must be able to revoke the connection and rotate the key from the website.

Provide clear commands such as /start, /help, /status, /groups, /pause, and /disconnect, with safe behavior for unknown users. A key must not grant general access to the full Darticle API.

### 6.3 Lowest-cost architecture

Prefer **website-to-bot delivery**, not an LLM agent repeatedly sending content or polling the website on behalf of each user:

- Darticle's existing global ingestion workers collect and process content once.
- The database stores the canonical Persian summaries and source links.
- A scheduler selects eligible users based on active entitlements, followed KOLs/groups, content type preferences, timezone, delivery windows, and quiet hours.
- A server-side Telegram delivery worker fetches only new eligible records from the Darticle database/API and calls Telegram Bot API to send compact messages/digests.
- Use a webhook for Telegram bot updates when deployment supports a stable HTTPS endpoint; use a controlled polling mode only where webhooks cannot be operated reliably.
- No per-user AI summarization and no per-user source crawling. Generate a digest from already-processed content.
- Use delivery logs and idempotency keys to prevent duplicates and support retries.

Users choose one or more preferred delivery times/windows and a timezone. Default timezone may be Asia/Tehran for Persian-market users but must be editable and must not be assumed for everyone. Support quiet hours, pause/resume, preferred groups/KOLs, and digest frequency. The bot should deliver only content the user is entitled to receive and has not already received.

Show delivery status and connection state in account settings. Fail gracefully on blocked chats, revoked keys, expired subscriptions, Telegram outages, and rate limits.

## 7. Payments, SEP gateway, wallet, and referral rewards

### 7.1 Payment gateway

Integrate the requested **SEP (پرداخت الکترونیک سامان)** gateway using the exact merchant/acquirer documentation and credentials supplied for this project. The phrase “درگاه پرداخت کیش (سپ)” must be clarified against the actual merchant contract; do not guess a gateway product, endpoint, signature format, or callback protocol.

Implement a payment-provider adapter so gateway-specific logic is isolated from subscriptions and wallet accounting. Keep merchant credentials in server environment secrets. Never trust a browser success redirect: verify every payment server-to-server, verify amount/currency/order/reference, use idempotent callbacks, and persist pending/success/failed/cancelled/reversed states. Handle duplicate callbacks and out-of-order requests safely.

Use integer Rial values internally and display Toman clearly. Never use floating point for money. Store the original amount, currency/unit, gateway transaction reference, order purpose, payer/user association, timestamps, and verification result.

Do not invent missing credentials or simulate a successful production payment. Provide a test/sandbox mode only when the provider's official test credentials and instructions exist.

### 7.2 Wallet invariants

Build a transaction-ledger-based wallet. Financial records must be durable and auditable.

At minimum, separate:
- Cash/paid balance that may be eligible for withdrawal.
- Promotional/referral credit that is usable only inside Darticle and **never withdrawable**.
- Reserved/pending withdrawal amounts, if withdrawals are enabled.

Required invariants:
1. A user's withdrawable cash must never exceed their verified net cash deposits minus cash-funded purchases, fees, completed withdrawals, and reserved withdrawals.
2. Promotional credit must never become withdrawable or be transferred into the cash balance.
3. No spend or withdrawal may make a balance negative.
4. Every credit, debit, reservation, settlement, refund, and reversal creates an immutable ledger entry.
5. Update ledger and materialized wallet balances atomically in one database transaction (BEGIN IMMEDIATE or equivalent safe write transaction for SQLite).
6. Use idempotency keys and unique gateway references to prevent duplicate credits/debits.
7. Reconcile cached balances against the ledger and surface mismatches to admin operations.
8. Record every balance-affecting event in an audit trail.

If promotional and cash credits coexist, define and document a deterministic spending order. A sensible default is to consume non-withdrawable promotional credit first for eligible site purchases, then cash. Refunds must restore the original balance bucket where possible.

Do not implement automatic bank withdrawals unless an approved payout provider and compliance process are available. A reviewed/manual withdrawal workflow is acceptable as an initial stage, but the same mathematical withdrawal limits must be enforced.

### 7.3 Referral program

The user's existing immutable user ID is also the user's referral code, as requested. Do not expose internal secrets or sequential database identifiers; ensure IDs are high-entropy, opaque, and safe to share. Show the referral code and shareable invite link on the user's profile/account page with a copy action.

When a new account registers through an existing user's referral code:
- Validate the code and record the inviter/referee relationship once.
- Prevent self-referral, duplicate attribution, repeated rewards, and obvious automated abuse.
- After the referred account meets the configured legitimate registration/verification condition, issue **100,000 Toman** of promotional Darticle credit (1,000,000 Rial if storing Rial) to the eligible new user.
- The reward is usable only for eligible Darticle products/services and cannot be withdrawn, converted to cash, transferred, or refunded as cash.
- Keep reward issuance idempotent and auditable in the wallet ledger.
- The referral code must appear in the user's profile/account page.

Do not reward an inviter/referred account multiple times for the same relationship. Define the reward trigger and anti-abuse checks in configuration and documentation.

## 8. Background KOL enrichment: within three hours, efficiently

When any KOL is added from now on—by a user or by the Darticle team—enqueue the same canonical enrichment workflow. The user should immediately see a minimal profile shell; background tasks should enrich it.

Target: complete the core biography and relationship-discovery workflow within **three hours under normal source/worker availability**. Treat this as a measurable processing SLO, not a synchronous HTTP timeout or an unconditional promise when external services fail. Expose status, attempts, last error, and completion timestamps.

### 8.1 Biography and profile image

Within the enrichment workflow:
- Find reliable primary/official biography and career sources first.
- Build a Persian biography and career/life timeline from traceable sources.
- Add citations/source links for factual claims.
- Find a real profile photo from official website, official X profile, official YouTube channel, organization press kit, or a properly licensed public source such as Wikimedia Commons.
- Verify identity match, image MIME type, dimensions, and visual correctness before use.
- Store image provenance (source URL, license/attribution, fetched time).
- Never attach a wrong namesake photo, generic stock image, or AI-generated likeness of a real person as though authentic.
- If an appropriate photo cannot be verified, use initials/monogram while the job remains visible as partial.

### 8.2 Efficient relationship discovery — do not compare every KOL with every other KOL

Do **not** run an O(N²) all-pairs comparison whenever a new person arrives. Build an incremental candidate-generation pipeline.

First retrieve a bounded candidate set from cheap indexed signals:
- Shared current/former organizations and career events.
- Co-founding, employment, board, advisor, fund, investment, or other structured relationships.
- Shared interviews, podcasts, co-authored work, public events, or documented collaborations.
- Existing relationship graph neighborhood (one- or two-hop candidates).
- Shared communities and meaningful topic/content overlap.
- Embedding/vector nearest neighbors only if available and cost-effective.
- Reliable source co-mentions as candidate hints only, never as proof of a relationship.

Use indexes/inverted maps and configurable top-K limits. Score candidates deterministically using evidence strength, recency, role, duration, and source reliability. Run expensive AI verification only for the strongest bounded candidates, preferably in batches. Cache candidate/evidence fingerprints and only recompute when relevant evidence changes.

Create relationship edges only when a reliable source supports the relationship. Persist relationship type, direction, date range when known, evidence URL/source, confidence, verification status, and provenance. Distinguish confirmed/documented relationships from inferred hypotheses. Merely sharing an industry, topic, conference, or a weak mention is not enough to assert a real relationship.

Update only the new KOL's local graph neighborhood. Do not rebuild the entire network graph for each new KOL. Reuse existing relationships, research_checkpoints, and research infrastructure where appropriate, adding bounded queues/checkpoints rather than a second competing subsystem.

### 8.3 Worker reliability and cost controls

Use a persistent background job queue with:
- Idempotent job keys (entity + enrichment category + source/data version).
- Priority classes (profile shell/avatar/biography before deep research).
- Bounded concurrency and provider rate limits.
- Retry with exponential backoff and dead-letter/error visibility.
- Checkpoints and resumability after restart.
- Duplicate-job coalescing.
- Timeouts and per-provider cost budgets.
- Admin observability for queue depth, age, failure rate, and three-hour SLO breaches.

Do not call Gemini once per user or once per pair of KOLs. Batch structured research, reuse cached evidence, and keep model use focused on cases where deterministic retrieval cannot resolve the question.

## 9. Interest model, analytics, and data minimization

Keep separate data for:
- Explicit choices: follows and group membership.
- User-generated interactions: likes, saves, views, feedback.
- Inferred interests: topic/entity affinities and feed weights.
- Editorial rankings and global popularity.

Never infer that a user likes a person merely because they are in the same broad category. Explainable interest signals should have weights, time decay, and a reset boundary. Keep the reset control in Section 5 functional and testable.

## 10. Frontend correctness: like/save must not jump to page top

Darticle 2.1 has a reported UX bug: when users like or save content, the page scroll position jumps to the top. This is a release-blocking regression.

Investigate the actual source before applying a fix. In particular inspect:
- ContentCard action handlers and async state updates.
- Parent feed list keys and component remounting.
- Global route/navigation state and history changes.
- Full-page form submission or unintended default behavior.
- Feed refetch/replacement and list virtualization behavior.
- Any scroll reset effect or window.scrollTo call triggered by state updates.

Implement robust behavior:
- Like/save should update the relevant card optimistically or through a local state patch without remounting the entire feed.
- Preserve the user's scroll position and current feed cursor/filter.
- Use stable React keys and avoid replacing the whole page tree for a single interaction.
- Roll back optimistic state on errors.
- Do not suppress intentional scroll-to-top behavior for actual navigation to a new page/profile.
- Add automated regression coverage at desktop and mobile sizes, including liking/saving an item far down a long feed.

## 11. Security, privacy, and financial integrity

- User groups, follows, Telegram bindings, wallet records, keys, and personal interest profiles must always be isolated by authenticated user ownership.
- Public groups expose only explicitly published fields and member previews allowed by the owner.
- Never reveal raw API keys, BotFather tokens, payment secrets, password hashes, or other users' private saves/interest history.
- Use hashed API credentials, high-entropy random tokens, revocation, expiry, rate limiting, and audit logs.
- Apply CSRF/origin checks to mutating web APIs and verify user authorization at the server.
- Protect Telegram webhook endpoints with provider-supported secret validation.
- Validate all money and entitlement operations server-side.
- Use prepared SQLite statements, foreign keys, unique constraints, atomic transactions, and non-destructive migrations.
- Do not claim legal/compliance approval. Flag any stored-value, payment, refund, payout, tax, data-protection, or consumer-rights questions that require confirmation with SEP/the merchant provider and qualified counsel.

## 12. Existing-code integration requirements

Before implementation, inspect the actual repository and current database. The repository already contains meaningful infrastructure including persons, content_items, user_universes, user_universe_items, user_entity_follows, user_interaction_events, research_checkpoints, relationships, and admin operations. Confirm the current live definitions rather than relying only on this list.

Prefer extending existing abstractions over creating parallel systems:
- Reuse user_universes / user_universe_items as the basis for user groups if a migration can support the new behavior cleanly.
- Reuse user_entity_follows for canonical follow state.
- Reuse persons as the canonical person registry and preserve existing identities.
- Reuse content_items and the existing deduplication/source pipeline for shared ingestion.
- Reuse research_checkpoints and existing research job conventions where practical.
- Reuse relationships for evidence-backed global edges; keep personal overlays separate.
- Reuse existing authentication, CSRF, admin, audit, and Gemini service patterns.

Do not create a new microservice or add infrastructure solely for architectural fashion. The current Express + SQLite architecture can remain until an evidence-based capacity assessment justifies a change. All schema changes must be additive/non-destructive, migration-tested against a copy of an existing database, and backwards-compatible during rollout.

## 13. Suggested domain model and API surface

Treat this as a design checklist, not a mandate to copy table names blindly. Inspect existing tables and avoid duplication.

Potential data entities:
- Personal groups/universes and group memberships.
- Public group publication metadata and group_likes.
- Person submission/identity-resolution events.
- Follow relationships.
- Enrichment jobs, job attempts, and evidence provenance.
- Personalization reset generation/time and interest aggregates.
- Telegram API credentials (hashed), Telegram account binding, delivery entitlement, delivery preferences, and delivery logs.
- Payment orders/provider transactions.
- Wallet account/balance projections and immutable wallet ledger entries separated by cash/promotional buckets.
- Withdrawal requests/reservations where supported.
- Referral relationships and reward issuance.

Potential authenticated API families:
- /api/v1/groups (CRUD, member add/remove/reorder, search candidates, publish/unpublish, follow/clone).
- /api/v1/people/search and a low-friction /api/v1/people/request or compatible extension of existing person creation.
- /api/v1/people/:id/enrichment-status.
- /api/v1/explore/groups and /api/v1/groups/:id/like.
- /api/v1/users/personalization/reset.
- /api/v1/telegram/entitlement, /keys, /connect, /preferences, /deliveries.
- /api/v1/payments and provider callbacks/verification endpoints.
- /api/v1/wallet and /api/v1/wallet/withdrawals.
- /api/v1/referrals/me.

Adapt naming to existing route conventions. Document every shipped endpoint, auth requirement, validation behavior, status codes, and idempotency rule.

## 14. Implementation phases and release gates

**Phase 0 — Repository/product/data audit**
- Inspect UI, route architecture, schema, migration system, current seed data, research checkpoints, content ingestion, source integrations, admin panel, deployment, and tests.
- Identify exactly which parts of 2.1 are implemented, partial, mocked, or absent.
- Produce a compatibility map, migration plan, threat model, and implementation backlog.
- Do not delete or reseed existing production data.

**Phase 1 — User groups and name-first KOL discovery**
- First-visit CTA and group CRUD.
- Free/Pro server-side quotas.
- Name-only search, aliases, disambiguation, low-friction request for unknown KOLs.
- Group membership automatically follows canonical people.
- Reuse existing content/person records.

**Phase 2 — Shared KOL content pipeline and Home**
- Apply the same ingestion, summarization, and publication pipeline to new KOLs.
- Enforce global one-time collection and cross-user reuse.
- Home/Analytical Home renders custom groups, followed KOLs, and their content.
- Add monitoring for source health and identity-resolution quality.

**Phase 3 — Explore Groups and Pro sharing**
- Team-curated group discovery.
- Pro opt-in publication, moderation/reporting, likes, most-liked sorting.
- Live follow vs. clone semantics and privacy enforcement.

**Phase 4 — Incremental profile, biography, image, and graph enrichment**
- Persistent worker/job system with checkpoints.
- Biography/career timeline and verified profile image.
- Bounded candidate relationship discovery; no all-pairs scan.
- Three-hour SLO metrics, failure recovery, evidence provenance.

**Phase 5 — Telegram delivery entitlement and bot**
- 30-day paid entitlement, Darticle credential creation/rotation/revocation.
- Secure bot linking to @Darticle_ir_BOT.
- User-selected delivery times/timezone/preferences.
- Website-to-bot cached-digest architecture, idempotent delivery, quiet hours, and delivery logs.

**Phase 6 — SEP payment, wallet, and referral**
- Official SEP integration after exact merchant documents/credentials are available.
- Server-side payment verification and idempotency.
- Cash/promotional wallet buckets and immutable ledger.
- Withdrawal cap derived from verified net paid-in cash, never promotional rewards.
- ID-based referral code and 100,000-Toman non-withdrawable credit.

**Phase 7 — Personalization reset and UX correctness**
- Reset inferred interests without deleting explicit user choices or likes/saves.
- Fix like/save scroll-position regression.
- Add end-to-end tests for key user journeys.

**Phase 8 — Security, reliability, performance, and production readiness**
- Review access control, SSRF, CSRF, secrets, rate limits, data leaks, financial invariants, Telegram key lifecycle, background retries, DB backup/restore, and observability.
- Run migrations and tests against a copy of current data.
- No deployment/production release until critical tests and gates pass.

Phases may be parallelized only when dependencies and data integrity are clear. Do not mark a phase complete because its UI exists; it must be fully connected to persistence, APIs, background processing, and tests.

## 15. Definition of done

The work is not complete until:
- A new user can create a personal group without selecting a global domain.
- A user can add a KOL by entering only a name and resolve ambiguous matches.
- Adding a person to a group follows that canonical person.
- The KOL's profile shell appears immediately and enrichment proceeds asynchronously.
- Biography, image, and network relationships show provenance and honest confidence.
- The same source content is collected/summarized once globally and reused by all users.
- The Home module shows user groups and content from followed people.
- Free limits are enforced; Pro users can publish groups; Explore Groups sorts by likes.
- The personalization reset preserves follows, groups, likes, saves, and account data.
- An eligible user can purchase/renew a 30-day Telegram entitlement, securely connect the bot, configure delivery times, and receive deduplicated digests.
- SEP payments are verified server-side; missing merchant credentials never produce fake success.
- Wallet ledger math is atomic and auditable; promotional money is non-withdrawable; withdrawals never exceed verified net cash deposits.
- Referral credit is issued once and cannot be withdrawn.
- Like/save actions do not reset scroll position.
- All data migrations are non-destructive and tested on a copy of an existing database.
- Tests cover permissions, concurrency/idempotency, money invariants, quota boundaries, duplicate KOL/content resolution, background job resume, Telegram expiry, and mobile/desktop UI.
- Documentation and the final implementation report accurately distinguish completed, partial, blocked, and not-started work.
