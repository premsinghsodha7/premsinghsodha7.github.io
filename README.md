# Prem Singh — personal hub and engineering portfolio

- Personal hub: https://premsinghsodha7.github.io/
- Engineering portfolio: https://premsinghsodha7.github.io/portfolio.html

Static HTML, CSS, JavaScript, and self-hosted Three.js on GitHub Pages. Publish through normal pull requests to the protected main branch. No build step or credentials are needed to serve the website. Use a local static HTTP server for development.

## Two distinct destinations

The warm personal hub focuses on Prem, profile links, writing, current interests, a compact AI-lab spotlight, and automatically refreshed public upstream activity. Its introduction has an original orbital identity sculpture and monogram.

The navy engineering portfolio contains five Applied AI Engineering Lab projects, seven mobile projects, five mobile platform views, an eight-provider API explorer, AI system design topics, chat and coding tools, fourteen upstream contribution cards, professional experience, and engineering approach. Portfolio details are not duplicated on the personal hub.

## Content and provenance

Professional employment history remains unchanged from the previously supplied resume. Do not add numeric years-of-experience claims or invented employment, achievements, benchmarks, qualifications, or metrics. Prem explicitly confirmed hands-on Python, OpenAI, Claude, Gemini, DeepSeek, GLM, LangChain, and Ollama in this session. Additional ecosystem tools are labeled as exploration. Swift/iOS descriptions discuss the platform ecosystem and framework interoperability rather than claiming complete shipped iOS host apps.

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

Keep data/projects.json, data/ai-projects.json, data/providers.json, and data/contributions.json aligned with rendered HTML. Change the version in both pages and 404.html when publishing new assets. edition.css and edition.js implement the distinct page layouts and workbench controls over the shared foundation.

Check both pages at desktop, tablet, 390px and 320px widths; project filters; five platform views; eight provider panels and code disclosures; three contribution filters; mobile menus; global pause; static graphics; and local asset/fragment references. UI screenshots and offline smoke checks do not establish live-model quality or production acceptance.

## Private-by-design insights and enquiries

Both sites include instant sourced quick facts plus optional on-device AI. WebLLM 0.2.89 is self-hosted under Apache 2.0; the selected SmolLM2-360M-Instruct q4f32 model artifact is pinned to revision 1e6b2ca3684e2bc8a6d39eb36e8d6cd51eb12bda. Visitors explicitly enable the roughly 210 MB model download plus runtime. WebGPU and a capable device are required. Model downloads go to Hugging Face and the upstream runtime host; chat text stays in the browser. The model selects one or two retrieved fact IDs using constrained JSON. Only the original published facts and allowlisted links are rendered; generated prose is never displayed. Selection can still be irrelevant. Quick facts remain available without the model. The AI has no tools, message-sending ability, or credentials. CSP restricts resource origins; the model worker permits only fixed static downloads. Dialogs pause background graphics to reduce GPU contention.

Conversation and enquiry drafts are held in page memory, not local storage. Downloaded model files may be cached; the privacy disclosure includes reset and model-cache removal controls. Responses use textContent, and citation links are checked against an allowlist. No analytics or chat transcript backend is added.

Project enquiries can open a WhatsApp draft for the visitor to review and send. WhatsApp necessarily exposes the destination number. LinkedIn is also available. The optional email route uses Web3Forms and an opaque public form key in data/contact.json; the recipient address is never needed in shipped HTML or JavaScript. The recipient’s Web3Forms account and project enquiry form are configured. Email controls only appear when the opaque public form key is present. Check inbox delivery independently from the relay’s acceptance response. The public key is a routing identifier, not a secret; provider spam protections and quotas apply. Sending email shares the visitor’s submitted fields with that provider, as disclosed in the form. Only send labeled contact tests when explicitly requested by the owner.

Removing a recipient address from the current served files cannot remove earlier public Git history or third-party caches. Do not claim absolute secrecy or comprehensive abuse prevention from a static site.

Run `node --test tests/assistant-core.test.mjs` for retrieval, citation URL safety, WhatsApp encoding, and email payload checks. Test actual model load/generation separately on a WebGPU browser; successful local output is not a model-quality benchmark.

## Motion and enquiry refinement — 18 December 2026

The personal hub adds a staged typographic entrance, ambient particles and light, a moving interests band, pointer-responsive profile cards, section reveals, active navigation, orbiting lab labels and a new contact sculpture. Motion pauses offscreen, when the document is hidden, while a dialog is open, and through the global motion control. Reduced-motion styles keep content immediately visible. Experience scripts and styles are local; no new libraries are introduced. AgentPilot links from the latest main branch are preserved.

Both enquiry dialogs share a split illustrated layout on desktop and a single-column layout on phones, with topic shortcuts, live character counts, focused-field feedback, explicit email/WhatsApp actions, sending state and error/success panels. Forms do not persist drafts. The mobile contact shortcut is compact to leave primary page actions accessible. Enter sends a chat question; Shift+Enter inserts a newline. Interrupted model workers terminate to avoid overlapping GPU jobs; browser history restoration returns to quick facts, and slow jobs fall back to published facts.

The owner explicitly requested test mail in this session. A labeled personal-site test reached Gmail before this refinement. Release verification records separately document the final live tests; do not treat provider acceptance alone as inbox delivery.
