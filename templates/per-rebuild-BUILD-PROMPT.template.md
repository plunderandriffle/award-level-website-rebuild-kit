# BUILD-PROMPT — Award-Level Website Rebuild #{{REQUEST_ID}}

> Generic agent-handoff skeleton. Generate one completed prompt per delivered rebuild from that rebuild's Space record only. Replace every placeholder from the record; delete any section the record cannot support and name the gap instead of inventing content.

## Handoff identity

- Member site: {{SITE_URL}}
- Lane: {{SOURCE_TYPE}} (`website` = rebuild of an existing site; `social` = first website for a business with no site — member site above is then the primary social profile)
- Social sources (social lane only; delete for website lane): {{INSTAGRAM_URL}} · {{FACEBOOK_URL}} · {{GOOGLE_URL}}
- Business (social lane only): {{BUSINESS_NAME}} — {{LOCATION}}
- Niche: {{NICHE}}
- Space record: Award-Level Website Rebuild request #{{REQUEST_ID}}
- Record status: {{STATUS}}
- Brief approved at: {{APPROVED_AT}}
- Delivered review page: {{DELIVERY_URL}}
- Verify score: {{VERIFY_SCORE}}/100

You are the member's own agent. Rebuild this design on the member's own site and stack. Use this prompt, the approved brief, the captured facts, and the packaged reference implementation together. Do not invent facts, claims, prices, testimonials, ratings, hours, descriptions, or design details that are not in this record.

## What to build

{{ONE_PARAGRAPH_BUILD_TARGET_FROM_APPROVED_BRIEF}}

The current site and the rebuild differ in these record-supported ways:

{{NUMBERED_DIFFERENCE_LIST_FROM_BRIEF_AND_VERIFY_NOTES}}

## Approved brief — verbatim record

{{APPROVED_BRIEF_VERBATIM}}

## Captured member site

### Capture summary

{{CAPTURE_SUMMARY}}

### Band map

{{CAPTURE_SECTIONS_IN_ORDER_WITH_HEADINGS_AND_NOTES}}

### Captured stack notes

{{CAPTURE_STACK_NOTES}}

## Awwwards references and design DNA

For each of the three references, include:

### {{REFERENCE_1_TITLE}}

- Site: {{REFERENCE_1_URL}}
- Awwwards source: {{REFERENCE_1_SOURCE_URL}}
- Awards: {{REFERENCE_1_AWARDS}}
- Palette: {{REFERENCE_1_PALETTE_OR_NAMED_EVIDENCE_GAP}}
- Stack: {{REFERENCE_1_STACK}}
- Design DNA / notes: {{REFERENCE_1_NOTES}}

### {{REFERENCE_2_TITLE}}

- Site: {{REFERENCE_2_URL}}
- Awwwards source: {{REFERENCE_2_SOURCE_URL}}
- Awards: {{REFERENCE_2_AWARDS}}
- Palette: {{REFERENCE_2_PALETTE_OR_NAMED_EVIDENCE_GAP}}
- Stack: {{REFERENCE_2_STACK}}
- Design DNA / notes: {{REFERENCE_2_NOTES}}

### {{REFERENCE_3_TITLE}}

- Site: {{REFERENCE_3_URL}}
- Awwwards source: {{REFERENCE_3_SOURCE_URL}}
- Awards: {{REFERENCE_3_AWARDS}}
- Palette: {{REFERENCE_3_PALETTE_OR_NAMED_EVIDENCE_GAP}}
- Stack: {{REFERENCE_3_STACK}}
- Design DNA / notes: {{REFERENCE_3_NOTES}}

## Design Engine provenance to hold

- Contract: {{DESIGN_ENGINE_CONTRACT_PATH}}
- Contract version: {{DESIGN_ENGINE_CONTRACT_VERSION}}
- Trade sheet: {{DESIGN_ENGINE_TRADE_SHEET}}
- Captured token palette: {{DESIGN_ENGINE_TOKEN_PALETTE}}
- Kit components used: {{DESIGN_ENGINE_KIT_COMPONENTS}}

Hold the named Design Engine contract. Build only from its kit tokens and components. Do not introduce new hex values, fonts, radii, or shadows in the page layer. Keep one accent and one primary action per screen.

## Delivered output files in this package

- `BUILD-PROMPT.md` — this handoff prompt.
- `rebuild/` — {{DELIVERED_OUTPUT_FILES_VERBATIM_FROM_RECORD_AND_PACKAGE_MANIFEST}}

On the member's production stack, produce the equivalent page/template, styles, client interaction code, and framework components needed to reproduce the packaged reference faithfully. Preserve any record-stated behavior boundaries; do not silently turn a preview-only interaction into a live submission path.

