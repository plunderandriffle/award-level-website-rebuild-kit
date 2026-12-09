---
name: website_sniper_engine
description: The Website Sniper build engine bundled inside the Award-Level Website Rebuild kit — the SEO/AEO/LLM plumbing standard every rebuild (and every first site for a no-website business) is built to, plus the deterministic self-audit that must pass with zero core failures before delivery. Bundled — no separate Website Sniper purchase, Space, or kit is required.
---

# Website Sniper Build Engine (bundled inside Award-Level Website Rebuild)

**You do NOT need Website Sniper as well.** Website Sniper is not a
companion product for this kit — it is Rebuild's *internal build engine*,
and this folder is its complete specification. A member who buys the
Award-Level Website Rebuild kit gets this engine inside it. Standalone
Website Sniper exists for its own lead-hunting lanes (No Website Scout,
Weak Website Hunt, Grand Openings, outreach) — none of those are part of
Rebuild, and none are needed to run Rebuild.

Source of truth in the built Space: the rebuild executor assignment and
the SEO-gate enforcement in `source/server/src/actions.ts`
(`seoGateShape`, `REQUIRED_SEO_CHECKS`, the Sniper self-audit step
SEO-1). This file restates that spec so a builder on any platform builds
to the same standard.

## The plumbing standard — every build ships all of it

1. **Technical head:** unique title + meta description, canonical, exactly
   one H1, semantic landmarks, lean fast single-file build (the delivered
   page's performance is one of the five scored categories — a slow
   rebuild loses the gate).
2. **LocalBusiness schema:** JSON-LD with the SPECIFIC trade subtype for
   the niche (e.g. `RoofingContractor`, `Plumber`, `Dentist`,
   `Restaurant` / `FoodEstablishment` for a food truck) — a bare
   `Organization` never passes. Carries the business's real NAP, hours,
   and geo only where the capture verifies them; `aggregateRating` ONLY
   if a verified rating exists in the captured record — never invent
   one. For the social lane, `sameAs` lists the real Instagram/Facebook
   URLs, and food-truck fields (`servesCuisine`, `priceRange`) appear
   only where the social capture verifies them.
3. **FAQPage schema:** JSON-LD whose questions match a VISIBLE FAQ
   section (5+ real Q&As drawn from the business's actual services)
   word-for-word, plus at least 3 question-shaped H2/H3 headings (AEO).
4. **Companion files** — all shipped and reachable beside the delivered
   page at `<delivery-root>/`:
   - `sitemap.xml` — lists the delivered page URL.
   - `llms.txt` — business name, services, contact, FAQs.
   - `llms-full.txt` — the full page text in markdown.
   - `robots.txt` — explicitly Allows the AI crawlers (GPTBot,
     OAI-SearchBot, ChatGPT-User, ClaudeBot, Claude-Web, PerplexityBot,
     Perplexity-User, Google-Extended, Applebot-Extended, anthropic-ai)
     and carries the Sitemap line.
5. **Local consistency:** business name, service area, phone, and social
   links identical everywhere on the page and in the schema — this
   matters most for the no-website lane, where the new site is the
   business's first canonical record.

## The Sniper self-audit (step SEO-1 — deterministic, zero core failures)

Run the self-audit over the built HTML + companion files before the
seo-gaps re-scan. Categories: Technical / Content / AI Readiness /
Local / Performance. Zero CORE failures is required; fix and re-audit
until clean. Core failures include:

- missing title / meta description / canonical
- not exactly one H1
- no LocalBusiness-subtype schema, or no / mismatched FAQPage schema
- missing `llms.txt`
- `robots.txt` blocking, or not naming, the AI crawlers
- an invented rating anywhere in the schema or copy

## How the engine meets the SEO gate

After the self-audit is clean, the delivered page is re-scanned with the
house **seo-gaps** scanner (bundled at `skills/seo-gaps/` — the same
scanner SEO Audit Stage runs, never forked). The server then refuses
`recordRebuildResult` unless:

- the seo-gaps rebuild score is **at or above the original site's
  baseline** (website lane) or **at or above the absolute 80/100 bar**
  (no-website / social lane),
- all four companion files are present,
- `schemaTypes` includes a LocalBusiness-family type and `FAQPage`,
- the Sniper self-audit `coreFailures` list is empty, and
- every required SEO check (see `ACTIONS.md` § `recordRebuildResult`)
  is present with status `pass`.

The gate blocks; it does not advise. A build that cannot clear it is a
failed job with the real reason — never a shipped substandard page.
