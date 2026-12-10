# Security & Privacy — Darticle (دارتیکل)

## 1. Authentication & Session Handling (`server/middleware/auth.ts`)
- **Password Hashing**: Uses Node `crypto.scryptSync` with random 16-byte salts (`salt:hash`) and `crypto.timingSafeEqual` verification.
- **Session Tokens**: HMAC-SHA256 signed payload (`userId`, `email`, `role`, `exp`), verified with `timingSafeEqual`.
- **Cookie & Memory Storage**: Issued via `HttpOnly` cookies (`SameSite=None; Secure; Partitioned` over HTTPS, `SameSite=Lax` over localhost HTTP) paired with an in-memory Bearer token in `src/api/client.ts` — auth tokens are never stored in `localStorage`.
- **Admin Access Control**: Protected by `ADMIN_PASSCODE` env var (compared with `timingSafeEqual`) or atomic first-run passcode claim stored hashed in `system_settings`. Unauthenticated requests to `/api/v1/admin/*` receive `403 Forbidden`.

## 2. Request & Data Safeguards
- **CSRF / Origin Validation**: `requireCsrfOnMutation` validates `Origin`/`Host`, `X-Requested-With: DarticleApp`, or explicit `Bearer` header on all mutating HTTP verbs.
- **SSRF Defense**: `isSafePublicHttpUrl` rejects non-HTTP(S) schemes and private/loopback/link-local IP ranges before `fetchUrlMetadataSafe` makes any outbound network call.
- **SQL Injection Prevention**: Every SQLite query uses prepared positional `?` parameters (`DatabaseSync.prepare().get/all/run`).
- **Private Data Isolation**:
  - `content_saves`, `content_views`, `content_feedback`, `hidden_people`, `user_universes`, `user_alerts`, and `user_network_overlays` are scoped by `req.user.userId` and never leaked across users.
  - Global save counts are intentionally never calculated or returned.
- **Server-Side AI Secret**: `GEMINI_API_KEY` stays strictly in Node.js server memory (`server/services/aiService.ts`) and is never bundled into client code or requested via UI forms.
