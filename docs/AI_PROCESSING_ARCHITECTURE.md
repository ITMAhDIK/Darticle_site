# AI Processing Architecture — Darticle (دارتیکل)

## 1. Server-Side Gemini Integration
Implemented in `server/services/aiService.ts` using `@google/genai` (`GoogleGenAI`) strictly on the Node.js backend:
- **Model**: Configurable in Admin Panel (`ai_config`), defaulting to `gemini-4-hydrogen`.
- **Request Tracing**: Passes `httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }`.
- **Structured Output**: Uses `responseMimeType: 'application/json'` and `Type.OBJECT` `responseSchema` to guarantee typed JSON containing `persianTitle`, `originalLanguage`, `persianSummary`, `keyTakeaways`, `terminology`, `domains`, `suggestedTopicIds`, and quality scores.

## 2. Guardrails & Verification
- **Concise Summary Contract**: Prompt and `validateSummaryFormat` enforce 2–4 Persian sentences and at most 3 takeaways.
- **No Hallucinated Depth on Limited Metadata**: When `limitedMetadataOnly` is true, the prompt explicitly forbids fabricating unverified body claims and caps `extractionQuality` at `0.65`.
- **Six-Dimension Confidence Gate (`decidePublicationStatus`)**:
  1. `sourceReliability`
  2. `authorIdentity`
  3. `attributionAccuracy`
  4. `extractionQuality`
  5. `summaryFidelity`
  6. `topicClassification`
  - **Auto-Publish**: `overallScore >= autoPublishThreshold` (default `0.80`) AND all critical dimensions (`sourceReliability`, `authorIdentity`, `attributionAccuracy`) `>= 0.75`.
  - **Editorial Review Queue**: `overallScore >= reviewThreshold` (`0.55`) or any critical dimension `< 0.75`.
  - **Reject**: Below `reviewThreshold`.
- **Version Provenance**: Every record persists `model_version`, `prompt_version`, and supports `content_summary_versions` for auditable regeneration.
