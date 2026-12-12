'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const E = require('../engine.js');
const C = require('../content.js');

const EX = C.EXAMPLE_GYM;
const remedyOf = (id) => C.GUARANTEES.find((g) => g.id === id).remedy;
const exGym = (over) => Object.assign({}, EX.gym, { remedy: remedyOf(EX.offer.guaranteeId) }, over);
const near = (a, b, msg) => assert.ok(Math.abs(a - b) < 0.006, `${msg}: ${a} vs ${b}`);
const finiteDeep = (o) => JSON.stringify(o, (k, v) => {
  if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('non-finite ' + k);
  return v;
});

// Hand-calculated independently (Python) from the PLAN.md economics model,
// including each member's share of coach pay for group sessions (Hg × Gw × W ÷ groupSize)
const EXPECTED = {
  starter: { packageMargin: 70.08, packageMarginPct: 0.7079, continuityValue: 110.31, ltv: 180.39, allowableCac: 60.13 },
  core: { packageMargin: 111.95, packageMarginPct: 0.6254, continuityValue: 151.35, ltv: 263.30, allowableCac: 87.77 },
  vip: { packageMargin: 195.40, packageMarginPct: 0.5599, continuityValue: 290.90, ltv: 486.29, allowableCac: 162.10 }
};

test('example gym tiers match hand-calculated economics', () => {
  for (const tier of EX.tiers) {
    const r = E.tierEconomics(tier, exGym());
    assert.equal(r.valid, true, tier.id);
    const x = EXPECTED[tier.id];
    near(r.packageMargin, x.packageMargin, tier.id + ' packageMargin');
    assert.ok(Math.abs(r.packageMarginPct - x.packageMarginPct) < 0.0001, tier.id + ' pct');
    near(r.continuityValue, x.continuityValue, tier.id + ' continuityValue');
    near(r.ltv, x.ltv, tier.id + ' ltv');
    near(r.allowableCac, x.allowableCac, tier.id + ' allowableCac');
    assert.equal(r.flags.belowMinMargin, false);
  }
});

test('no continuity: LTV equals package margin', () => {
  const noM = E.tierEconomics({ P: 179, W: 8, S: 4, M: 0 }, exGym());
  assert.equal(noM.continuityValue, 0);
  assert.equal(noM.ltv, noM.packageMargin);
  const noR = E.tierEconomics({ P: 179, W: 8, S: 4, M: 45 }, exGym({ r: 0, churn: null }));
  assert.equal(noR.valid, true, 'churn not required when r = 0');
  assert.equal(noR.ltv, noR.packageMargin);
});

test('guarantee cost per remedy, deducted once from the package', () => {
  const tier = { P: 200, W: 8, S: 0, M: 0 };
  const base = E.tierEconomics(tier, exGym({ remedy: 'none', g: 0 }));
  const refund = E.tierEconomics(tier, exGym({ remedy: 'refund', g: 0.1 }));
  near(refund.guaranteeCost, 20, 'refund g*P');
  near(base.packageMargin - refund.packageMargin, 20, 'refund deducted once');
  const free = E.tierEconomics(tier, exGym({ remedy: 'freeMonth', g: 0.1, S_free: 2 }));
  near(free.guaranteeCost, 0.1 * (8 + 7 * 2), 'freeMonth g*(C+H*S_free)');
  near(base.packageMargin - free.packageMargin, 2.2, 'freeMonth deducted once');
  const none = E.tierEconomics(tier, exGym({ remedy: 'none', g: 0.5 }));
  assert.equal(none.guaranteeCost, 0);
  near(none.packageMargin, base.packageMargin, 'none ignores g');
  // guarantee cost does not leak into continuity
  const withM = E.tierEconomics({ P: 200, W: 8, S: 0, M: 45 }, exGym({ remedy: 'refund', g: 0.1 }));
  const withM0 = E.tierEconomics({ P: 200, W: 8, S: 0, M: 45 }, exGym({ remedy: 'none', g: 0 }));
  near(withM.continuityValue, withM0.continuityValue, 'continuity unaffected by guarantee');
});

