# Knowledge Graph Design — Darticle (دارتیکل)

## 1. Dual-Layer Graph Isolation
Darticle separates authoritative institutional/intellectual relationships from private user research:
- **Global Verified Graph (`relationships` table)**: Contains curated relationships (`founded`, `co_founded`, `invested_in`, `board_member`, `advisor`, `worked_together`, `debated`, `public_collaboration`, `mentor_mentee`, `research_overlap`) between `person` and `organization` nodes, each backed by `evidence_source`, `evidence_url`, `status` (`confirmed` | `documented` | `inferred`), and `confidence`.
- **Personal Network Overlay (`user_network_overlays` table)**: Stores per-user `added_nodes_json`, `added_edges_json`, `removed_edge_ids_json`, and `node_positions_json`. Viewing `mode=global` never leaks personal overlay nodes or edges; viewing `mode=personal` merges the user's overlay client/server-side for that user only.

## 2. Deterministic Layout & Moderation Proposals
- **Deterministic Force-Balanced Radial Layout**: `computeDeterministicGraphLayout` (`server/lib/engine.ts`) calculates node degrees and deterministic coordinates (`960x600` canvas space) so the graph renders reliably without jitter, while permitting users to drag nodes and save custom coordinates in `node_positions_json`.
- **Community Clustering**: Seeded intellectual communities (`PayPal Mafia`, `Value Investing Circle`, `Frontier AI Builders`, `Macro & Credit Thinkers`) highlight structural overlap.
- **No Contributor Gamification**: Proposing a global edge (`POST /api/v1/networks/propose-relationship`) creates a `moderation_items` entry requiring admin approval (`POST /api/v1/admin/moderation/:id/resolve`) without awarding user points or reputation scores.
