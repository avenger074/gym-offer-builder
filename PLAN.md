# Plan — Gym Offer Builder for Young Professionals (Jordan / MENA)

## Context
Gyms in Amman and the wider region lose a large segment: young professionals (about 23–35, desk jobs, long hours) who want to lose weight or build a physique but never join, or join and quit. Their objections are time, intimidation, not knowing what to do, eating out or office food, and staying consistent. Gym owners usually answer with a discount on a monthly membership, which competes on price and erodes margin.

The user is a growth consultant (growth-course, grand-slam-offer-builder skills) and wants a tool they can run **with each gym-owner client**. The tool builds a Grand Slam Offer aimed at this segment, prices it from the gym's own margin, and outputs a client-ready one-pager.

**Decisions (from the user):** an interactive web tool, the Jordan/MENA market, the consultant as operator, the Grand Slam Offer framework.

## Claudex loop setup
- Host: Claude Code. Plan reviewer: Codex. Builder: Claude. Final inspector: a fresh Codex session.
- Rounds: up to 5 review rounds, 2 fix rounds and 2 inspection rounds.
- Models: none requested, so each CLI uses its default. The model each CLI actually used is reported separately.
- `PLAN_FILE`: `PLAN.md` and `LOG_FILE`: `PLAN-REVIEW-LOG.md`, in the session folder (not git; the runner uses `--skip-git-repo-check`).
- Runner: `D:\Users\admin\.claude\plugins\cache\claudex-loop\claudex-loop\2.1.0\skills\claudex-loop\scripts\runner.py`.
- Building is authorized only after the user approves this plan.

## Goal and acceptance criteria
1. The consultant can open `index.html` in a browser with no build step and no server, fill in one gym's data in under 10 minutes, and get a complete offer.
2. The output contains:
   - the dream outcome statement;
   - a value-equation score (dream outcome × likelihood ÷ time delay × effort) with an explanation;
   - a problem → solution list of at least 8 objections specific to young professionals;
   - a trimmed and stacked deliverables list with the stated value of each item;
   - 3 price tiers;
   - a guarantee;
   - 2 or more bonuses;
   - scarcity and urgency;
   - an offer name (MAGIC formula);
   - 3 ad angles.
3. **Pricing comes from margin.** Every tier shows its package margin, its LTV and its allowable CAC (LTV ÷ target LTV:CAC, default 3). These use the **economics model** defined below.
   - A tier whose package margin % is below the owner's minimum margin % is flagged red.
   - The expected guarantee cost depends on the remedy type (cash refund, free month or none). It is deducted from the package once, before package margin is calculated.

### Economics model (per new member, per tier)
A tier = a transformation **package** (weeks `W`, price `P`, extra 1:1 sessions `S`) followed by an optional **continuity** membership (monthly price `M`).

Gym inputs:
- `C`: variable cost per member per month (consumables, app, admin), in JOD;
- `H`: coach cost per 1:1 session, in JOD;
- `f`: payment fee % (CliQ or card);
- `g`: expected claim rate under the guarantee (share of members who qualify and claim);
- `remedy`: the guarantee's remedy type, `refund` | `freeMonth` | `none`. It comes from the guarantee catalogue entry that is selected;
- `r`: share of members who continue to continuity after the package;
- `churn`: monthly churn of continuity members. From it, `m = min(1 ÷ churn, maxMonths)`, the expected continuity months, with `maxMonths = 24` (a documented retention cap);
- `minMarginPct`;
- `targetRatio` (default 3).

Formulas:
- `packageMonths = W / 4.345`
- `packageCost = C·packageMonths + H·S + f·P`
- `remedyCost`:
  - `refund` = `P` (the package price is returned; the payment fee is not recovered);
  - `freeMonth` = `C + H·S_free`, the cost of delivering one unpaid month, where `S_free` = the 1:1 sessions included in the free month (default 0);
  - `none` = `0` (anti-guarantee). In that case `g` is ignored and treated as 0.
- `guaranteeCost = g · remedyCost`
- `packageMargin = P − packageCost − guaranteeCost`
- `packageMarginPct = packageMargin / P`
- `continuityMonthlyMargin = M − C − f·M`
- `continuityValue = r · m · continuityMonthlyMargin` (0 when there is no continuity)
- `LTV = packageMargin + continuityValue`
- `allowableCac = LTV / targetRatio`
- `paybackOnPackage = packageMargin ≥ allowableCac` (a boolean flag: the front end alone recovers CAC)

