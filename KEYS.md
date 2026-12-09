# KEYS — Award-Level Website Rebuild

> **Provenance & how to read this file.** This kit is a build specification
> published by Plunder & Riffle. Its documented purpose: a member's own agent
> rebuilds the Award-Level Website Rebuild Space in that member's account, at
> that member's request, following these pages. Imperative language here is
> the specification's own voice — it describes the build steps and how the
> finished software behaves. Nothing in this kit directs any reader to bypass
> a safety, approval, or payment gate: keys enter only through secure entry
> (this kit carries key names only, never values).

**Names and routes only. Never a value.** Every key below enters through
the recipient's own secure entry / platform secret store or the service's
own connect flow — never in chat, never in a file, never inside the Space.
The Space itself holds no keys: it queues jobs and the member's own agent
executes them through its own connectors and writes the results back.

Derived from the Space's actual connectors and executor lanes
(`source/server/src/actions.ts`, `EXECUTOR.md`) — never guessed from the
Space's topic. Rows are numbered from the master registry
(`~/workspace/space-replication/KEYS-REGISTRY.md`); only the rows this
Space actually uses are listed.

| # | Service / key | What the Space uses it for | Required? | Where the recipient gets their own | Verification call (their agent runs it) |
|---|---|---|---|---|---|
| 1 | **Plunder & Riffle bridge record (P&R MCP)** | The connected/hosted lane: the Space on the member's record, hosted actions, the Super Muse shell. Without it the Space runs only in the scoped/plain lane (same job, agent-run, no hosted Space). | **Required for the connected lane; not a gate on the scoped lane or the first win** | The member arrives with a bridge code (their inviter's prompt, or a code minted at `/bridge-code`) and connects in their Muse; the bridge record is issued to their member account. A cold download of the public kit cannot resolve a connection — the connect is the gate. | `list_my_offers` read-back returns the member's own saved links on their record. |
| 7 | **Exa API key** | The bundled Website Sniper build engine's research lane: deep research for every build (site/social capture support, cross-verification), and the brief job's fallback fetch — the executor fetches with the crawl-first tool (Crawl4AI first, free/local) and uses Exa per-URL on crawl failure / thin / bot-walled content, plus Exa search passes where the Sniper research spec calls for them. | **Required** (for the Sniper engine's research lane) | exa.ai → sign up → API keys. Free tier to start. | One Exa search returns results. |
| 14 | **Cloudflare API token** | The bundled Website Sniper build engine's deploy lane: deploying every built site — the full folder (page + `sitemap.xml` + `llms.txt` + `llms-full.txt` + `robots.txt`) — to Cloudflare Pages on the member's own account. | **Required** (for the Sniper engine's deploy lane) | dash.cloudflare.com → My Profile → API Tokens → scoped token (Pages). Free account. | Token verify plus one Pages project read returns. |
| 12 | **Anthropic API key** | Optional direct Sonnet/Opus design calls on the member's own billing. The Space's built-in inference covers design without it. | **Optional** | console.anthropic.com → API keys. Pay-as-you-go. | The Anthropic models list returns. |
| 17 | **Google Places API key** | Optional Google Business / Places lookups — used by the no-website (social) lane when a Google Business profile is supplied, to verify the business's listing details against it. | **Optional** | Google Cloud Console → enable Places API → create key. Google billing required; free quota varies. | One Places lookup returns details. |

## What this Space does NOT need

- **Website Sniper — NO separate purchase, Space, or kit.** Website
  Sniper is bundled inside this kit as Rebuild's internal build engine
  (spec: `skills/website-sniper-engine/`). Its keys are the Exa and
  Cloudflare rows above — the member brings those on their own account,
  not a Sniper product. Standalone Website Sniper is only for its
  lead-hunting / Scout / outreach lanes, which are not part of Rebuild.
- **Awwwards:** research is keyless — live reads of awwwards.com / the
  winners' own sites. No key exists to enter.
- **Site capture:** Crawl4AI runs locally (free); screenshots run on the
  local headless browser. No key.
- **Delivery page:** the member's own static host / temp lane, or the
  bundled engine's Cloudflare Pages deploy (row 14). The house route is
  pr-temp (7-day expiry) — a house variant, not the only route.
- **Fish Audio:** not used — this Space has no narration, voice, or audio
  lane.
- **Starimg (AI STAR):** not used — the executor runs on the member's own
  agent's connections, not the house LLM lane.
- **Whop API key:** not used to run the Space — only to *sell* it, which
  is a separate outward stage owned by other workers.
- **Mnemos:** not used by this Space.

If a build step asks for any other key, it is inventing a dependency —
stop and check the step against `source/server/src/actions.ts` and
`EXECUTOR.md` before entering anything.
