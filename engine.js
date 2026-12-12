/* Gym Offer Builder — pure calculation engine.
 * Classic script (no ES modules) so index.html works from file://.
 * Browser: window.Engine. Node: module.exports.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Engine = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var WEEKS_PER_MONTH = 4.345;
  var MAX_MONTHS = 24;          // documented retention cap for continuity
  var MONEY_MAX = 100000;       // JOD; upper bound on every money field
  var REMEDIES = ['refund', 'freeMonth', 'none'];

  // ---------- validation helpers ----------
  // rule: { min, exclusiveMin, max, maxCode }
  function checkNumber(errors, field, v, rule) {
    if (v === null || v === undefined || v === '') {
      errors.push({ field: field, code: 'required' }); return;
    }
    if (typeof v !== 'number' || Number.isNaN(v)) {
      errors.push({ field: field, code: 'not_a_number' }); return;
    }
    if (!Number.isFinite(v)) {
      errors.push({ field: field, code: 'not_finite' }); return;
    }
    if (rule.exclusiveMin !== undefined && v <= rule.exclusiveMin) {
      errors.push({ field: field, code: 'must_be_positive' }); return;
    }
    if (rule.min !== undefined && v < rule.min) {
      errors.push({ field: field, code: 'out_of_range' }); return;
    }
    if (rule.max !== undefined && v > rule.max) {
      errors.push({ field: field, code: rule.maxCode || 'out_of_range' });
    }
  }

  var MONEY = { min: 0, max: MONEY_MAX, maxCode: 'too_large' };
  var RATE = { min: 0, max: 1 };

  function validateTierInputs(tier, gym) {
    var e = [];
    checkNumber(e, 'P', tier.P, { exclusiveMin: 0, max: MONEY_MAX, maxCode: 'too_large' });
    checkNumber(e, 'W', tier.W, { exclusiveMin: 0, max: 52, maxCode: 'too_large' });
    checkNumber(e, 'S', tier.S, { min: 0, max: 200, maxCode: 'too_large' });
    checkNumber(e, 'M', tier.M, MONEY);
    checkNumber(e, 'C', gym.C, MONEY);
    checkNumber(e, 'H', gym.H, MONEY);
    checkNumber(e, 'S_free', gym.S_free === undefined ? 0 : gym.S_free,
      { min: 0, max: 200, maxCode: 'too_large' });
    checkNumber(e, 'f', gym.f, RATE);
    checkNumber(e, 'g', gym.g, RATE);
    checkNumber(e, 'r', gym.r, RATE);
    checkNumber(e, 'minMarginPct', gym.minMarginPct, RATE);
    checkNumber(e, 'targetRatio', gym.targetRatio, { exclusiveMin: 0, max: 20, maxCode: 'too_large' });
    // coached group sessions: optional (older profiles have none), costed per member when present
    var Gw = gym.Gw === undefined ? 0 : gym.Gw;
    checkNumber(e, 'Gw', Gw, { min: 0, max: 14, maxCode: 'too_large' });
    if (typeof Gw === 'number' && Number.isFinite(Gw) && Gw > 0) {
      checkNumber(e, 'Hg', gym.Hg, MONEY);
      checkNumber(e, 'groupSize', gym.groupSize, { min: 1, max: 100, maxCode: 'too_large' });
      if (typeof gym.groupSize === 'number' && Number.isFinite(gym.groupSize) && gym.groupSize >= 1 && !Number.isInteger(gym.groupSize)) {
        e.push({ field: 'groupSize', code: 'not_integer' });
      }
    }
    if (REMEDIES.indexOf(gym.remedy) === -1) e.push({ field: 'remedy', code: 'invalid_remedy' });
    // churn only matters when there is continuity revenue
    var rOk = typeof gym.r === 'number' && Number.isFinite(gym.r);
    var mOk = typeof tier.M === 'number' && Number.isFinite(tier.M);
    if (rOk && mOk && gym.r > 0 && tier.M > 0) {
      checkNumber(e, 'churn', gym.churn, { exclusiveMin: 0, max: 1 });
    }
    return e;
  }

  // ---------- economics ----------
  function tierEconomics(tier, gym) {
    tier = tier || {}; gym = gym || {};
    var errors = validateTierInputs(tier, gym);
    if (errors.length) return { valid: false, errors: errors };

    var P = tier.P, W = tier.W, S = tier.S, M = tier.M;
    var C = gym.C, H = gym.H, f = gym.f, g = gym.g, r = gym.r;
    var S_free = gym.S_free === undefined ? 0 : gym.S_free;
    var remedy = gym.remedy;

    var packageMonths = W / WEEKS_PER_MONTH;
    // each member's share of the coach's pay for the group sessions in the programme
    var Gw = gym.Gw === undefined ? 0 : gym.Gw;
    var groupCost = Gw > 0 ? (gym.Hg * Gw * W) / gym.groupSize : 0;
    var packageCost = C * packageMonths + H * S + groupCost + f * P;
    var remedyCost = remedy === 'refund' ? P
      : remedy === 'freeMonth' ? C + H * S_free
      : 0;

    var hasContinuity = r > 0 && M > 0;
    var rawMonths = hasContinuity ? 1 / gym.churn : 0;
    var continuityMonths = Math.min(rawMonths, MAX_MONTHS);
    var continuityMonthlyMargin = M - C - f * M;

    // remedyCost is already 0 for the anti-guarantee, so g is effectively ignored there.
    var guaranteeCost = g * remedyCost;
    var packageMargin = P - packageCost - guaranteeCost;
    // continuityMonths is 0 without continuity, so this is exactly 0 then.
    var continuityValue = hasContinuity ? r * continuityMonths * continuityMonthlyMargin : 0;
    var ltv = packageMargin + continuityValue;

    var packageMarginPct = packageMargin / P;
    var allowableCac = ltv / gym.targetRatio;

    return {
      valid: true,
      packageCost: packageCost,
      groupCost: groupCost,
      guaranteeCost: guaranteeCost,
      packageMargin: packageMargin,
      packageMarginPct: packageMarginPct,
      continuityMonths: continuityMonths,
      continuityMonthlyMargin: continuityMonthlyMargin,
      continuityValue: continuityValue,
      ltv: ltv,
      allowableCac: allowableCac,
      flags: {
        belowMinMargin: packageMarginPct < gym.minMarginPct,
        paybackOnPackage: packageMargin >= allowableCac,
        retentionCapped: hasContinuity && rawMonths > MAX_MONTHS,
        negativeLtv: ltv < 0
      }
    };
  }

  // ---------- value equation ----------
  var VALUE_FIELDS = ['dream', 'likelihood', 'timeDelay', 'effort'];

  function valueScore(v) {
    v = v || {};
    var errors = [];
    VALUE_FIELDS.forEach(function (k) {
      var x = v[k];
      if (x === null || x === undefined || x === '') errors.push({ field: k, code: 'required' });
      else if (typeof x !== 'number' || !Number.isInteger(x)) errors.push({ field: k, code: 'not_integer' });
      else if (x < 1 || x > 10) errors.push({ field: k, code: 'out_of_range' });
    });
    if (errors.length) return { valid: false, errors: errors };

    var score = (v.dream * v.likelihood) / (v.timeDelay * v.effort); // 0.01 .. 100
    var normalized = ((Math.log10(score) + 2) / 4) * 100;            // 0 .. 100
    // weakest lever = the one furthest from its ideal value
    var badness = {
      dream: 10 - v.dream,
      likelihood: 10 - v.likelihood,
      timeDelay: v.timeDelay - 1,
      effort: v.effort - 1
    };
    var weakest = VALUE_FIELDS.reduce(function (a, b) { return badness[b] > badness[a] ? b : a; });
    return { valid: true, score: score, normalized: normalized, weakest: weakest };
  }

  // ---------- stack ----------
  function buildStack(selected) {
    var items = (selected || []).filter(function (it) {
      return it && typeof it.value === 'number' && Number.isFinite(it.value) &&
        it.value >= 0 && it.value <= MONEY_MAX;
    }).slice().sort(function (a, b) { return b.value - a.value; });
    var totalValue = items.reduce(function (s, it) { return s + it.value; }, 0);
    return { items: items, totalValue: totalValue };
  }

  // ---------- guarantee recommendation ----------
  var GUARANTEE_LADDER = ['conditionalFreeMonth', 'conditionalRefund', 'unconditional'];

  function pickGuarantee(gym, riskTolerance) {
    var level = { low: 0, medium: 1, high: 2 }[riskTolerance];
    if (level === undefined) level = 0;
    // a gym that needs a high margin floor should not take refund risk lightly
    if (gym && typeof gym.minMarginPct === 'number' && gym.minMarginPct >= 0.6 && level > 0) level -= 1;
    return GUARANTEE_LADDER[level];
  }

  // ---------- MAGIC naming ----------
  // parts: { magnet, avatar, goal, interval, container } (already localised strings)
  function nameOffer(parts, lang) {
    parts = parts || {};
    var order = lang === 'ar'
      ? ['container', 'interval', 'goal', 'avatar', 'magnet']
      : ['magnet', 'avatar', 'interval', 'goal', 'container'];
    return order
      .map(function (k) { return typeof parts[k] === 'string' ? parts[k].trim() : ''; })
      .filter(Boolean)
      .join(' ')
      .replace(/\s+/g, ' ');
  }

  // ---------- campaign (advertising-fundamentals) ----------
  // Ids only; bilingual labels live in content.js.
  var AD_STAGES = ['cold', 'warm', 'hot'];
  var AD_FORMATS = ['talkingHead', 'demo', 'beforeAfter', 'testimonial', 'threeReasons', 'founderStory', 'boldStatic'];
  var AD_PLATFORMS = ['meta', 'googleSearch', 'tiktok', 'snapchat', 'youtube'];
  var FIRST_STEPS = ['freeInbody', 'freeClass', 'pass3day', 'paidAssessment'];
  var HOOKS_COUNT = 20, TEST_COUNT = 3, BODIES_MIN = 3, BODIES_MAX = 5;
  var ALLOWED_LATIN = ['InBody', 'CliQ'];
  var HOOK_RATE_MIN = 0.25, FREQUENCY_MAX = 3, KILL_MULTIPLE = 2;

  function nonEmpty(s) { return typeof s === 'string' && s.trim() !== ''; }
  function bilingualOk(o) { return o !== null && typeof o === 'object' && nonEmpty(o.en) && nonEmpty(o.ar); }
  function isInt(v, min, max) { return typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max; }

  // "Arabic only": after removing allowed tokens (InBody, CliQ and the gym's full Latin brand name),
  // no Latin letter may remain. Digits and punctuation are fine. Only the whole brand name is allowed,
  // so generic words inside it ("Gym" in "Change Gym") can't slip through on their own.
  function hasLatin(text, brandName) {
    var s = String(text);
    var tokens = ALLOWED_LATIN.slice();
    if (nonEmpty(brandName)) tokens.push(brandName.trim());
    tokens.sort(function (a, b) { return b.length - a.length; }).forEach(function (tk) { s = s.split(tk).join(' '); });
    return /[A-Za-z]/.test(s);
  }

  function validateSplit(e, split) {
    var parts = ['cold', 'warm', 'hot'];
    if (!split || typeof split !== 'object') { e.push({ field: 'split', code: 'required' }); return; }
    var ok = true;
    parts.forEach(function (k) { if (!isInt(split[k], 0, 100)) { ok = false; e.push({ field: 'split.' + k, code: 'out_of_range' }); } });
    if (ok && split.cold + split.warm + split.hot !== 100) e.push({ field: 'split', code: 'split_sum' });
  }

  function validateAds(ads, brandName) {
    var e = [];
    if (!ads || typeof ads !== 'object') return { valid: false, errors: [{ field: 'ads', code: 'required' }] };
    ['desire', 'usp', 'bigIdea'].forEach(function (k) { if (!bilingualOk(ads[k])) e.push({ field: k, code: 'required' }); });
    var pos = ads.positioning || {};
    ['category', 'who', 'need'].forEach(function (k) { if (!bilingualOk(pos[k])) e.push({ field: 'positioning.' + k, code: 'required' }); });

    // hooks: exactly 20, all written, exactly 3 picked to test, no duplicates, Arabic only
    var hooks = Array.isArray(ads.hooks) ? ads.hooks : [];
    var written = hooks.filter(function (h) { return h && nonEmpty(h.text); });
    if (hooks.length !== HOOKS_COUNT || written.length !== HOOKS_COUNT) e.push({ field: 'hooks', code: 'hooks_count' });
    if (hooks.filter(function (h) { return h && h.test === true; }).length !== TEST_COUNT) e.push({ field: 'hooks', code: 'test_count' });
    var seen = {};
    hooks.forEach(function (h, i) {
      if (!h || !nonEmpty(h.text)) return;
      var key = h.text.trim().replace(/\s+/g, ' ');
      if (seen[key]) e.push({ field: 'hooks.' + i, code: 'duplicate' });
      seen[key] = true;
      if (hasLatin(h.text, brandName)) e.push({ field: 'hooks.' + i, code: 'latin' });
    });

    // bodies: 3–5, known stage and format, text written, Arabic only, all three stages covered
    var bodies = Array.isArray(ads.bodies) ? ads.bodies : [];
    if (bodies.length < BODIES_MIN || bodies.length > BODIES_MAX) e.push({ field: 'bodies', code: 'bodies_count' });
    var stages = {};
    bodies.forEach(function (b, i) {
      b = b || {};
      if (AD_STAGES.indexOf(b.stage) === -1) e.push({ field: 'bodies.' + i + '.stage', code: 'invalid_stage' });
      else stages[b.stage] = true;
      if (AD_FORMATS.indexOf(b.format) === -1) e.push({ field: 'bodies.' + i + '.format', code: 'invalid_format' });
      if (!nonEmpty(b.text)) e.push({ field: 'bodies.' + i + '.text', code: 'required' });
      else if (hasLatin(b.text, brandName)) e.push({ field: 'bodies.' + i + '.text', code: 'latin' });
    });
    if (AD_STAGES.some(function (st) { return !stages[st]; })) e.push({ field: 'bodies', code: 'stages_missing' });

    if (!nonEmpty(ads.cta)) e.push({ field: 'cta', code: 'required' });
    else if (hasLatin(ads.cta, brandName)) e.push({ field: 'cta', code: 'latin' });

    // strategy
    if (FIRST_STEPS.indexOf(ads.firstStep) === -1) e.push({ field: 'firstStep', code: 'invalid_first_step' });
    if (!isInt(ads.radiusKm, 1, 30)) e.push({ field: 'radiusKm', code: 'out_of_range' });
    var aOk = isInt(ads.ageMin, 18, 65), bOk = isInt(ads.ageMax, 18, 65);
    if (!aOk) e.push({ field: 'ageMin', code: 'out_of_range' });
    if (!bOk) e.push({ field: 'ageMax', code: 'out_of_range' });
    if (aOk && bOk && ads.ageMin >= ads.ageMax) e.push({ field: 'ageMax', code: 'age_order' });
    validateSplit(e, ads.split);
    var pl = Array.isArray(ads.platforms) ? ads.platforms : [];
    var plUnique = pl.filter(function (p, i) { return pl.indexOf(p) === i; });
    if (pl.length < 1 || pl.length > 3 || plUnique.length !== pl.length ||
        pl.some(function (p) { return AD_PLATFORMS.indexOf(p) === -1; })) e.push({ field: 'platforms', code: 'invalid_platforms' });
    var ltm = ads.leadToMember;
    if (typeof ltm !== 'number' || !Number.isFinite(ltm) || ltm <= 0 || ltm > 1) e.push({ field: 'leadToMember', code: 'out_of_range' });

    return { valid: e.length === 0, errors: e };
  }

  // Turns the hero tier's allowable CAC into ad targets.
  // inputs: { leadToMember (0<x≤1), spots (1–100 integer), split {cold,warm,hot} summing to 100 }
  function campaignTargets(heroEcon, inputs) {
    inputs = inputs || {};
    var e = [];
    if (!heroEcon || heroEcon.valid !== true) e.push({ field: 'hero', code: 'hero_invalid' });
    else if (!(heroEcon.allowableCac > 0)) e.push({ field: 'hero', code: 'cac_not_positive' });
    var ltm = inputs.leadToMember;
    if (typeof ltm !== 'number' || !Number.isFinite(ltm) || ltm <= 0 || ltm > 1) e.push({ field: 'leadToMember', code: 'out_of_range' });
    if (!isInt(inputs.spots, 1, 100)) e.push({ field: 'spots', code: 'out_of_range' });
    validateSplit(e, inputs.split);
    if (e.length) return { valid: false, errors: e };

    var cac = heroEcon.allowableCac;
    // A member costs CPL ÷ leadToMember, so for that to stay within CAC the lead must cost at most CAC × leadToMember.
    var maxCpl = cac * ltm;
    // Filling every cohort spot at the CAC ceiling is the most the cohort's ads may cost.
    var cohortBudget = cac * inputs.spots;
    var sp = inputs.split;
    return {
      valid: true,
      targetCpa: cac,
      maxCpl: maxCpl,
      cohortBudget: cohortBudget,
      budgetByStage: { cold: cohortBudget * sp.cold / 100, warm: cohortBudget * sp.warm / 100, hot: cohortBudget * sp.hot / 100 },
      killSpend: KILL_MULTIPLE * maxCpl,       // stop an ad that spent this with no lead
      hookRateMin: HOOK_RATE_MIN,
      frequencyMax: FREQUENCY_MAX
    };
  }

  return {
    AD_STAGES: AD_STAGES,
    AD_FORMATS: AD_FORMATS,
    AD_PLATFORMS: AD_PLATFORMS,
    FIRST_STEPS: FIRST_STEPS,
    HOOKS_COUNT: HOOKS_COUNT,
    TEST_COUNT: TEST_COUNT,
    hasLatin: hasLatin,
    validateAds: validateAds,
    campaignTargets: campaignTargets,
    WEEKS_PER_MONTH: WEEKS_PER_MONTH,
    MAX_MONTHS: MAX_MONTHS,
    MONEY_MAX: MONEY_MAX,
    REMEDIES: REMEDIES,
    GUARANTEE_LADDER: GUARANTEE_LADDER,
    tierEconomics: tierEconomics,
    valueScore: valueScore,
    buildStack: buildStack,
    pickGuarantee: pickGuarantee,
    nameOffer: nameOffer
  };
});