**Input validation** runs before any calculation. Each rule is a requirement:
- `P > 0`, `W > 0`, `targetRatio > 0`;
- `C, H, S, S_free, M ≥ 0`; `remedy` must be one of `refund`, `freeMonth` or `none`;
- `f`, `g`, `r` and `minMarginPct` must be between 0 and 1. `minMarginPct` is stored as a fraction to match `packageMarginPct`; the UI shows it as a percent;
- `0 < churn ≤ 1` whenever `r > 0` and `M > 0`;
- no field may be empty or not a number;
- every numeric input must pass `Number.isFinite`;
- every input must stay within realistic upper bounds, which also prevent overflow: each money field (`P`, `M`, `C`, `H`) ≤ 100,000 JOD, `W` ≤ 52, `S` and `S_free` ≤ 200, `targetRatio` ≤ 20.
  - Because every input is bounded, every intermediate result is bounded too.
  - Anything above these limits is rejected with a `too_large` error code.

`tierEconomics` returns `{valid: false, errors: [{field, code}]}` for invalid input and never returns Infinity or NaN. The UI shows a bilingual validation message on that field and blanks that tier's numbers.

Package revenue is counted once and never spread over continuity months. All money is in JOD, rounded to 2 decimals only for display.
4. A toggle switches between Arabic and English. Arabic renders correctly right-to-left (`dir="rtl"`, mirrored layout, Arabic-capable font) and uses Jordanian-friendly, professional wording.
5. Local context is built in:
   - prices in JOD, and CliQ and installment options;
   - women-only and mixed session options;
   - early-morning and after-work slot templates;
   - a Ramadan schedule variant;
   - office and corporate group packs.
6. "Print / Save PDF" produces a clean one-page client handout through print CSS.
7. Inputs persist in `localStorage` per gym profile. Export and import as JSON lets the consultant switch between clients.
8. All calculations live in a pure module with passing unit tests.

## Approach
**Files** (session folder):
- `index.html`: the page layout, a form in steps (Gym → Economics → Avatar → Offer → Output), and the language toggle.
- `styles.css`: the layout, RTL via logical properties (`margin-inline-start` and so on), and the print stylesheet.
- `engine.js`: a **classic script, not an ES module**, so the page works when opened from `file://`. It uses a UMD-style wrapper: it sets `window.Engine` in the browser and `module.exports` in Node. It contains only pure functions:
  - `valueScore({dream, likelihood, timeDelay, effort})` takes four integer ratings, each from 1 to 10 and entered with 1–10 sliders.
    - It returns `{valid: true, score, normalized}`, where `score = (dream × likelihood) / (timeDelay × effort)` falls between 0.01 and 100, and `normalized = log10(score)` rescaled to 0–100 for display.
    - Any input that is missing, not an integer or outside 1–10 returns `{valid: false, errors: [{field, code}]}`, never Infinity or NaN. Because the lowest allowed value is 1, the denominator can never be 0.
  - `tierEconomics(tier, gym)` → `{valid: true, packageMargin, packageMarginPct, continuityMonths, continuityValue, ltv, allowableCac, flags: {belowMinMargin, paybackOnPackage, retentionCapped}}`, or `{valid: false, errors}`, following the economics model and validation rules above
  - `buildStack(selectedDeliverables)`
  - `pickGuarantee(gym, riskTolerance)`
  - `nameOffer(parts)`
- `content.js`: a classic script that sets `window.Content` (and `module.exports` in Node). It holds the bilingual content library as data only, including `EXAMPLE_GYM`:
  - young-professional objections and the solution for each;
  - delivery vehicles (1:1, small group, app check-ins, WhatsApp coach, meal-out guides);
  - a guarantee catalogue. Each entry has a `remedy` field: unconditional money-back (`refund`), conditional "attend X sessions or get the result" with a refund (`refund`), the same condition with a free month (`freeMonth`), and an anti-guarantee (`none`). Every entry maps to one costed remedy; no guarantee may be selected without one;
  - a bonus catalogue;
  - scarcity templates;
  - ad-angle templates.