test('group sessions cost each member a share of the coach pay', () => {
  const tier = { P: 200, W: 8, S: 0, M: 0 };
  const none = E.tierEconomics(tier, exGym({ Gw: 0 }));
  const grp = E.tierEconomics(tier, exGym({ Gw: 3, Hg: 10, groupSize: 8 }));
  near(none.groupCost, 0, 'no group sessions, no cost');
  near(grp.groupCost, 10 * 3 * 8 / 8, 'Hg × Gw × W ÷ groupSize');
  near(none.packageMargin - grp.packageMargin, 30, 'deducted once from the package');
  near(grp.continuityValue, none.continuityValue, 'continuity unaffected');
  // older profiles without the group fields still work and cost nothing extra
  const legacy = Object.assign({}, exGym());
  delete legacy.Gw; delete legacy.Hg; delete legacy.groupSize;
  const old = E.tierEconomics(tier, legacy);
  assert.equal(old.valid, true);
  near(old.groupCost, 0, 'legacy profile');
  for (const [over, field] of [[{ Gw: -1 }, 'Gw'], [{ Gw: 15 }, 'Gw'], [{ Gw: 3, Hg: null }, 'Hg'],
    [{ Gw: 3, groupSize: 0 }, 'groupSize'], [{ Gw: 3, groupSize: 2.5 }, 'groupSize'], [{ Gw: 3, Hg: Infinity }, 'Hg']]) {
    const r = E.tierEconomics(tier, exGym(over));
    assert.equal(r.valid, false, JSON.stringify(over));
    assert.ok(r.errors.some((e) => e.field === field), `${field}: ${JSON.stringify(r.errors)}`);
    finiteDeep(r);
  }
});

test('payment fee applies to package and continuity', () => {
  const a = E.tierEconomics({ P: 100, W: 4.345, S: 0, M: 50 }, exGym({ f: 0, g: 0, remedy: 'none' }));
  const b = E.tierEconomics({ P: 100, W: 4.345, S: 0, M: 50 }, exGym({ f: 0.1, g: 0, remedy: 'none' }));
  near(a.packageMargin - b.packageMargin, 10, 'fee on package');
  near(a.continuityMonthlyMargin - b.continuityMonthlyMargin, 5, 'fee on continuity month');
});

test('below minimum margin is flagged', () => {
  const r = E.tierEconomics({ P: 30, W: 8, S: 2, M: 0 }, exGym({ minMarginPct: 0.4 }));
  assert.equal(r.valid, true);
  assert.ok(r.packageMarginPct < 0.4);
  assert.equal(r.flags.belowMinMargin, true);
});

test('retention cap at 24 months', () => {
  const r = E.tierEconomics({ P: 179, W: 8, S: 4, M: 45 }, exGym({ churn: 0.01 }));
  assert.equal(r.continuityMonths, 24);
  assert.equal(r.flags.retentionCapped, true);
  const tiny = E.tierEconomics({ P: 179, W: 8, S: 4, M: 45 }, exGym({ churn: 1e-300 }));
  assert.equal(tiny.continuityMonths, 24);
  finiteDeep(tiny);
});

test('invalid inputs return valid:false and never Infinity/NaN', () => {
  const tier = { P: 179, W: 8, S: 4, M: 45 };
  const cases = [
    [{ P: 0 }, {}, 'P'], [{ P: '' }, {}, 'P'], [{ P: 'abc' }, {}, 'P'], [{ P: null }, {}, 'P'],
    [{ P: Infinity }, {}, 'P'], [{ P: -Infinity }, {}, 'P'], [{ P: NaN }, {}, 'P'],
    [{ P: 1e6 }, {}, 'P'], [{ W: 53 }, {}, 'W'], [{ W: 0 }, {}, 'W'], [{ S: 201 }, {}, 'S'],
    [{}, { f: 1.5 }, 'f'], [{}, { g: -0.1 }, 'g'], [{}, { r: 2 }, 'r'],
    [{}, { minMarginPct: -0.1 }, 'minMarginPct'], [{}, { minMarginPct: 1.2 }, 'minMarginPct'],
    [{}, { churn: 0 }, 'churn'], [{}, { churn: null }, 'churn'], [{}, { C: 100001 }, 'C'],
    [{}, { targetRatio: 0 }, 'targetRatio'], [{}, { targetRatio: 21 }, 'targetRatio'],
    [{}, { S_free: 500 }, 'S_free'], [{}, { remedy: 'cash' }, 'remedy'], [{}, { remedy: undefined }, 'remedy']
  ];
  for (const [tOver, gOver, field] of cases) {
    const r = E.tierEconomics(Object.assign({}, tier, tOver), exGym(gOver));
    assert.equal(r.valid, false, JSON.stringify([tOver, gOver]));
    assert.ok(r.errors.some((e) => e.field === field), `expected error on ${field}: ${JSON.stringify(r.errors)}`);
    finiteDeep(r);
  }
  assert.equal(E.tierEconomics({ P: 1e6 }, exGym()).errors.find((e) => e.field === 'P').code, 'too_large');
  assert.equal(E.tierEconomics(undefined, undefined).valid, false);
});

