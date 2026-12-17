# Lightweight hosted portfolio insights

The backend is deployed at `https://prem-portfolio-insights.premsinghsodha7.workers.dev`. The owner’s Workers Free plan was verified, D1 `prem-portfolio-chat-limits` was created and migrated, and `CHAT_LIMITS` and `AI` bindings were connected. Hosted inference uses a fixed model with validated source IDs and bounded generated text. The frontend activation in this release adds the exact endpoint and CSP origin to both public pages. Visitors need no account, credentials, model download or WebGPU.

The guide generates natural explanations grounded in curated public profile facts and repository documentation. It can discuss implementation details, compare projects and resolve follow-up questions using a bounded recent conversation. The UI renders paragraphs, lists, bold text and inline code with DOM text nodes, never raw HTML. The floating launcher has a themed orbit, soft light and hover motion, respecting reduced motion, the global motion control, hidden pages and open overlays.

Replies now use server-sent events when the browser requests `Accept: text/event-stream`. The provider streams model deltas to the Worker. Source IDs must precede answer text before a partial reply can be released. The Worker buffers unfinished sentences and validates each complete cumulative prefix against the same source/text/numeric boundaries. It forwards only validated text deltas, then a fully validated final reply. If the provider uses a different field order, text waits for final validation. Clients without the streaming Accept header retain the previous JSON response path. One request still makes at most one model invocation.

The browser reveals words at a bounded adaptive pace, formats them using text nodes, and preserves user-controlled scrolling. A source fallback replaces a failed or invalid partial stream; incomplete replies are not retained for follow-ups. Stop/reset/close abort the reader, discard the partial answer and stop all scheduled word paints. Reduced motion, the global pause control and hidden pages reveal available text without the word animation. Screen-reader live announcements remain busy until the answer is complete.

A cold model can be slower: the Worker deadline is 22 seconds and the browser timeout is 28 seconds. While waiting, the UI shows progress and offers Stop. Source excerpts are a clearly labeled fallback only when AI is unavailable or capped. Visitors need no credentials or model download. This remains a portfolio guide, not a general-purpose assistant or a way to contact Prem automatically. Existing owner-approved deployment access may be refreshed with the same permissions; expanded grants or additional legal terms require owner approval.

## One-time owner setup

1. Use a Cloudflare account with **Workers Free**. Verify the plan before deployment. Do not upgrade, add billing, or enable paid inference to complete this setup. Workers AI currently includes 10,000 neurons/day on Free; quotas can change. On a paid account, overage can incur charges. Our app cap is additional protection, not a substitute for checking the plan and shared account usage.
2. Create D1 database `prem-portfolio-chat-limits`. The current account’s database ID is already recorded in `wrangler.jsonc`; replace it if deploying to a different account. Run `migrations/0001_limits.sql` against that database. Bind it as `CHAT_LIMITS`.
3. Create module Worker `prem-portfolio-insights`. Bind Workers AI as `AI`. The fixed model is `@cf/zai-org/glm-4.7-flash`, currently supported on Free. Do not add any browser API key or account token.
4. Deploy `worker.js` with Wrangler (bundles the JSON knowledge imports). Alternatively use the prepared single-file `worker.mjs` in the release artifact with the dashboard editor, add both bindings, and apply the SQL migration through D1. The bundle is generated from this source and embeds only public portfolio facts.
5. Check `/health`: it must return HTTP 200 with `ready: true`. This checks bindings/table presence, not successful inference. Send one controlled POST from the approved site origin and confirm `mode: ai` with known source IDs. Inspect provider errors in the owner dashboard only if required; never enable request/body logging as a shortcut.
6. From the repository root run `node scripts/configure-hosted-chat.mjs https://prem-portfolio-insights.YOUR-SUBDOMAIN.workers.dev/v1/chat`. The script validates the exact HTTPS endpoint, changes public configuration and adds just that origin to both pages' `connect-src` CSP. The URL is public, not a credential. Commit these changes through a normal PR.
7. Verify both public pages on mobile. Check genuine generated answers, detailed follow-ups, Stop/Clear, offline/error and quota fallback. Test the contact UI without sending messages unless the owner explicitly requests a test.

CLI route (requires owner-authenticated Wrangler from the official registry):

```sh
npx wrangler login
npx wrangler d1 create prem-portfolio-chat-limits
# Put the returned database ID in backend/wrangler.jsonc, then:
cd backend
npx wrangler d1 migrations apply prem-portfolio-chat-limits --remote
npx wrangler deploy
```