- `app.js`: a classic script that connects the UI to the engine and content, plus `localStorage`, the i18n switch and JSON import/export. Import uses `<input type="file">` and `FileReader`, never `fetch`, so it works from `file://`. A "Load example" button loads the built-in `EXAMPLE_GYM`.
- `index.html` loads the scripts with plain `<script src>` tags in this order: content.js, engine.js, app.js. There is no `type="module"`.
- `tests/engine.test.cjs`: `node --test` unit tests that `require` engine.js and content.js.
- `examples/amman-gym.json`: the same worked example as `EXAMPLE_GYM`, exported for importing (Abdoun/Sweifieh-style mid-tier gym, 35 JOD per month). A test checks that the file is identical to `EXAMPLE_GYM`.

**Key decisions:**
- **No framework and no build step.** The tool only has to be portable for one consultant: double-click it or host it as a static page.
- **Content stays separate from logic,** so the consultant can rewrite wording or add Gulf dialects without touching the math.
- **Offer shape:** the default "hero" offer is a 6- or 8-week transformation programme priced as a package, not a monthly membership. It moves into a continuity membership afterwards. This turns a price-shopped commodity into a hard-to-compare offer.
- **Guarantee:** the default is a conditional guarantee tied to attendance and check-in behaviour. It protects margin and pushes members to show up, which raises retention and LTV.

**Learning-mode contribution:** during the build, the user writes the core of `tierEconomics` (how the remedy-based guarantee cost and retention months combine into LTV and allowable CAC). It will be marked with a single `TODO(human)`.

**Non-goals:**
- no ad-account integration or live data;
- no multi-user backend;
- no automatic AI copy generation;
- no recreation of any specific gym brand.

## Assumptions and risks
- **Assumption:** unit-economics formulas follow growth-course module 2 (LTV, allowable CAC, payback) and module 4 (offer priced from margin). The default target LTV:CAC is 3:1.
- **Assumption:** Grand Slam Offer components follow the user's `grand-slam-offer-builder` skill. It is loaded during the build for exact wording and order.
- **Risk:** health and result claims ("lose 8 kg in 6 weeks") can be misleading or non-compliant. The content library uses ranges and process-based promises, and the output adds a claims disclaimer (growth-course module 6, "the rules").
- **Risk:** Arabic copy quality. The Arabic strings go through a `qa-copy-content` pass before delivery.

## Toolchain
- Claude (builder): file tools, Node 18+ for `node --test`, and the built-in browser pane for visual checks.
- Codex (reviewer and inspector): read-only. Nothing else is needed.

## Verification
1. `node --test` passes. It auto-discovers `tests/*.test.cjs`.
   - **Deviation, 2026-12-07:** the original command `node --test tests/` fails on Windows with Node 22, which treats the directory as one test file. The suite and its assertions are unchanged.
   - The tests cover:
   - tier economics against hand-calculated values for the example gym (package margin, continuity value, LTV and allowable CAC to 2 decimals);
   - a tier with no continuity (LTV equals package margin);
   - validation: `P = 0`, empty or non-numeric fields, rates or `minMarginPct` outside 0–1, `churn = 0` with continuity, `Infinity`, `-Infinity`, `NaN` and values over the upper bounds (`P = 1e6`, `W = 53`) each return `valid: false` with no Infinity or NaN;
   - a very low churn hitting the 24-month cap;
   - the red flag below minimum margin %;
   - the guarantee cost is computed for each remedy type and deducted once:
     - `refund` subtracts `g·P`;
     - `freeMonth` subtracts `g·(C + H·S_free)`;
     - `none` subtracts 0, even when `g > 0`;
     - a catalogue entry with no valid `remedy` fails a content test;
   - the payment fee applied to both package and continuity;
   - a value score that is monotonic in its inputs, with bounds (1,1,10,10 → 0.01; 10,10,1,1 → 100); 0, 11, 2.5 and empty inputs return `valid: false`;
   - stack value equal to the sum of item values;
   - `examples/amman-gym.json` identical to `EXAMPLE_GYM`.
2. Open `index.html` directly from `file://` in the browser pane (no server). Check that the console shows no errors, click "Load example" and import `examples/amman-gym.json`:
   - every output section shows up;
   - the numbers match the test fixtures.
3. Toggle to Arabic and take a screenshot to check:
   - the RTL layout and alignment;
   - that no Latin and Arabic punctuation is mixed;
   - that numbers display correctly.
4. In the print preview, the handout fits one A4 page in both languages.
5. Reload the page and confirm the inputs are restored. Export the JSON, clear storage, import it and confirm the state is identical.
6. A fresh Codex inspection of all files against these criteria.