## Finish-gate record from the delivered rebuild

{{FINISH_GATE_CHECKS_WITH_ID_STATUS_AND_DETAIL}}

## SEO gate record from the delivered rebuild (Website Sniper build engine)

- Build engine: {{SEO_GATE_BUILD_ENGINE}} (Website Sniper — bundled inside the Rebuild kit; no separate Sniper product is involved)
- Scanner: {{SEO_GATE_SCANNER}} (house seo-gaps — the same scanner SEO Audit Stage runs)
- Original score: {{SEO_GATE_ORIGINAL_SCORE}}/100 (website lane: the original site's baseline recorded with the brief; social lane: the absolute bar, 80)
- Rebuild score: {{SEO_GATE_REBUILD_SCORE}}/100 (grade {{SEO_GATE_REBUILD_GRADE}})
- Category scores: {{SEO_GATE_CATEGORY_SCORES}}
- Companion files shipped: {{SEO_GATE_COMPANION_FILES}} (`sitemap.xml`, `llms.txt`, `llms-full.txt`, `robots.txt` — reachable beside the delivered page)
- Schema types on the delivered page: {{SEO_GATE_SCHEMA_TYPES}}
- Sniper self-audit core failures: {{SEO_GATE_CORE_FAILURES}}
- SEO checks: {{SEO_GATE_CHECKS_WITH_ID_STATUS_AND_DETAIL}}

On the member's production stack, the adaptation must hold this gate too: re-run the seo-gaps scanner on the production result and confirm it scores at or above the original score above, with the same companion files and schema shipped.

## 6-Lever gate record from the delivered rebuild (6-Lever Obsession Audit)

- Method: {{LEVER_GATE_METHOD}} (6-Lever Obsession Audit — the delivered page audited as a cold, impatient first-time stranger)
- Audited URL: {{LEVER_GATE_AUDITED_URL}}
- The ONE action the original page wants: {{LEVER_BASELINE_ONE_ACTION}}
- Original total: {{LEVER_GATE_ORIGINAL_TOTAL}}/60 (website lane: the original site's 6-Lever baseline recorded with the brief; social lane: the absolute bar, 36)
- Rebuild total: {{LEVER_GATE_TOTAL}}/60
- Per-lever original → rebuild: {{LEVER_PER_LEVER_ORIGINAL_TO_REBUILD_WITH_EVIDENCE_AND_LEAK}}
- Ranked fixes (Score → Exact Leak → Concrete Fix): {{LEVER_GATE_FIXES_RANKED}}

On the member's production stack, the adaptation must hold this gate too: re-audit the production result with the 6-Lever Obsession Audit and confirm its total is at or above the original total above, with TRY and CHOOSE each at or above 6.

## Verify checklist — re-run on your side

Do not call the production adaptation done until you have rerun and recorded each item:

- [ ] Compare the production result section by section against the approved band map and rebuild plan.
- [ ] Render and inspect full-page screenshots at 360 / 768 / 1024 / 1440 / 1920; confirm no horizontal overflow, clipped text, broken images, or JS errors.
- [ ] Run WCAG AA contrast checks on every text element and fix every failing pair using contract tokens only.
- [ ] Run axe-core and reach zero critical, serious, and moderate violations.
- [ ] Audit every name, number, price, claim, and line of copy back to the capture in this prompt; remove anything that does not trace.
- [ ] Audit the implementation for kit tokens/components only: no new hex values, fonts, radii, or shadows in the page layer; one accent; one primary action per screen.
- [ ] Confirm banned defaults are absent: no gradients, glow, stacked shadows, pink/purple, retired Ink skin, generic cream-serif treatment, or identical SaaS card grid.
- [ ] Confirm motion follows the brief and `prefers-reduced-motion` is respected.
- [ ] Confirm no Awwwards screenshots or assets were republished and the result is an original adaptation, not a copy of a reference site.
- [ ] Re-run the house seo-gaps scanner on the production result: score at or above the SEO gate's original score, all four companion files (`sitemap.xml`, `llms.txt`, `llms-full.txt`, `robots.txt`) shipped and reachable, LocalBusiness-subtype + FAQPage schema present and matching the visible FAQ, and the Website Sniper self-audit clean (zero core failures).
- [ ] Re-audit the production result with the 6-Lever Obsession Audit (identical method to the gate record above): total at or above the original total, TRY and CHOOSE each at or above 6, every lever scored from the page itself with evidence + exact leak, and a concrete fix recorded for any lever under 6.
- [ ] Record the production verify score, notes, and honest shortfalls for the member before asking the member to approve deployment.

## Known evidence gaps and shortfalls

{{EVIDENCE_GAPS_AND_VERIFY_SHORTFALLS_FROM_RECORD}}
