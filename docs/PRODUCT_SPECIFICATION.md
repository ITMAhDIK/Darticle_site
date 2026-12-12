# Product Specification — Darticle 3.0

## 1. Vision

Darticle is a Persian-first, person-first knowledge and intelligence platform for people in **all fields**. Users choose the people they care about, organize them into personal groups, and receive source-backed articles, tweets/threads, interviews, and research about those people. The platform is not limited to finance, AI, startups, or technology.

Existing domain labels remain optional metadata for internal search and analysis. They are not mandatory onboarding choices and do not determine who may be added to a group.

The authoritative detailed requirements are in [DARTICLE_3_0_IMPLEMENTATION_SPEC.md](./DARTICLE_3_0_IMPLEMENTATION_SPEC.md).

## 2. Core user experience

1. New users see **«ساخت گروه شخصی»** as the primary action; they are not forced through domain selection.
2. A user creates any group name and adds people by entering only a name.
3. Search resolves canonical people; ambiguous names are disambiguated; unknown names create a minimal pending profile and asynchronous enrichment request.
4. Adding a person to a group automatically follows that canonical person.
5. Home / Analytical Home displays the user's groups, their followed people, and shared global content.
6. Explore Groups offers team-curated groups and opt-in public groups published by Pro users, sorted by valid unique likes.
7. A person and their content are canonical and shared globally; a KOL's source content is never crawled or summarized separately for each user/group.

## 3. Plans and group publication

- Free: up to 3 personal groups, with up to 10 KOLs in each group.
- Free: cannot receive or use a Darticle Telegram API key.
- Pro: may publish/share personal groups in Explore Groups after explicit user consent.
- Pro quotas and other plan limits are configurable and enforced server-side.
- Existing users' data must not be deleted if it exceeds newly introduced limits; use a documented grandfathering/upgrade path.

## 4. Telegram and monetization

Telegram delivery uses @Darticle_ir_BOT. Eligible paid users can purchase a 30-day delivery entitlement for **449,000 Toman**. After verified payment, Darticle issues a high-entropy API credential shown once and stores only its secure hash. The user sends this Darticle key to the bot in a private chat to link the account. BotFather credentials remain server-side secrets.

Users configure delivery times/windows and timezone on the website. Prefer website-to-bot scheduling from already-ingested shared content; do not run a separate LLM process per user or per message.

## 5. Payments, wallet, and referral

Integrate SEP using the exact merchant documentation/credentials; do not guess endpoints or accept client-side payment success without server verification. Store money as integer Rial, display Toman, and implement idempotent payment callbacks.

Wallet accounting uses an immutable ledger and atomic database transactions. Separate withdrawable verified cash from promotional credit. Withdrawable funds must never exceed verified net deposits after cash-funded spending, fees, completed withdrawals, and reservations. Referral credit is promotional, usable only inside Darticle, and never withdrawable.

The user's immutable high-entropy user ID is also their referral code and must be visible on their account profile. A qualifying referred new user receives 100,000 Toman of non-withdrawable Darticle credit once, subject to anti-abuse checks.

## 6. KOL enrichment and knowledge graph

Every new KOL, regardless of who submitted it, receives an immediate profile shell followed by asynchronous research for biography, career timeline, profile image, and evidence-backed relationships. Target completion for core biography/network research is within three hours under normal provider/worker availability.

Relationship discovery must be incremental and bounded. Never run a full all-KOL pairwise scan when one KOL is added. Generate candidates from indexed organizations, roles, career events, documented collaborations, shared sources, communities, relevant content, and optional embeddings. Use top-K scoring, batch AI verification, cached evidence fingerprints, checkpoints, and local graph updates.

Every biographical claim, image, and relationship must have provenance. Never fabricate missing facts or attach an unverified namesake image.

## 7. Personalization reset

Users can reset inferred interest signals learned from Explore behavior and likes. Reset must not delete follows, groups, likes, saves, profile information, Telegram settings, or financial records. Use a reset timestamp/generation boundary so old events no longer influence recommendations.

## 8. UX correctness and trust

The 2.1 like/save bug is a release blocker: liking or saving content must not reset the feed to the top. Preserve scroll position, filter, and pagination; update only the relevant card and test on desktop/mobile.

Every feature must have real persistence, authorization, APIs, tests, and observable failure states. No fake payment success, fake bot delivery, fabricated biography, unverified relationship, or client-only entitlement.
