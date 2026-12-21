# Prem Singh — personal hub and engineering portfolio

- Personal hub: https://premsinghsodha7.github.io/
- Engineering portfolio: https://premsinghsodha7.github.io/portfolio.html

Static HTML, CSS, JavaScript, and self-hosted Three.js on GitHub Pages. Publish through normal pull requests to the protected main branch. No build step or credentials are needed to serve the website. Use a local static HTTP server for development.

## Two distinct destinations

The warm personal hub focuses on Prem, profile links, writing, current interests, a compact AI-lab spotlight, and automatically refreshed public upstream activity. Its introduction has an original orbital identity sculpture and monogram.

The navy engineering portfolio now opens with a bold Products section featuring Agent Workbench and AgentPilot, followed by five Applied AI Engineering Lab projects, seven mobile projects, five mobile platform views, an eight-provider API explorer, AI system design topics, chat and coding tools, fourteen upstream contribution cards, professional experience, and engineering approach. Portfolio details are not duplicated on the personal hub.

## Content and provenance

Employer history is based on the previously supplied resume; the owner requested the Lead Mobile Engineer title and removal of displayed experience dates and named banking clients on 18 December 2026. Independent AI/LLM work and learning are described separately from employer delivery. Do not add numeric years-of-experience claims or invented employment, achievements, benchmarks, qualifications, or metrics. Prem explicitly confirmed hands-on Python, OpenAI, Claude, Gemini, DeepSeek, GLM, LangChain, and Ollama in this session. Additional ecosystem tools are labeled as exploration. Swift/iOS descriptions discuss the platform ecosystem and framework interoperability rather than claiming complete shipped iOS host apps.

AIEngineeringLab was reviewed at e0d73564f76511ce2733adbe7a2b8bfc0f380a98:
https://github.com/premsinghsodha7/AIEngineeringLab

- LedgerCopilot: local Qwen/Ollama integration, BM25 policy retrieval, allowlisted read-only synthetic tools, a bounded tool loop, redacted traces, and heuristic regression cases. The captured UI used the offline deterministic demo. No real banking integration or production assurance is claimed.
- PromptGauge: baseline/candidate prompt comparison against a shared golden set. Its captured UI uses the built-in simulator; displayed results are not model-quality benchmarks.
- ContextForge: local lexical BM25 retrieval with Recall@k and MRR, not embeddings or generated-answer evaluation.
- ModelDock: OpenAI-compatible endpoint inventory and single-request readiness/latency inspection. Reviewed in source; not a service-capacity benchmark.
- SafePrompt: local pattern redaction for common identifiers; not comprehensive anonymization or a DLP product.

The two JPEG AI project previews are actual screenshots captured from the user-owned local demo interfaces. CLI illustrations are original HTML/CSS and labeled as workflow illustrations. A11y Lens, Roamly and Receipt Lens SVGs are unchanged user repository artwork with sample data. A11y Lens is a learning/review aid, not a conformance certificate. Receipt Lens implements Android ML Kit OCR and shared Kotlin models; iOS OCR and UI are not implemented. Personal projects and iOS frameworks are distinguished from complete host applications.

Two merged Python contributions are explicitly attributed to upstream projects by Mihir Ajmera:
- https://github.com/Mihirajmera/agent-access-review/pull/12
- https://github.com/Mihirajmera/llm-redteam-evidence/pull/12

The contribution collection has fourteen authored PRs: five merged, eight open, and one closed unmerged in the verified 17 December 2026 snapshot. These are curated-collection counts, not all-time totals. A single public GitHub search, cached for fifteen minutes in the browser session, refreshes known authored PR statuses and the personal activity feed. The dated HTML fallback remains if the API is unavailable. Upstream logos identify contributions, not employers or endorsements.

Provider documentation links were checked against official OpenAI, Anthropic, Google Gemini, DeepSeek, Z.ai/GLM, Ollama, Mistral, and Hugging Face sources. Python snippets are illustrative and use configured model names; the provider explorer does not run those API calls or ask visitors for keys. Project metadata and provenance are in data/.

## Interaction and graphics

One visibility-aware renderer follows identity, hero, intelligence, mobile-layer, and contact anchors. Inactive scenes retain CSS illustrations, including on tall screens. The global motion control pauses autonomous graphics, card tilt, floating animation, and scroll parallax, and persists for the browser session. Reduced-motion preferences are respected. Native scrolling, navigation, filters, and disclosures work independently of WebGL. Use ?graphics=off for static fallback or ?motion=off to start paused.

