# Deployment Architecture: GitHub Pages + Backend API Separation

## 1. Architectural Separation
Darticle separates static frontend delivery from the dynamic Node.js + Express + SQLite API runtime:

- **Static Frontend (GitHub Pages)**:
  - Hosted under sub-path `/Darticle_site/` (configured via `VITE_BASE_PATH=/Darticle_site/` in `.github/workflows/deploy-pages.yml` and `vite.config.ts`).
  - `public/404.html` preserves sub-path SPA client routes (`@username`, `?view=...`) by storing the requested route in `sessionStorage.spa_path` before redirecting back to `/Darticle_site/`.
  - Assets resolve via `resolveAssetUrl()` in `src/utils/assets.ts` using `import.meta.env.BASE_URL` so zero root-relative `/assets/...` requests 404 under sub-path deployment.
- **API & Database Runtime (Express + SQLite)**:
  - Runs `server.ts` with `CORS_ALLOWED_ORIGINS` allowlist (`https://itmahdik.github.io`), `SameSite=None; Secure; Partitioned` cookies over HTTPS, and Bearer token fallback for cross-origin browsers.
  - Frontend communicates via `VITE_API_BASE_URL` in `src/api/client.ts`. If deployed statically without a live API URL (`text/html` returned on `/api/*` or network error), `StaticBackendUnavailableError` renders an explicit user-facing Persian connectivity banner rather than failing silently or faking data.

## 2. Environment Variables
- `VITE_BASE_PATH`: `/` locally or `/Darticle_site/` on GitHub Pages.
- `VITE_API_BASE_URL`: Full origin of the hosted Express API server (empty in same-origin local dev).
- `CORS_ALLOWED_ORIGINS`: Comma-separated allowed frontend origins (e.g., `https://itmahdik.github.io`).
- `SESSION_SECRET`: Strong HMAC secret for signing session cookies/tokens.
- `GEMINI_API_KEY`: Server-side Gemini API key (never exposed to client bundle).
- `ADMIN_PASSCODE` (optional): Fixed Super Admin passcode; if unset, first visitor to `?view=admin` claims initial Super Admin credentials.