test('value score bounds, monotonicity and validation', () => {
  near(E.valueScore({ dream: 1, likelihood: 1, timeDelay: 10, effort: 10 }).score, 0.01, 'min');
  near(E.valueScore({ dream: 10, likelihood: 10, timeDelay: 1, effort: 1 }).score, 100, 'max');
  assert.equal(E.valueScore({ dream: 1, likelihood: 1, timeDelay: 10, effort: 10 }).normalized, 0);
  assert.equal(E.valueScore({ dream: 10, likelihood: 10, timeDelay: 1, effort: 1 }).normalized, 100);
  const base = { dream: 5, likelihood: 5, timeDelay: 5, effort: 5 };
  const s0 = E.valueScore(base).score;
  assert.ok(E.valueScore({ ...base, dream: 6 }).score > s0);
  assert.ok(E.valueScore({ ...base, likelihood: 6 }).score > s0);
  assert.ok(E.valueScore({ ...base, timeDelay: 6 }).score < s0);
  assert.ok(E.valueScore({ ...base, effort: 6 }).score < s0);
  for (const bad of [0, 11, 2.5, '', null, undefined, '5', NaN, Infinity]) {
    const r = E.valueScore({ ...base, effort: bad });
    assert.equal(r.valid, false, String(bad));
    assert.equal(r.errors[0].field, 'effort');
    finiteDeep(r);
  }
  assert.equal(E.valueScore({ dream: 10, likelihood: 10, timeDelay: 1, effort: 9 }).weakest, 'effort');
});

test('stack value equals the sum of item values', () => {
  const items = C.DELIVERABLES.concat(C.BONUSES);
  const st = E.buildStack(items);
  assert.equal(st.totalValue, items.reduce((s, i) => s + i.value, 0));
  assert.equal(st.items.length, items.length);
  for (let i = 1; i < st.items.length; i++) assert.ok(st.items[i - 1].value >= st.items[i].value, 'sorted desc');
  assert.equal(E.buildStack([{ value: Infinity }, { value: -1 }, { value: 5 }]).totalValue, 5);
});

test('pickGuarantee returns catalogue ids and respects high margin floors', () => {
  const ids = C.GUARANTEES.map((g) => g.id);
  for (const r of ['low', 'medium', 'high', 'nonsense']) assert.ok(ids.includes(E.pickGuarantee(EX.gym, r)));
  assert.equal(E.pickGuarantee({ minMarginPct: 0.4 }, 'high'), 'unconditional');
  assert.equal(E.pickGuarantee({ minMarginPct: 0.7 }, 'high'), 'conditionalRefund');
  assert.equal(E.pickGuarantee({ minMarginPct: 0.4 }, 'low'), 'conditionalFreeMonth');
});

test('nameOffer uses MAGIC order per language', () => {
  const parts = { magnet: 'New Year', avatar: 'Desk-to-Fit', goal: 'Fat-Loss', interval: '8-Week', container: 'Challenge' };
  assert.equal(E.nameOffer(parts, 'en'), 'New Year Desk-to-Fit 8-Week Fat-Loss Challenge');
  assert.equal(E.nameOffer({ container: 'تحدي', interval: '8 أسابيع', goal: 'لخسارة الدهون', avatar: 'للموظفين', magnet: '' }, 'ar'),
    'تحدي 8 أسابيع لخسارة الدهون للموظفين');
  assert.equal(E.nameOffer({}, 'en'), '');
});