Three.js 0.180.0 is self-hosted under its MIT license. Manrope is self-hosted under its SIL Open Font License. Identity is an original monogram; no personal photograph is republished. No artwork or model is copied from the supplied video reference.

## Maintenance and validation

Keep data/agent-products.json, data/projects.json, data/ai-projects.json, data/providers.json, and data/contributions.json aligned with rendered HTML. Change the version in both pages and 404.html when publishing new assets. edition.css and edition.js implement the distinct page layouts and workbench controls over the shared foundation.

Check both pages at desktop, tablet, 390px and 320px widths; project filters; five platform views; eight provider panels and code disclosures; three contribution filters; mobile menus; global pause; static graphics; and local asset/fragment references. UI screenshots and offline smoke checks do not establish live-model quality or production acceptance.

## Private-by-design insights and enquiries

Both sites include Prem’s AI guide, a conversational panel launched from a floating button. It keeps up to three recent completed turns in page memory so follow-ups such as “What stack does it use?” refer to the project under discussion. Starting a new conversation or reloading clears that context. Greetings and thanks do not spend AI quota. Contextual suggestion chips, an animated thinking orbit, progressive word delivery, a writing cursor, editable drafts, Stop and Enter-to-send support a smooth conversation. The launcher uses a layered glass bubble with a small AI spark. Reduced motion shows available text without word animation. The panel uses the visual viewport height on phones to keep the composer visible when the keyboard reduces available space.

Cloudflare Workers AI receives the current question and at most three earlier questions, shortened answers and public topic IDs. The server supplies curated public profile facts and project documentation. It streams natural explanations with known source IDs. The Worker holds incomplete sentences and validates complete prefixes before forwarding them; the UI reveals words smoothly, safely formats text and adds canonical links. A later invalid or interrupted stream is replaced with published notes. Only completed replies enter follow-up context. Prior answers are context, never evidence. Validation blocks some unsafe or unsupported output, but cannot guarantee factual accuracy; visitors should check the source links. Questions are limited to 600 characters, earlier questions to 400 and earlier answers to 1,400. No visitor credentials or model downloads are needed. The site stores no transcripts; recent turns stay in page memory until reset/reload. Free use is bounded by shared request caps and Cloudflare’s quota; source excerpts remain available when inference is unavailable. See [backend setup and boundaries](backend/README.md).

The app allows 6 AI requests/minute and 40/UTC day per network, plus 200/UTC day globally. The network allowance supports multi-turn conversations; the global cap and the Cloudflare Free quota remain unchanged. Provider availability and latency apply. A pending response shows typing and progress; an unavailable or capped service shows a labeled portfolio fallback. Visitors need no credentials, login, model files or WebGPU. The public endpoint and exact CSP origin are configured in `data/chat.json` and both pages.

Conversation and enquiry drafts remain in page memory. No transcript storage or analytics is added. D1 stores only daily network hashes and counters with short expiry; these are pseudonymous, not guaranteed anonymous. Cloudflare processes hosted questions and may retain operational metadata under its data policy. The chat privacy disclosure explains the bounded recent context. Do not submit confidential information. The guide has no tools and cannot send messages or access accounts. Dialogs pause background graphics; reduced-motion preferences are respected.

Project enquiries can open a WhatsApp draft for the visitor to review and send. WhatsApp necessarily exposes the destination number. LinkedIn is also available. The optional email route uses Web3Forms and an opaque public form key in data/contact.json; the recipient address is never needed in shipped HTML or JavaScript. The recipient’s Web3Forms account and project enquiry form are configured. Email controls only appear when the opaque public form key is present. Check inbox delivery independently from the relay’s acceptance response. The public key is a routing identifier, not a secret; provider spam protections and quotas apply. Sending email shares the visitor’s submitted fields with that provider, as disclosed in the form. Only send labeled contact tests when explicitly requested by the owner.

Removing a recipient address from the current served files cannot remove earlier public Git history or third-party caches. Do not claim absolute secrecy or comprehensive abuse prevention from a static site.