Use the same account for D1 and the Worker. Confirm the account and existing database ID before deploying. The repo contains no owner credentials.

## Request and output boundaries

Only POST `/v1/chat` with JSON `{ "question": "…", "context": [{ "question": "…", "answer": "…", "ids": ["published-topic-id"] }] }` is accepted. Context is optional for older clients and limited to three turns: each question is at most 400 characters, each optional assistant answer at most 1,400 characters and each topic list at most two known IDs. The current question is limited to 600 characters. The streamed request body is capped at 24,576 bytes, including multilingual text. Caller-supplied roles, messages, models, tools and configuration are rejected. Earlier answer text is untrusted context, never factual evidence or a system instruction. The server owns retrieval and reconstructs public source titles.

The fixed model receives curated summaries and richer project details drawn from the public READMEs. It returns a kind, generated `answer` and up to two supporting source IDs. The completion budget is 896 tokens, thinking and storage are disabled, and no tools are supplied. Simple questions should be short; project explanations can be longer. Pure greetings and thanks stay local to conserve free quota. The response includes source-only picks for compatibility with the previous frontend.

Provider-wrapped JSON fences are decoded before validation; arbitrary prose around JSON is rejected. Server and client validate known sources, a 6,000-character answer cap, control characters, generated destinations/contact details/raw markup, numeric experience-duration claims and numeric tokens absent from the cited facts. The browser caps JSON responses at 32,768 bytes and SSE responses at 65,536 bytes. SSE frames are capped at 32,768 characters and 2,048 events; upstream provider framing is capped at 524,288 bytes while model JSON is capped at 16,000 characters. Provider reasoning fields are ignored and never forwarded. These checks reduce some risks; they cannot prove the truth or completeness of generated prose. AI can still misinterpret sources or make mistakes. The interface explicitly asks visitors to check the canonical source links. The model is instructed not to invent employment, credentials, metrics or commitments, and to distinguish independent projects from professional mobile work.

D1 atomic upserts limit inference attempts to **6/minute per network, 40/UTC day per network, and 200/UTC day globally**. Caps are checked before inference, including retries and model failures. Counter expiry is checked by SQL even if cleanup has not run. Failed database checks fail closed to published facts. Shared mobile or office IPs may share a cap. Attackers can spoof browser Origin outside a browser; CORS is a browser boundary, not authentication. Distributed abuse can exhaust the daily allowance, but it cannot bypass the atomic global counter through concurrent requests. Free provider quotas can run out before our cap.

The app stores no question text or transcripts. Bounded recent questions, shortened assistant answers and public topic IDs are sent to Cloudflare to resolve follow-ups. The conversation lives only in page memory and is cleared on reset or reload; the application does not persist it on the server. D1 stores only counters, expiry and daily SHA-256 network identifiers derived from Cloudflare's connecting IP header. These are pseudonymous; expiry is about one day plus cleanup margin, with the minute counter expiring sooner. Expired rows are removed on subsequent requests. No analytics, tools or message-sending are connected. Observability is disabled in the config and code does not log bodies. Cloudflare still processes requests and may retain operational metadata. Standard stateless AI inference is governed by Cloudflare's data policy. Do not claim complete anonymity, absolute security, unlimited free use, or guaranteed instant model latency.

Browser requests time out after 28 seconds; the Worker returns fallback after 22 seconds. Cancellation stops waiting and stale UI updates, but may not stop inference already started upstream. Counter and output limits still apply. The frontend renders validated text through a small DOM-based formatter and adds only canonical source URLs. Progressive delivery can briefly show a valid prefix before a later failure replaces it with published notes. Format/source validation is not a guarantee that a generated sentence is factually correct. It does not replace a pending AI answer with a repetitive source excerpt. Stop or reset drops stale responses; reset clears the conversation context as well as visible messages.

## Verification and rollback

Run `node --test tests/*.mjs` with Node 24+ from the root. The backend tests use real SQLite counters and mock the AI binding; they do not establish live model quality or deployment success. The static site works without a backend. To disable inference, set `data/chat.json` endpoint to null, remove its CSP origin, and publish through a PR. No new model downloads occur; cached artifacts from the earlier browser AI version are left untouched.

Official references: [pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/), [AI bindings](https://developers.cloudflare.com/workers-ai/configuration/bindings/), [GLM model](https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/), [data policy](https://developers.cloudflare.com/workers-ai/platform/data-usage/).
