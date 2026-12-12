# Darticle 2.0 Simplification Log (`DARTICLE_V2_SIMPLIFICATION.md`)

## Core Product Simplifications Applied
1. **Strict 6-Route Surface**:
   - Consolidated user navigation to: `خانه (Home)`, `کاوش (Explore)`, `جهان من (My World)`, `شبکه دانش (Network)`, `موضوعات (Topics)`, and `پروفایل کاربری (User Profile)`.
   - Moved administration exclusively to `?view=admin` / `#admin` with server-side RBAC (`requireAdmin`); zero admin buttons or diagnostics appear in the ordinary user navigation bar.
2. **Removed Clutter & Conflicting Mechanics**:
   - Eliminated Collections, Briefings, Alerts, Rankings/Compare view, Public Personal Network sharing, General Dislike, Hide Content, Hide KOL, and Contributor Score leaderboards.
   - Replaced destructive hiding with subtle Explore-only `Not Interested` (`user_negative_preferences`) scoped granularly to entity/topic/content without suppressing items from Search or Home.
3. **Private-Only Saves & Multi-Network Workspaces**:
   - Content bookmarks (`content_saves`) are strictly private to the owner and never included in `GET /api/v1/users/public/:username` or any public counter.
   - Personal Knowledge Networks (`user_networks`) are capped transactionally at `10` per user and permanently enforced private (`is_public = 0`).
4. **Unified Entities & Fact Discipline**:
   - People, companies, research labs, investment firms, funds, and institutions share one canonical followable model (`persons` + `entity_type`).
   - Null/unknown fields (birth dates, wealth estimates, investment amounts) are never fabricated.