Run `node --test tests/*.mjs` on Node 24+ for retrieval, citation safety, contact payloads, actual SQLite counter constraints, request limits, endpoint validation, source-ID validation, cancellation and provider-failure fallbacks. Mocked inference tests do not prove Cloudflare deployment or model availability; test genuine hosted inference separately after owner activation.

## Motion and enquiry refinement — 18 December 2026

The personal hub adds a staged typographic entrance, ambient particles and light, a moving interests band, pointer-responsive profile cards, section reveals, active navigation, orbiting lab labels and a new contact sculpture. Motion pauses offscreen, when the document is hidden, while a dialog is open, and through the global motion control. Reduced-motion styles keep content immediately visible. Experience scripts and styles are local; no new libraries are introduced. AgentPilot links from the latest main branch are preserved.

Both enquiry dialogs share a split illustrated layout on desktop and a single-column layout on phones, with topic shortcuts, live character counts, focused-field feedback, explicit email/WhatsApp actions, sending state and error/success panels. Forms do not persist drafts. The mobile contact shortcut is compact to leave primary page actions accessible. Enter sends a chat question; Shift+Enter inserts a newline. Stop, clear, closing the chat and page navigation abort browser requests and discard stale replies. Browser history restoration returns to instant facts. The server has a response deadline; an upstream inference may still finish after a client cancellation, so counter limits apply before every attempt.

The owner explicitly requested test mail in this session. A labeled personal-site test reached Gmail before this refinement. Release verification records separately document the final live tests; do not treat provider acceptance alone as inbox delivery.

## Products and fixed site navigation — 21 December 2026

Both profiles feature Agent Workbench and AgentPilot in a Products section, with original CSS workflow illustrations labeled as concepts. The portfolio contains fuller descriptions, setup/scope disclosures, source links and the AgentPilot workspace route; the personal hub uses shorter introductions. Existing `#agent-workbench` and `#lab-agentpilot` anchors remain available. `agent-workbench/` retains the previously published guide content.

Facts were checked against Agent Workbench e57ca0802fcac5ee2ddc107cfeadf2f66e7e5aad and AgentPilot 62acec29584caddb49a51c1dc4d66e226cb51bfa. Portable workbench instructions are distinct from its optional OpenAI Agents SDK runtime. AgentPilot's local companion, installed model and supervised actions are distinguished from its public website; local chat history is unencrypted. Chat knowledge carries both projects and resolves Agent Workbench names with spaces or hyphens.

`family-nav.css` and `family-nav.js` provide fixed headers, a site/product switcher, scroll progress, mobile menu handling and visibility-aware product entrances. The same navigation assets are applied to the GitHub Pages Workbench guide and the owned AgentPilot landing/workspace pages. Existing audiences, companion connection logic, downloads and enquiry routes are preserved. Motion honors reduced-motion preferences and pause controls.

### Distinct cinematic openings

`cinematic.css`, `cinematic.js`, and `scene.js` give the personal page a brass monogram sculpture and the portfolio a layered mobile/model composition. These are original conceptual illustrations; the device uses the existing FintechFlow demo image. No additional library or remote media is required. Motion pauses for overlays, hidden pages, offscreen hero decorations, and the global pause/reduced-motion controls; narrow/coarse-pointer WebGL animation is capped near 30fps.

Ordinary page links, including chat sources and activity links, navigate in the same tab so browser Back works. AgentPilot uses `https://premsinghsodha7.github.io/agentpilot/`. Workbench and AgentPilot have dedicated SVG favicons. WhatsApp enquiry handoff remains an explicit, unsent draft.

### Clear page hierarchy

The personal page focuses on an introduction, compact social links, products, writing, and contact. Its public GitHub activity remains automatically refreshed inside an expandable panel. The portfolio uses literal section names and shows selected AI/mobile projects first. Additional projects, platform details, model/API lists, and upstream contribution evidence remain available in native expandable sections. Project filters search the entire collection, and direct links open any enclosing panels. `clarity.css` and `clarity.js` implement this presentation layer.

### Product and project previews

`catalog.css` styles readable product workflow illustrations, full-image links for existing demo/repository previews, and short descriptions headed by project names. Illustrations are labeled; existing offline/simulator and repository-preview provenance is retained. The upstream logo grid and attribution note sit outside the contribution drawer and remain visible when pull-request details are collapsed. No chat, contact, filtering, or hero behavior is changed.
