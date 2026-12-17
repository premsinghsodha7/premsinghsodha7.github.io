# Lightweight hosted portfolio insights

The backend is deployed at `https://prem-portfolio-insights.premsinghsodha7.workers.dev`. The owner’s Workers Free plan was verified, D1 `prem-portfolio-chat-limits` was created and migrated, and `CHAT_LIMITS` and `AI` bindings were connected. Genuine hosted inference returned validated source IDs on 18 December 2026. The frontend activation in this release adds the exact endpoint and CSP origin to both public pages. Visitors need no account, credentials, model download or WebGPU.

The browser displays a friendly conversation and typing feedback while hosted AI selects relevant published details. Follow-up context stays in page memory and the local fallback uses the same public topics. A cold model can be slower; the server has a 12-second deadline and the browser a 15-second request timeout. The assistant selects published facts; it is not an unrestricted general-purpose chatbot. Any new CLI access grant or additional terms must be approved by the owner.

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

Only POST `/v1/chat` with JSON `{ "question": "…", "context": [{ "question": "…", "ids": ["published-topic-id"] }] }` is accepted. Context is optional for older clients; it is limited to three turns, each with a question of at most 400 characters and at most two known public topic IDs. The current question is limited to 600 characters; the streamed request body is capped at 8,192 bytes, including multilingual text. Caller-supplied system/assistant messages, prose answers, models, tools, URLs and configuration are rejected. The server reconstructs public topic titles and owns retrieval.

The fixed model is instructed to resolve pronouns and follow-ups using recent questions/topics, with a newly named project taking priority. It returns a reply kind and at most two selections of canonical source IDs and sentence indexes. There can be at most three complete sentences in total. The server and client validate record membership and index bounds; model-generated prose and URLs are never rendered. Friendly stock language handles greetings, thanks, clarification, missing details and unrelated tasks. This is contextual extractive conversation, not arbitrary model prose. The completion budget is 192 tokens, thinking is disabled and no tools are supplied. Greetings and thanks use local replies without consuming model quota.

D1 atomic upserts limit inference attempts to **6/minute per network, 40/UTC day per network, and 200/UTC day globally**. Caps are checked before inference, including retries and model failures. Counter expiry is checked by SQL even if cleanup has not run. Failed database checks fail closed to published facts. Shared mobile or office IPs may share a cap. Attackers can spoof browser Origin outside a browser; CORS is a browser boundary, not authentication. Distributed abuse can exhaust the daily allowance, but it cannot bypass the atomic global counter through concurrent requests. Free provider quotas can run out before our cap.

The app stores no question text or transcripts. Bounded recent questions and public topic IDs are sent to Cloudflare to resolve follow-ups; generated assistant prose is not sent back as context. D1 stores only counters, expiry and daily SHA-256 network identifiers derived from Cloudflare's connecting IP header. These are pseudonymous; expiry is about one day plus cleanup margin, with the minute counter expiring sooner. Expired rows are removed on subsequent requests. No analytics, tools or message-sending are connected. Observability is disabled in the config and code does not log bodies. Cloudflare still processes requests and may retain operational metadata. Standard stateless AI inference is governed by Cloudflare's data policy. Do not claim complete anonymity, absolute security, unlimited free use, or guaranteed instant model latency.

Browser requests time out after 15 seconds; the Worker returns fallback after 12 seconds. Cancellation stops waiting and stale UI updates, but may not stop inference already started upstream. Counter and output limits still apply. The frontend uses only local canonical text, friendly fixed-language prompts and validated citation URLs. A local contextual preview appears after 2.5 seconds if inference is still pending. Stop or Clear drops stale responses; Clear removes the conversation context as well as visible messages.

## Verification and rollback

Run `node --test tests/*.mjs` with Node 24+ from the root. The backend tests use real SQLite counters and mock the AI binding; they do not establish live model quality or deployment success. The static site works without a backend. To disable inference, set `data/chat.json` endpoint to null, remove its CSP origin, and publish through a PR. No new model downloads occur; cached artifacts from the earlier browser AI version are left untouched.

Official references: [pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/), [AI bindings](https://developers.cloudflare.com/workers-ai/configuration/bindings/), [GLM model](https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/), [data policy](https://developers.cloudflare.com/workers-ai/platform/data-usage/).
