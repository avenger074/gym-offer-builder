# Plan — West Amman gym pitches (10 gyms)

## Context
The consultant (the user) runs the Gym Offer Builder (`index.html`, `engine.js`, `content.js`, `app.js`; plan in `PLAN.md`) with gym-owner clients. They now want pitch-ready material for 10 real West Amman gyms. Each pitch offers the gym a Grand Slam Offer aimed at young professionals (about 23–35, desk jobs) who don't go to gyms and want to lose weight or build a better physique.

Research is done. It is in `research/west-amman-gyms.md`: public sources, Google Maps signals as of 2026-12-07, the shortlist criteria, and 10 shortlisted gyms plus reserves.

**User decisions:**
- 10 gyms, with deeper research per gym.
- Each gym gets a **bilingual pitch page and an importable tool profile (JSON)**.
- Estimates are clearly labelled, because no gym publishes prices.

## Claudex loop setup
- Host and builder: Claude Code. Plan reviewer: Codex. Final inspector: a fresh Codex session.
- Rounds: up to 5 plan-review rounds, 2 fix rounds and 2 inspection rounds. No model was requested, so each CLI uses its default.
- `PLAN_FILE`: `PLAN-PITCHES.md`. `LOG_FILE`: `PITCHES-REVIEW-LOG.md`.
- Authorization: the user asked to "research … and build the plans and offers", which covers planning and building.
- No external publishing and no messages to gyms.

## Goal and acceptance criteria
1. **Ten tool profiles.** `pitches/data/<slug>.json` holds one file per shortlisted gym. Each file:
   - has the **same schema as `EXAMPLE_GYM`** (`content.js`), so the existing "Import JSON" button loads it unchanged;
   - adds a `meta` block and a `pitch` block. `mergeDefaults` keeps extra keys, so these survive an import.
   - `meta` holds:
     - `slug`, `researchDate`;
     - `sources` (URLs, at least 1);
     - `estimated` (a list of the data paths that are estimates; it must include every `gym.*` and `tiers.*` money/rate field);
     - `confirmed` (an empty list until the owner confirms numbers).
   - `pitch` holds the bilingual (`en`/`ar`) per-gym text:
     - `found`: 2–4 public signals with sources;
     - `opportunity`: 2–3 points;
     - `angle`: one line on why this offer fits this gym;
     - `rollout`: 3 steps for the first 90 days;
     - `questions`: 3–5 numbers to confirm in the meeting.
2. **Every profile is valid against the engine:**
   - all 3 tiers return `tierEconomics(...).valid === true`;
   - `valueScore(value).valid === true`;
   - the guarantee id exists in `GUARANTEES`;
   - at least 8 objections, at least 2 bonuses, exactly 3 ad angles, and every list id exists in `content.js`;
   - **no tier is below the gym's own `minMarginPct`**, so every proposed price passes its own margin floor;
   - the hero tier has `allowableCac ≥ 15 JOD`, so paid acquisition is feasible.
3. **Pricing is anchored to the research bands** in `research/west-amman-gyms.md`:
   - mid-tier gyms: the hero programme `P` is 1.6–2.6 × an estimated monthly price of 40–60 JD;
   - premium gyms (QuickSand, Magma): `P` is 1.6–2.6 × an estimated 90–120 JD;
   - continuity `M` is within ±25% of the estimated monthly price.
   A test enforces these bands using `profile.monthlyPrice`.
4. **Ten bilingual pitch pages,** `pitches/<slug>.html`, are generated (not hand-written) by `tools/build-pitches.cjs`. The script reads the JSON plus `content.js` and `engine.js`, so the numbers always match the tool. Each page has these sections:
   1. Cover: gym name, area, date, prepared by.
   2. What we found (public signals, with source links).
   3. The opportunity: young professionals not going to gyms.
   4. The offer: MAGIC name, dream outcome, hero tier, 3 tiers, stack with total value, bonuses, guarantee, scarcity, local logistics.
   5. The economics (per tier): package margin, margin %, LTV, allowable CAC and flags. Each is marked **Estimate — to confirm** while `meta.confirmed` doesn't cover those fields.
   6. 90-day rollout.
   7. Questions for the owner.
   8. Next step: open this profile in the Offer Builder with you.
   9. A claims disclaimer (`content.DISCLAIMER`).

   The page has an EN/AR toggle. Arabic uses `dir="rtl"` on the Arabic container, Western digits and Arabic punctuation. The page works from `file://` with no network: no external fonts, scripts or images.
5. `pitches/index.html`: a generated overview with one row per gym.
   - Each row shows the gym, area, Maps rating (reviews), the proposed offer name, the hero price, hero LTV, allowable CAC and a fit score, plus links to the pitch page and the JSON.
   - Rows are sorted by fit score.
   - The fit score is an integer from 0 to 10, built from documented components:
     - rating ≥ 4.6: +2;
     - review count ≥ 150: +2;
     - an existing coaching or class format: +2;
     - a clear gap the offer fills (`pitch.angle` present and a gap tag): +2;
     - hero margin % ≥ 60%: +2.
   - The components are stored in `meta.fit` so they can be checked.
6. **Printing:** each pitch page prints to **at most 2 A4 pages per language**. The print CSS prints only the active language.
7. **No invented facts:** every claim about a gym under "What we found" has a `meta.sources` URL. Ratings and review counts match `research/west-amman-gyms.md`.
8. **Fix the earlier deviation:** the proof command `node --test tests/` fails on Windows with Node 22, so the proof command is `node --test`, which finds `tests/*.test.cjs`. PLAN.md gets a note recording this.

