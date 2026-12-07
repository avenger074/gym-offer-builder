# Plan: Advertising-fundamentals rework (Offer Builder + 10 gym pitches and briefs)

## Context
The consultant (the user) has three things already built and inspected:
- the Gym Offer Builder (`index.html`, `app.js`, `engine.js`, `content.js`; plan `PLAN.md`);
- 10 West Amman gym profiles and pitch pages (`pitches/`; plan `PLAN-PITCHES.md`);
- research in `research/west-amman-gyms.md`.

Ads are currently weak. A fixed library of 6 one-line "ad angles" offers no thinking steps, no funnel, no body or CTA, and no measurement or scaling plan.

The user installed the **advertising-fundamentals** skill (`~/.claude/skills/advertising-fundamentals/SKILL.md`; a verbatim reference copy for reviewers is at `docs/advertising-fundamentals-SKILL.md`) and asked to "redo the work with your new capabilities". It sets a fixed order of work:
- **Thinking:** Research → Desire → USP → Big Idea → Positioning.
- **Execution:** Strategy → Creative → Copy → Platforms → Measurement → Scaling.

**User decisions (2026-12-08):**
1. **Rework the Offer Builder** with the skill. Create a **pitch and a brief for each of the 10 gyms (clients)**. Everything else waits until a client signs: creatives, filming, landing pages and campaign setup.
2. **Redo competitor research** in the public **Meta Ad Library** for each gym before writing.
3. **Ad copy is Arabic only, in Jordanian dialect.** Per gym: **20 hooks, 3–5 different bodies ("meat") and 1 CTA**.
4. **Warm-stage proof** is a **brief for the gym to film one consenting real member**. Public reviews are research only and are never quoted in ad copy.

## Claudex loop setup
- Host, planner and builder: Claude Code. Plan reviewer: Codex. Final inspector: a fresh Codex session.
- Round limits:
  - up to 5 plan-review rounds;
  - 2 fix rounds;
  - 2 inspection rounds.
- No model requested: each CLI uses its default.
- Files: `PLAN_FILE` = `PLAN-ADS.md`; `LOG_FILE` = `PLAN-ADS-REVIEW-LOG.md`.
- Git: local only. Base for inspection = the commit made before the build. Branch `fix/inspection-findings`, which carries the uncommitted earlier work. Commit only if the user asks.
- **Authorization:** "codex this: install it as a skill and redo the work" covers planning and building. No publishing, no messages to gyms, no ad spend and no ad-account access.

## Assumptions (corrections welcome)
- A1. "20 hooks, 3–5 meat, 1 CTA" applies **per gym** (and per profile in the tool). Any hook can be paired with any body. The 3–5 bodies must cover the three funnel stages:
  - at least one **cold** body (pain/desire);
  - one **warm** body (member-story filming brief);
  - one **hot** body (deadline, bonus or guarantee).
- A2. The skill says "write at least 10 hooks, pick the best 3 to test". So **exactly 3 of the 20 hooks are marked `test: true`** for the first test round. The rest are the bank used for the next round and for refreshing fatigued ads.
- A3. Only the **ad copy** (hooks, bodies, CTA) is Arabic-only. The brief's scaffolding (desire, USP, big idea, positioning, strategy, KPIs, scaling) stays **bilingual EN/AR**, like the existing pitch pages, because the consultant and some owners read English.
- A4. The pitch page stays the sales document. The **brief is a separate page per gym** (`pitches/briefs/<slug>.html`), and the pitch links to it and previews its thinking steps.
- A5. Meta Ad Library is read in the built-in browser and nothing else is touched.
  - If a page needs a login or is blocked, that gym's research records "not checked" with the reason. The page is not worked around.
  - Findings are dated, and counts are labelled "as seen on <date>".

## Goal and acceptance criteria

### Part 1: Offer Builder rework (`index.html`, `app.js`, `content.js`, `engine.js`, `styles.css`)
1. **New step order** follows the skill:
   - `Gym → Economics → Research → Offer → Campaign → Output`.
   - The "Avatar" step becomes **Research**. Goal and objections stay, and it adds:
     - `research.customerWords`: up to 8 short quotes in the customer's own words (free text);
     - `research.competitorAds`: free-text notes from Meta Ad Library, plus the date checked.