test('content: every guarantee has a valid remedy and ids are unique', () => {
  for (const g of C.GUARANTEES) assert.ok(E.REMEDIES.includes(g.remedy), g.id);
  for (const id of E.GUARANTEE_LADDER) assert.ok(C.GUARANTEES.some((g) => g.id === id), id);
  for (const list of [C.OBJECTIONS, C.DELIVERABLES, C.BONUSES, C.GUARANTEES]) {
    const ids = list.map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length);
  }
  assert.ok(C.OBJECTIONS.length >= 8);
  // every engine id has a bilingual label, and the hook bank is Arabic-only and unique
  for (const [ids, labels] of [[E.AD_STAGES, C.AD_STAGES], [E.AD_FORMATS, C.AD_FORMATS], [E.FIRST_STEPS, C.FIRST_STEPS]]) {
    assert.deepEqual(Object.keys(labels).sort(), ids.slice().sort());
  }
  assert.deepEqual(Object.keys(C.AD_PLATFORMS).sort(), E.AD_PLATFORMS.slice().sort());
  assert.ok(C.HOOK_BANK.length >= E.HOOKS_COUNT);
  assert.equal(new Set(C.HOOK_BANK.map((h) => h.text)).size, C.HOOK_BANK.length);
  for (const h of C.HOOK_BANK) assert.ok(!E.hasLatin(h.text, ''), h.text);
  assert.ok(C.BONUSES.length >= 2);
});

test('content: every UI key exists in both languages', () => {
  assert.deepEqual(Object.keys(C.UI.ar).sort(), Object.keys(C.UI.en).sort());
  const bilingual = [].concat(
    C.OBJECTIONS.flatMap((o) => [o.problem, o.solution]), C.DELIVERABLES.map((d) => d.name), C.BONUSES.map((b) => b.name),
    C.GUARANTEES.flatMap((g) => [g.name, g.text]), C.SCARCITY, Object.values(C.AD_STAGES), Object.values(C.AD_FORMATS),
    Object.values(C.FIRST_STEPS), Object.values(C.AD_PLATFORMS).flatMap((x) => [x.name, x.why]), C.SCALING, [C.POSITIONING_TPL],
    Object.values(C.DREAM), Object.values(C.LEVER_ADVICE), [C.DISCLAIMER]);
  for (const b of bilingual) assert.ok(b.en && b.ar, JSON.stringify(b));
});

test('examples/amman-gym.json is identical to EXAMPLE_GYM', () => {
  const file = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'examples', 'amman-gym.json'), 'utf8'));
  assert.deepEqual(file, EX);
});

// ---------- campaign (advertising-fundamentals) ----------
const heroEx = () => E.tierEconomics(EX.tiers[EX.heroTier], Object.assign({}, EX.gym, { remedy: 'freeMonth' }));
const targetsIn = () => ({ leadToMember: EX.ads.leadToMember, spots: EX.offer.scarcity.spots, split: EX.ads.split });

test('campaignTargets: hand-calculated for the example gym', () => {
  // hero = core: allowable CAC 87.77 (see tierEconomics test); leadToMember 20%; 8 spots (one group); split 60/30/10
  const r = E.campaignTargets(heroEx(), targetsIn());
  assert.equal(r.valid, true);
  assert.equal(r.targetCpa.toFixed(2), '87.77');
  assert.equal(r.maxCpl.toFixed(2), '17.55');          // 87.7665 × 0.2
  assert.equal(r.cohortBudget.toFixed(2), '702.13');   // 87.7665 × 8
  assert.equal(r.budgetByStage.cold.toFixed(2), '421.28');
  assert.equal(r.budgetByStage.warm.toFixed(2), '210.64');
  assert.equal(r.budgetByStage.hot.toFixed(2), '70.21');
  assert.equal(r.killSpend.toFixed(2), '35.11');       // 2 × max CPL
  assert.equal(r.hookRateMin, 0.25);
  assert.equal(r.frequencyMax, 3);
});

test('campaignTargets: invalid inputs return errors, never NaN', () => {
  const codes = (hero, inp) => E.campaignTargets(hero, inp).errors.map((e) => e.field + ':' + e.code);
  assert.deepEqual(codes({ valid: false }, targetsIn()), ['hero:hero_invalid']);
  assert.deepEqual(codes(Object.assign(heroEx(), { allowableCac: 0 }), targetsIn()), ['hero:cac_not_positive']);
  assert.deepEqual(codes(heroEx(), Object.assign(targetsIn(), { leadToMember: 0 })), ['leadToMember:out_of_range']);
  assert.deepEqual(codes(heroEx(), Object.assign(targetsIn(), { leadToMember: 1.5 })), ['leadToMember:out_of_range']);
  assert.deepEqual(codes(heroEx(), Object.assign(targetsIn(), { spots: 0 })), ['spots:out_of_range']);
  assert.deepEqual(codes(heroEx(), Object.assign(targetsIn(), { split: { cold: 60, warm: 30, hot: 9 } })), ['split:split_sum']);
  assert.deepEqual(codes(heroEx(), Object.assign(targetsIn(), { split: { cold: 60.5, warm: 30, hot: 9.5 } })),
    ['split.cold:out_of_range', 'split.hot:out_of_range']);
});