## Approach
**Files** (session folder):
- `pitches/data/*.json`: 10 profiles. The slugs are `quicksand`, `magma`, `change-gym`, `one-ii-one`, `core-fitness-studio`, `ucan-fitness`, `kayi-fitness`, `circles`, `fitness-park`, `project-01`.
- `tools/build-pitches.cjs`: a Node script with no dependencies. It `require`s `../engine.js` and `../content.js`, validates each profile (and exits with code 1 on any error), then writes `pitches/<slug>.html` and `pitches/index.html`. It escapes all text and uses no `eval`.
- `pitches/pitch.css`: shared styles for print and RTL, using logical properties.
- `tests/pitches.test.cjs`: checks the profile rules above (criteria 1–3, 5 and 7). It also runs the build into a temp directory and asserts:
  - the output contains no `undefined`, `NaN` or `Infinity`;
  - every page has both a `lang="en"` and a `lang="ar"` block;
  - every page contains all 9 section ids.

**Per-gym offer angles** (from the research; the numbers are estimates):

| Gym | Angle | Hero programme idea | Default guarantee |
|---|---|---|---|
| QuickSand | crowding + CrossFit intimidation | "Foundations 8" early-bird cohort (06:00) and a corporate pack, since the site already lists corporate discounts | conditionalRefund |
| Magma | no free trials | dietitian + InBody + classes bundled into an 8-week programme; female PTs for a women-professionals track | conditionalFreeMonth |
| Change Gym | coaching + nutrition, beginners who felt intimidated | "First-Timer" programme; it closes at 9 PM, so early and after-work slots | conditionalFreeMonth |
| One II One | PT-led, clean | turns ad-hoc PT selling into a structured coaching product | conditionalFreeMonth |
| Core Fitness Studio | functional + rehab | "desk back pain" physique programme in small groups | conditionalRefund |
| Ucan fitness | new ownership, open until 1 AM | late-slot (21:00–23:00) programme for shift and late-office workers, plus accountability check-ins | conditionalFreeMonth |
| Kayi fitness | mixed 24 h + ladies branch | two-track programme: women professionals (ladies branch) and mixed | conditionalFreeMonth |
| Circles | already gives a free first day | turns free-day visitors into an 8-week programme | conditionalFreeMonth |
| Fitness Park | inside an office-tower complex; ladies + mixed | corporate pack for tower tenants, lunch express slot | conditionalFreeMonth |
| PROJECT 01 | owner-run, PT, 4.9 rating | owner-led physique programme | conditionalRefund |

**Estimated economics defaults:**
- Variable cost per member per month `C`: mid-tier 5–9 JD, premium 10–14 JD.
- Coach cost per 1:1 session `H`: mid-tier 6–10 JD, premium 12–18 JD.
- Payment fee `f` = 1.5%. Expected guarantee claim rate `g` = 6–10%. Continuation rate `r` = 40–55%.
- Monthly churn `churn` = 10–15%. Minimum package margin `minMarginPct` = 40%. Target LTV:CAC = 3.

Every one of these is listed in `meta.estimated`.

**Content additions:** none to the engine. `content.js` changes only if a gym needs an objection, bonus or ad angle that doesn't exist yet. Any addition must be bilingual, pass the existing content tests and leave `EXAMPLE_GYM` unchanged.

**Non-goals:**
- no contacting gyms;
- no publishing pages online;
- no scraping behind a login;
- no fee or price for the consultant's own service (the user sets that);
- no use of gym logos or photos.

## Assumptions and risks
- **Ratings are a snapshot** from Google Maps on 2026-12-07. Each pitch is dated.
- **No public prices:** every money figure is an estimate. The pages say so, and the "Questions for the owner" section lists exactly what to confirm.
- **Real business names:** the pages are the consultant's own proposals *to* those gyms, not pages *as* those gyms. They have no logos and no impersonation, and they stay local files.
- **Arabic quality:** Arabic strings are reviewed by eye in the browser.
- **Over-claiming:** the copy uses ranges and process-based promises, with the disclaimer on every page.

## Verification
1. `node --test` passes: the existing 14 tests plus the new pitch tests.
2. `node tools/build-pitches.cjs` exits with code 0 and writes 11 HTML files.
3. Open `pitches/index.html` and 3 pitch pages from `file://` in the browser pane:
   - the console shows no errors;
   - the EN/AR toggle works;
   - Arabic is right-to-left with no clipped text, checked on a screenshot.
4. **Print check** (no headless Chrome or Edge is installed): in the browser pane, apply the `@media print` rules to the screen at A4 content width (≈ 718 px), measure the printed height and assert ≤ 2 × 1047 px for each language on 3 pages. Then run the same check on every page with a JS loop.
5. Import `pitches/data/magma.json` into the Offer Builder. Check that the tool's tier numbers equal the numbers on the pitch page.
6. A fresh Codex inspection of all new and changed files against this plan.

## Changes, 2026-12-12 (after the consultant's review)
- **Score:** the 0–10 fit score now rates gym fit (5) and need for our services (5); see `research/west-amman-gyms.md`. It shows only on `pitches/index.html`. Unknown need points are `null` and listed to check in person.
- **Group coach pay is costed:** `engine.js` adds each member's share of coach pay for group sessions, `Hg × Gw × W ÷ groupSize`, to the package cost. New gym fields `Gw` (coached group sessions per week), `Hg` (coach cost per group session) and `groupSize`, all estimates. Profiles without them cost nothing extra, so older JSON files still load.
- **Margins are the owner's call:** a tier under `minMarginPct` is now flagged on the page instead of failing the build. This replaces acceptance criterion 2's margin-floor rule.
- **Group size:** cohorts are 8 spots, one coached group of 8. The build rejects more spots than one group holds.
- **Eating-out guide:** the copy no longer promises 30 restaurants; the guide is still to be written.