2. **Campaign step** (new), with the thinking fields first, then execution:
   - **Desire** `ads.desire` {en, ar}.
   - **USP** `ads.usp` {en, ar}.
   - **Big idea** `ads.bigIdea` {en, ar}.
   - **Positioning** `ads.positioning` {category, who, need} × {en, ar}, rendered as "the [category] for [who] who [need]".
   - **Easy first step** `ads.firstStep`, picked from a bilingual library:
     - a free InBody check + coach session;
     - a free first class;
     - a 3-day pass;
     - a **paid assessment credited to the programme**, for gyms whose policy is no free trials (e.g. Magma's FAQ).
   - **Strategy:**
     - `ads.radiusKm` (1–30);
     - `ads.ageMin`/`ads.ageMax` (18–65, min < max);
     - `ads.split` {cold, warm, hot} in whole percent summing to 100 (default 60/30/10);
     - `ads.platforms`: 1–3 picked from a library (Meta FB/IG, Google Search, TikTok, Snapchat, YouTube), each shown with its bilingual "why".
   - **Copy (Arabic only):**
     - `ads.hooks`: exactly **20** items `{ text, test }`, exactly 3 with `test: true`;
     - `ads.bodies`: **3–5** items `{ stage: cold|warm|hot, format, text }`, covering all three stages. `format` comes from the skill's list: talking head/UGC, problem-solution demo, before/after, testimonial (filmed member), 3-reasons list, founder story, bold-headline static;
     - `ads.cta`: 1 string.
     - A **"Load starter hooks"** button fills empty hook slots from a new `HOOK_BANK` in `content.js`. The bank holds about 30 Jordanian-Arabic hooks tagged by objection id, and it prefers hooks whose tag matches the profile's selected objections. It never overwrites hooks that are already written.
   - The old `offer.adAngles` / `AD_ANGLES` are **removed**. Importing an old export still works: the extra key is kept by `mergeDefaults` and ignored.
3. **Measurement** is computed by a new pure engine function `campaignTargets(heroEcon, inputs)`, which is unit-tested:
   - **Inputs:**
     - the hero tier's engine result;
     - `ads.leadToMember` (0 < x ≤ 1, default 0.2, listed as an estimate);
     - cohort `spots`;
     - the split.
   - **Outputs:**
     - **target CPA** = hero allowable CAC;
     - **max CPL** = allowable CAC × leadToMember;
     - **max cohort ad budget** = allowable CAC × spots;
     - that budget split by stage (cold/warm/hot);
     - fixed creative targets from the skill: hook rate ≥ 25%, frequency refresh at > 3.
   - **Invalid cases** return `{valid:false, errors}`. This covers missing or invalid hero economics, a non-positive allowable CAC, and spots or leadToMember out of range.
4. **Scaling plan.** These bilingual rules come from the skill, filled with the computed numbers:
   - test the 3 `test` hooks across the bodies;
   - kill an ad that has spent 2 × max CPL with no lead;
   - keep winners, raise budget in ~20% steps;
   - turn a winner into 5–10 variations from the hook bank;
   - refresh the hook first, then the angle, on fatigue.
5. **Output:**
   - Page 1 stays the **one-page client handout**, unchanged in content except that the old ad-angles block is removed.
   - Page 2 is a new **consultant campaign brief**, which prints on its own A4 page. It follows the skill's 11-point output template:
     - research (customer words + competitor ads);
     - desire;
     - USP;
     - big idea;
     - positioning;
     - strategy;
     - the 3 test hooks + all bodies + CTA;
     - platforms;
     - measurement;
     - scaling.
   - The full list of 20 hooks prints on page 2 when it fits. Otherwise the 17 non-test hooks go in a compact two-column list.
   - **Page 1 must still fit one A4 page, and page 2 must fit one A4 page, in both languages.**
6. **Validation and warnings** (shown on screen and printed as on the current handout), for any of these:
   - fewer or more than 20 non-empty hooks;
   - test picks ≠ 3;
   - bodies outside 3–5 or not covering cold, warm and hot;
   - an empty CTA;
   - a split that doesn't sum to 100;
   - empty thinking fields;
   - hooks, bodies or the **CTA** containing **Latin letters**. Allowed tokens are `InBody`, `CliQ`, digits and the gym's Latin brand name. This guards "Arabic only";
   - strategy fields outside their schema (criterion 2):
     - `radiusKm` not an integer from 1 to 30;
     - ages not integers from 18 to 65, or `ageMin` ≥ `ageMax`;
     - a split part that isn't a whole number from 0 to 100;
     - platforms not 1–3, or containing an id outside the platform library or a duplicate;
     - `firstStep` not in its library;
     - a body `stage` outside cold/warm/hot or a `format` outside the format library;
     - `leadToMember` outside 0 < x ≤ 1.
7. `EXAMPLE_GYM` and `examples/amman-gym.json` gain a complete `ads` + `research` block, which is the worked example.

### Part 2: per-gym research, pitch and brief (10 gyms)
8. **Ad research.** New file `research/west-amman-ads.md`, with, for each of the 10 gyms and its 1–2 nearest rivals (from the existing research file):
   - the Ad Library URL;
   - the date checked;
   - the number of active ads seen;
   - themes, offers and formats;
   - whether the gym is running ads at all;
   - "the gap competitors don't say", which feeds the USP.

   Search method: country = Jordan, active ads, **exact-phrase** search on the gym's name, keeping only ads whose advertiser is the gym. A plain keyword search for generic names such as "Change Gym" returns about 1,200 unrelated ads. Each gym's `meta.sources` gains its Ad Library URL.
9. **Profiles.** Each `pitches/data/<slug>.json` gains `research` and `ads` blocks matching the tool schema (criteria 1–2), so the import gives the consultant a ready campaign. Per-gym content is written with the skill and must follow these rules:
   - The USP says something the gym's competitors' ads don't say (from criterion 8).
   - The first step respects the gym's own policies (e.g. Magma: no free trial).
   - At least 5 of the 20 hooks are **gym-specific**: they name the area, a real feature or a researched signal. They are not generic bank lines.
   - The warm body is a **filming brief** for one consenting member, with a shot list and the question to ask. It never quotes a review.
   - No numeric weight-loss promises (e.g. no "lose 8 kg"), in line with the existing claims disclaimer.
10. **Pitch page** (`pitches/<slug>.html`): a new section `campaign` (EN/AR) is placed after `offer`. It shows:
    - the desire, USP, big idea and positioning;
    - the 3 test hooks (Arabic);
    - the first step;
    - the target CPA / max CPL / cohort budget, labelled "Estimate, to confirm";
    - a link to the brief.

    `SECTIONS` becomes 10 per language. The page must not grow by more than ~0.5 A4 per language.
11. **Brief page** (`pitches/briefs/<slug>.html`) is generated by `tools/build-pitches.cjs` from the same JSON, with the same EN/AR toggle and print CSS. It contains:
    - the full 11-point brief;
    - all 20 hooks (test hooks marked);
    - every body with stage and format;
    - the CTA;
    - the platforms with reasons;
    - measurement from `campaignTargets`;
    - the scaling plan;
    - the Ad Library findings for that gym.

    The index lists pitch + brief + JSON for each gym.
12. **Build validation** extends `validateProfile` with **every** criterion 6 check (the same rules, defined once in a shared `validateAds(ads, brandName)` in `engine.js` and used by both the tool and the build) and with criterion 9 where it can be machine-checked:
    - counts;
    - stages and formats;
    - test = 3;
    - the Latin-letter check on hooks, bodies and the CTA;
    - radius, age range, platforms, first step and leadToMember bounds;
    - no duplicate hooks within a gym;
    - the split sums to 100;
    - an Ad Library URL in sources;
    - targets valid.

    The build exits 1 and writes nothing if any profile fails.

## Approach notes
- **Out of scope:** ad creatives, video shooting, landing pages, ad-account setup, live ad data, AI copy generation inside the tool, and sharing anything with gyms.
- The architecture is unchanged: classic UMD scripts, no build step for the tool, and one generator for the pitch and brief pages.
- **Learning mode:** the user writes the core of `campaignTargets` (how allowable CAC turns into max CPL and the cohort budget split). It is marked with a single `TODO(human)` after the scaffold and tests exist.
- The Arabic copy (200 hooks + bodies + CTAs) gets a **`qa-copy-content` pass** for dialect, register, claims and errors before inspection.

## Risks
- **Meta Ad Library access:** login walls or geo limits. Handled by A5, recording "not checked" honestly.
- **Jordanian-dialect quality can't be machine-tested.** Mitigated by the `qa-copy-content` pass and a short dialect style note in the brief (e.g. "شو", "هيك", "بدك", "يلا"). The Latin-letter check only guards the "Arabic only" rule.
- **Print fit of the tool's page 2** with 20 Arabic hooks. A compact two-column list is the fallback, and it is measured.
- **Volume:** 10 gyms × (20 hooks + 3–5 bodies + CTA + bilingual thinking fields).

## Verification
1. `node --test` passes. The tests add:
   - `campaignTargets` against hand-calculated values for the example gym, plus its invalid cases;
   - `validateAds` and build-validation cases for the ads block:
     - 19 hooks;
     - 2 test picks;
     - no warm body;
     - Latin letters in a hook;
     - an unapproved Latin token in the CTA;
     - a split of 99;
     - a duplicate hook;
     - a missing Ad Library source;
     - radius 0 and 31;
     - `ageMin` ≥ `ageMax`;
     - 4 platforms;
     - an unknown platform;
     - an unknown body format;
     - an unknown first step;
     - leadToMember 0;
   - pitch pages + brief pages written, with no `undefined`/`NaN`;
   - `campaign` appearing once per language;
   - brief numbers equal to `campaignTargets`;
   - committed pages equal to a fresh build.
2. `node tools/build-pitches.cjs` writes 10 pitch + 10 brief pages + the index. An invalid profile makes it exit 1 and write nothing.
3. Browser (local static server `offer-builder-static`):
   - load the example and a pitch profile;
   - go through all 6 steps in EN and AR;
   - "Load starter hooks" fills only empty slots;
   - warnings appear for each invalid case;
   - no console errors;
   - print emulation: page 1 ≤ 1 A4 and page 2 ≤ 1 A4 in EN and AR;
   - old exports with `adAngles` still import.
4. Pitch and brief pages: the toggle works, RTL is correct, and the numbers match the tool for one gym (Magma).
5. `research/west-amman-ads.md` covers all 10 gyms, with a date and URL or an honest "not checked" reason.
6. `qa-copy-content` pass on the Arabic copy, with fixes applied.
7. A fresh Codex inspection against this plan, with base = the pre-build commit.
