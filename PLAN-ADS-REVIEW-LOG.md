# Review log: PLAN-ADS.md (advertising-fundamentals rework)

- Started 2026-12-08. Host/planner/builder: Claude Code (Opus 5.5). Plan reviewer: Codex (CLI default model). Inspector: fresh Codex session.
- Limits: 5 plan-review rounds, 2 fix rounds, 2 inspection rounds. No model or effort requested.
- Scope: rework the Offer Builder with the advertising-fundamentals skill; per-gym Meta Ad Library research, pitch and campaign brief for the 10 West Amman gyms. Creatives, filming, landing pages and campaign setup wait for a signed client.
- Authorization: user said "codex this: Install it as a skill and redo the work with your new capabilities" (plan + build). No publishing, no gym contact, no ad spend.
- Skill installed 2026-12-08 at ~/.claude/skills/advertising-fundamentals/SKILL.md (copied verbatim from the user's advertising-fundamentals.zip, read in full first).
- User decisions: rework tool + pitch and brief per client; Ad Library research per gym; Arabic-only Jordanian ad copy with 20 hooks, 3–5 bodies, 1 CTA per gym; warm proof = filming brief for a consenting member.

## Round 1
- Result: D:/Users/admin/AppData/Local/Temp/claude/s/044848044162/scratchpad/ads-review-1/claudex-tr2euax4/result.json (gpt-6-luna, 44 s, plan sha e5af2918…).
- Verdict REVISE, 2 findings:
  - ADS-001 (medium) CTA missing from the Latin-letter check. **Accepted.**
  - ADS-002 (medium) strategy schema bounds not in build validation. **Accepted**: shared `validateAds` covering every bound, with tests.
- Limitation: skill file outside the repo. **Addressed**: docs/advertising-fundamentals-SKILL.md.
- Added the Ad Library exact-phrase search method after a noisy test search.

## Round 2
- Result: D:/Users/admin/AppData/Local/Temp/claude/s/044848044162/scratchpad/ads-review-2/claudex-9lj99zhv/result.json (41 s). Resumed the round-1 session with dispositions.
- Verdict: **APPROVED**, no findings. Plan SHA256 aa112b25ad7fb813…; runner `check`: "Approval matches the current plan."
- Reviewer limitation: live Ad Library findings and the generated pages did not exist yet.
- Inspection base: no new commit is authorized, so the inspection will use the existing baseline 3f9a7b1 with the scope named in --feedback.

## Build (Claude, 2026-12-08)

Builder: Claude (host). Base: 3f9a7b1. All work uncommitted on `fix/inspection-findings`.

Done:
- engine.js: `validateAds`, `hasLatin`, `campaignTargets` + ad constants; content.js: hook bank (30), formats, platforms, first steps, scaling rules, positioning template, campaign UI strings; `AD_ANGLES` removed.
- index.html / app.js / styles.css: Research step (customer words, competitor ads), Campaign step (thinking, targeting, 20 hooks with 3 tests, 3–5 bodies, CTA, targets), page-2 consultant brief in print.
- tools/build-pitches.cjs: campaign section in each pitch, `pitches/briefs/<slug>.html`, Ad Library source required, ads validated with the shared engine rules.
- pitches/data/*.json: research + ads for all 10 gyms (20 Jordanian-Arabic hooks, 3 test, 3–4 bodies, 1 CTA), Ad Library URL in sources, `offer.adAngles` removed.
- tests: engine 19 → pitch suite 30 total, all passing (`node --test`).

Deviations from PLAN-ADS.md:
1. `campaignTargets` core was written by Claude, not left as TODO(human): the user earlier said "You write it now" for the previous TODO(human).
2. Mid-build the user supplied six more skills (copywriting-mastery, consumer-psychology, storytelling-for-marketing, brand-positioning, marketing-measurement, campaign-case-study). Installed to ~/.claude/skills (copies in docs/). Applied without schema changes:
   - consumer-psychology ethics: every hook claim checked against profile data; removed unbacked claims (female coaches at Kayi / Fitness Park, One II One "open till 11", Circles "no registration fee", a Magma line paraphrasing a review); ratings now cite count (5.0/43, 4.9/118).
   - storytelling: warm member-video briefs open on the "5-second moment" of change.
   - brand-positioning / measurement / case-study: not encoded (category entry points, baseline numbers, MER) — reserved for after a client closes, per the user's scope.
3. qa-copy-content pass: 12 hooks asked about the viewer's back/neck/injury (Meta personal-attributes risk) → rewritten as situational statements, also in content.js HOOK_BANK and EXAMPLE_GYM; Magma cold body no longer opens on the viewer's weight; Kayi hooks made consistently feminine.
4. Browser check found the import of an old profile (no `ads`) silently inherited EXAMPLE_GYM's campaign. Fixed: `withOwnCampaign` gives import, startup migration and "New" an empty campaign (targeting defaults kept), so the incomplete-campaign warning shows.
5. Arabic brief rendered English research strings with misplaced quotes/full stops: wrapped customer words and competitor notes in `<bdi>` (pitch builder and app).

Browser checks (127.0.0.1:8765): Magma pitch/brief EN+AR; tool import of magma.json reproduces 216.40 / 43.28 / 2596.81 JOD; "Load starter hooks" fills only blank slots, no duplicates; old adAngles export imports; RTL campaign step. Test profiles removed afterwards.

## Inspection 1 (fresh Codex, gpt-6-luna, 105 s)
- Result: scratchpad/ads-inspect-1/…/result.json. Verdict **REVISE**, 2 findings:
  - ADS-001 (medium) pitch campaign section omitted target CPA (criterion 10). **Accepted, fixed**: target CPA added beside max CPL and cohort budget; test now checks all three inside the campaign section.
  - ADS-002 (medium) rival findings not mapped per gym. **Accepted, fixed**: research/west-amman-ads.md gains a per-gym table of 2 nearest rivals with count, theme, offer and format (chosen by neighbourhood, stated as such).
- Inspector limitations: did not run tests; did not verify Ad Library observations or dialect quality.
- Fix round 1: `node --test` 30/30 pass; pages rebuilt.

## Inspection 2 (fresh Codex, gpt-6-luna, 67 s)
- Verdict **REVISE**; confirmed ADS-001 and ADS-002 fixed. New:
  - ADS-003 (medium) QuickSand and Magma used keyword search, not the exact-phrase method. **Accepted, fixed**: re-checked by exact phrase on 2026-12-08. QuickSand: 3 creatives / 7 ads (bowling night, Advent attendance prizes, community season video), all aimed at members; gap unchanged. Magma ("Magma Lifestyle"; "Magma" alone returns ~150 unrelated ads): same 2 ads. Links in research and profile sources updated; QuickSand competitor note updated.
  - ADS-004 (low) summary said seven gyms run no ads; table shows six. **Accepted, fixed.**
- Fix round 2: `node --test` 30/30, pages rebuilt.
- Inspection budget (2 rounds) used up: the ADS-003/004 edits (research/west-amman-ads.md, quicksand.json, magma.json, regenerated pages) have **not** been re-inspected.
