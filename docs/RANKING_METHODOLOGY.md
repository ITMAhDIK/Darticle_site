# Ranking Methodology — Darticle (دارتیکل)

## 1. Strict Separation of Ranking Signals
Darticle enforces three non-overlapping ranking layers:
1. **Global Editorial Priority (`persons.editorial_ranks_json`)**: Domain-specific editorial authority (e.g., Warren Buffett ranked #1 in `finance`, Sam Altman ranked #1 in `ai`).
2. **Personal Universe Priority (`user_universe_items.rank_order`)**: User-controlled, domain-independent ordering. Reordering a person to #1 in `startups` only elevates their weight for `startups` content, never altering their rank in `ai` or `finance`.
3. **Public Popularity (`content_likes`)**: Displayed as a social counter and drives the `محبوب‌ترین` (`most_liked`) sort tab, **never** feeding into `editorial_ranks_json` or personal relevance scoring.

## 2. Personal Feed Scoring Formula (`computePersonalFeedScore`)
Implemented cleanly in `server/lib/engine.ts` using configurable domain weights from `ranking_configs`:

```
Score =
  w_topic    * topicRelevance
+ w_personal * personalPriorityFactor
+ w_editorial* editorialPriorityFactor
+ w_quality  * item.confidenceScore
+ w_recency  * recencyDecay(publishedAt, 14d half-life)
+ w_interest * interestMatch
- notInterestedPenalty (0.28)
```

- **Exclusions**: Items in `hiddenContentIds` or authored by anyone in `hiddenPersonIds` are excluded before scoring.
- **Explainability**: Every scored item attaches `relevanceReasons` in Persian (e.g., `اولویت شخصی #۱ شما در این حوزه`, `متناسب با حوزه‌های علاقه‌مندی شما`) rendered subtly on cards.