test('validateAds: the example campaign is valid', () => {
  assert.deepEqual(E.validateAds(EX.ads, EX.profile.gymName), { valid: true, errors: [] });
});

test('validateAds: rejects every rule break listed in the plan', () => {
  const cases = [
    ['19 hooks', (a) => { a.hooks.pop(); }, 'hooks:hooks_count'],
    ['an empty hook', (a) => { a.hooks[5].text = ' '; }, 'hooks:hooks_count'],
    ['2 test picks', (a) => { a.hooks[0].test = false; }, 'hooks:test_count'],
    ['no warm body', (a) => { a.bodies = a.bodies.filter((b) => b.stage !== 'warm'); a.bodies.push(Object.assign({}, a.bodies[0])); }, 'bodies:stages_missing'],
    ['6 bodies', (a) => { while (a.bodies.length < 6) a.bodies.push(Object.assign({}, a.bodies[0])); }, 'bodies:bodies_count'],
    ['Latin letters in a hook', (a) => { a.hooks[3].text = 'Join now يلا'; }, 'hooks.3:latin'],
    ['Latin token in the CTA', (a) => { a.cta = 'احجز now'; }, 'cta:latin'],
    ['Latin in a body', (a) => { a.bodies[0].text += ' gym'; }, 'bodies.0.text:latin'],
    ['split of 99', (a) => { a.split.hot = 9; }, 'split:split_sum'],
    ['duplicate hook', (a) => { a.hooks[7].text = a.hooks[6].text; }, 'hooks.7:duplicate'],
    ['radius 0', (a) => { a.radiusKm = 0; }, 'radiusKm:out_of_range'],
    ['radius 31', (a) => { a.radiusKm = 31; }, 'radiusKm:out_of_range'],
    ['ageMin ≥ ageMax', (a) => { a.ageMin = 35; }, 'ageMax:age_order'],
    ['4 platforms', (a) => { a.platforms = ['meta', 'googleSearch', 'tiktok', 'youtube']; }, 'platforms:invalid_platforms'],
    ['unknown platform', (a) => { a.platforms = ['meta', 'myspace']; }, 'platforms:invalid_platforms'],
    ['duplicate platform', (a) => { a.platforms = ['meta', 'meta']; }, 'platforms:invalid_platforms'],
    ['unknown body format', (a) => { a.bodies[0].format = 'hologram'; }, 'bodies.0.format:invalid_format'],
    ['unknown body stage', (a) => { a.bodies[0].stage = 'lukewarm'; }, 'bodies.0.stage:invalid_stage'],
    ['unknown first step', (a) => { a.firstStep = 'freeCar'; }, 'firstStep:invalid_first_step'],
    ['leadToMember 0', (a) => { a.leadToMember = 0; }, 'leadToMember:out_of_range'],
    ['empty CTA', (a) => { a.cta = ''; }, 'cta:required'],
    ['missing Arabic USP', (a) => { a.usp.ar = ''; }, 'usp:required'],
    ['missing positioning need', (a) => { delete a.positioning.need; }, 'positioning.need:required']
  ];
  for (const [name, mutate, want] of cases) {
    const a = JSON.parse(JSON.stringify(EX.ads)); mutate(a);
    const got = E.validateAds(a, EX.profile.gymName).errors.map((e) => e.field + ':' + e.code);
    assert.ok(got.includes(want), `${name}: wanted ${want}, got ${got.join(', ')}`);
  }
});

test('hasLatin: allows InBody, CliQ and the gym brand name only', () => {
  assert.equal(E.hasLatin('منقيسك على InBody وبتدفع CliQ', ''), false);
  assert.equal(E.hasLatin('تعال على Magma بعبدون', 'Magma'), false);
  assert.equal(E.hasLatin('تعال على QuickSand', 'QuickSand'), false);
  assert.equal(E.hasLatin('تعال على Change Gym', 'Change Gym'), false);
  assert.equal(E.hasLatin('تعال هلأ now', 'Magma'), true);
  assert.equal(E.hasLatin('أحسن Gym بعمّان', 'Change Gym'), true);   // a word of the brand alone is not allowed
  assert.equal(E.hasLatin('45 دقيقة، 3 مرات!', ''), false);
});
