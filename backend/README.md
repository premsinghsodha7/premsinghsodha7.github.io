# Lightweight hosted portfolio insights

The backend is deployed at `https://prem-portfolio-insights.premsinghsodha7.workers.dev`. The owner’s Workers Free plan was verified, D1 `prem-portfolio-chat-limits` was created and migrated, and `CHAT_LIMITS` and `AI` bindings were connected. Genuine hosted inference returned validated source IDs on 18 December 2026. The frontend activation in this release adds the exact endpoint and CSP origin to both public pages. Visitors need no account, credentials, model download or WebGPU.

The browser displays local sourced facts immediately while hosted AI refines source selection. A cold model can be slower; the server has a 12-second deadline and the browser a 15-second request timeout. The assistant selects published facts; it is not an unrestricted general-purpose chatbot. Any new CLI access grant or additional terms must be approved by the owner.

## One-time owner setup

1. Use a Cloudflare account with **Workers Free**. Verify the plan before deployment. Do not upgrade, add billing, or enable paid inference to complete this setup. Workers AI currently includes 10,000 neurons/day on Free; quotas can change. On a paid account, overage can incur charges. Our app cap is additional protection, not a substitute for checking the plan and shared account usage.
2. Create D1 database `prem-portfolio-chat-limits`. The current account’s database ID is already recorded in `wrangler.jsonc`; replace it if deploying to a different account. Run `migrations/0001_limits.sql` against that database. Bind it as `CHAT_LIMITS`.
3. Create module Worker `prem-portfolio-insights`. Bind Workers AI as `AI`. The fixed model is `@cf/zai-org/glm-4.7-flash`, currently supported on Free. Do not add any browser API key or account token.
4. Deploy `worker.js` with Wrangler (bundles the JSON knowledge imports). Alternatively use the prepared single-file `worker.mjs` in the release artifact with the dashboard editor, add both bindings, and apply the SQL migration through D1. The bundle is generated from this source and embeds only public portfolio facts.
5. Check `/health`: it must return HTTP 200 with `ready: true`. This checks bindings/table presence, not successful inference. Send one controlled POST from the approved site origin and confirm `mode: ai` with known source IDs. Inspect provider errors in the owner dashboard only if required; never enable request/body logging as a shortcut.
6. From the repository root run `node scripts/configure-hosted-chat.mjs https://prem-portfolio-insights.YOUR-SUBDOMAIN.workers.dev/v1/chat`. The script validates the exact HTTPS endpoint, changes public configuration and adds just that origin to both pages' `connect-src` CSP. The URL is public, not a credential. Commit these changes through a normal PR.
7. Verify both public pages on mobile. Check immediate facts, genuine AI source selection, Stop/Clear, offline/error and quota fallback. Test the contact UI without sending messages unless the owner explicitly requests a test.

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

Only POST `/v1/chat` with JSON `{ "question": "…" }` is accepted. Questions are limited to 600 characters and the body to 4,096 bytes, including chunked streams. Caller-supplied messages, model names, tools, URLs, context, and configuration are rejected. The server owns retrieval and public knowledge. The model chooses at most two known fact IDs using a JSON schema, with thinking disabled and a 64-token completion cap. Its prose, links and actions never reach the rendered answer. Lexical retrieval shows immediately; AI can use a compact topic index for questions without literal matches. This is a portfolio assistant, not a general-purpose chatbot.

D1 atomic upserts limit inference attempts to **6/minute per network, 20/UTC day per network, and 200/UTC day globally**. Caps are checked before inference, including retries and model failures. Counter expiry is checked by SQL even if cleanup has not run. Failed database checks fail closed to published facts. Shared mobile or office IPs may share a cap. Attackers can spoof browser Origin outside a browser; CORS is a browser boundary, not authentication. Distributed abuse can exhaust the daily allowance, but it cannot bypass the atomic global counter through concurrent requests. Free provider quotas can run out before our cap.

The app stores no question text or transcripts. D1 stores only counters, expiry and daily SHA-256 network identifiers derived from Cloudflare's connecting IP header. These are pseudonymous; expiry is about one day plus cleanup margin, with the minute counter expiring sooner. Expired rows are removed on subsequent requests. No analytics, tools or message-sending are connected. Observability is disabled in the config and code does not log bodies. Cloudflare still processes requests and may retain operational metadata. Standard stateless AI inference is governed by Cloudflare's data policy. Do not claim complete anonymity, absolute security, unlimited free use, or guaranteed instant model latency.

Browser requests time out after 15 seconds; the Worker returns fallback after 12 seconds. Cancellation stops waiting and stale UI updates, but may not stop inference already started upstream. Counter and output limits still apply. The frontend uses only local canonical text and validated citation URLs.

## Verification and rollback

Run `node --test tests/*.mjs` with Node 24+ from the root. The backend tests use real SQLite counters and mock the AI binding; they do not establish live model quality or deployment success. The static site works without a backend. To disable inference, set `data/chat.json` endpoint to null, remove its CSP origin, and publish through a PR. No new model downloads occur; cached artifacts from the earlier browser AI version are left untouched.

Official references: [pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/), [AI bindings](https://developers.cloudflare.com/workers-ai/configuration/bindings/), [GLM model](https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/), [data policy](https://developers.cloudflare.com/workers-ai/platform/data-usage/).
