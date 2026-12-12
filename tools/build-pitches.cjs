#!/usr/bin/env node
/* Builds bilingual pitch pages and campaign briefs (pitches/briefs/) from pitches/data/*.json,
 * using the same engine as the Offer Builder.
 * Usage: node tools/build-pitches.cjs [--data DIR] [--out DIR] [--by "Prepared by"]
 * Exits 1 (and writes nothing) if any profile fails validation.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const E = require('../engine.js');
const C = require('../content.js');

const ROOT = path.join(__dirname, '..');
const LANGS = ['en', 'ar'];
const SECTIONS = ['cover', 'found', 'opportunity', 'offer', 'campaign', 'economics', 'rollout', 'questions', 'next', 'disclaimer'];
const BRIEF_SECTIONS = ['cover', 'research', 'desire', 'usp', 'bigIdea', 'positioning', 'strategy', 'creative', 'platforms', 'measurement', 'scaling', 'disclaimer'];
const AD_LIBRARY = /^https:\/\/www\.facebook\.com\/ads\/library\//;
const PREMIUM = ['quicksand', 'magma'];
const GYM_KEYS = ['rating', 'reviews', 'format', 'noComplaints', 'lateHours'];
const NEED_KEYS = ['noNewMemberAds', 'noWebsite', 'weakInstagram', 'roomToGrow', 'ownerKnown'];

// Pitch-page strings (the Offer Builder's own strings stay in content.js)
const UI = {
  en: {
    toggle: 'العربية', print: 'Print / Save PDF', preparedFor: 'Offer proposal for', preparedBy: 'Prepared by',
    date: 'Research date', found: 'What we found', opportunity: 'The opportunity', offer: 'The offer',
    economics: 'The economics', rollout: 'First 90 days', questions: 'Questions to confirm with you',
    next: 'Next step', estimate: 'Estimate, to confirm', confirmed: 'Confirmed',
    nextText: 'We open this offer together in the Offer Builder, replace every estimate with your real numbers, and lock the first cohort date.',
    source: 'source', hero: 'Recommended', tier: 'Tier', weeks: 'Weeks', oneToOne: '1:1 sessions', price: 'Programme price',
    then: 'Then / month', margin: 'Package margin', marginPct: 'Margin %', ltv: 'LTV per member',
    cac: 'Max cost to acquire (CAC)', flags: 'Notes', stack: 'What the member gets', total: 'Total stated value',
    bonus: 'Bonus', guarantee: 'Guarantee', scarcity: 'Why now', logistics: 'Built for their schedule',
    dream: 'Promise', monthly: 'Estimated current monthly price', assumptions: 'Assumptions used',
    a_C: 'Variable cost / member / month', a_H: 'Coach cost / 1:1 session', a_f: 'Payment fee', a_g: 'Guarantee claim rate',
    a_r: 'Stay on after the programme', a_churn: 'Monthly churn after', a_min: 'Your minimum margin', a_ratio: 'Target LTV:CAC',
    a_Gw: 'Coached group sessions / week', a_Hg: 'Coach cost / group session', a_groupSize: 'Members per group',
    segment: 'Young professionals (23–35, desk jobs) who are not training today and want to lose weight or build a better physique.',
    indexTitle: 'West Amman gym pitches', gym: 'Gym', area: 'Area', maps: 'Maps rating', offerName: 'Proposed offer',
    heroPrice: 'Hero price', fit: 'Score (0–10)', gymPart: 'gym', needPart: 'need', toCheck: 'to check in person', links: 'Files', pitch: 'Pitch', json: 'Tool JSON',
    indexNote: 'Score = gym fit (5) + need for our services (5), +1 each. Gym fit: rating ≥ 4.6, ≥ 150 reviews, runs coaching or classes, no service complaints in the reviews seen, open until 22:00 or later. Need: no Meta ads aimed at new members, no website or online booking, a weak or quiet Instagram, room for more members, an owner we can reach who decides. Points not yet known count 0 and are listed to check in person. For our own use only: the score is not shown on the pitch pages. All money figures are estimates until confirmed with the owner.',
    flag_belowMinMargin: 'below minimum margin', flag_paybackOnPackage: 'programme alone pays back CAC',
    flag_retentionCapped: 'retention capped at 24 months', flag_negativeLtv: 'negative LTV', reviews: 'reviews',
    campaign: 'How we would advertise it', testHooks: 'First 3 hooks to test (Arabic, Jordanian)', briefLink: 'Open the full campaign brief',
    brief: 'Brief', backToPitch: 'Back to the pitch', competitorAds: 'Your competitors\' ads right now'
  },
  ar: {
    toggle: 'English', print: 'طباعة / حفظ PDF', preparedFor: 'مقترح عرض لـ', preparedBy: 'إعداد',
    date: 'تاريخ البحث', found: 'ماذا وجدنا', opportunity: 'الفرصة', offer: 'العرض',
    economics: 'الأرقام', rollout: 'أول 90 يوماً', questions: 'أسئلة نؤكدها معك',
    next: 'الخطوة التالية', estimate: 'تقديري، بانتظار التأكيد', confirmed: 'مؤكد',
    nextText: 'نفتح هذا العرض معاً في أداة بناء العروض، ونستبدل كل رقم تقديري بأرقامك الحقيقية، ونحدد موعد أول دفعة.',
    source: 'المصدر', hero: 'المقترحة', tier: 'الفئة', weeks: 'الأسابيع', oneToOne: 'جلسات خاصة', price: 'سعر البرنامج',
    then: 'بعدها / شهرياً', margin: 'هامش البرنامج', marginPct: 'نسبة الهامش', ltv: 'القيمة الدائمة للعضو',
    cac: 'أقصى تكلفة لاكتساب عضو', flags: 'ملاحظات', stack: 'ماذا يحصل العضو', total: 'القيمة الإجمالية المعلنة',
    bonus: 'هدية', guarantee: 'الضمان', scarcity: 'لماذا الآن', logistics: 'مصمم على مواعيدهم',
    dream: 'الوعد', monthly: 'الاشتراك الشهري الحالي (تقديري)', assumptions: 'الافتراضات المستخدمة',
    a_C: 'التكلفة المتغيرة لكل عضو شهرياً', a_H: 'تكلفة المدرب لكل جلسة خاصة', a_f: 'رسوم الدفع', a_g: 'نسبة المطالبة بالضمان',
    a_r: 'نسبة من يستمر بعد البرنامج', a_churn: 'نسبة الإلغاء الشهرية بعدها', a_min: 'أدنى هامش تقبله', a_ratio: 'نسبة LTV:CAC المستهدفة',
    a_Gw: 'الحصص الجماعية مع مدرب أسبوعياً', a_Hg: 'تكلفة المدرب لكل حصة جماعية', a_groupSize: 'عدد الأعضاء في المجموعة',
    segment: 'الموظفون الشباب (23–35 عاماً، أعمال مكتبية) الذين لا يتمرنون حالياً ويريدون إنقاص الوزن أو بناء جسم أفضل.',
    indexTitle: 'عروض نوادي غرب عمّان', gym: 'النادي', area: 'المنطقة', maps: 'تقييم الخرائط', offerName: 'العرض المقترح',
    heroPrice: 'سعر الفئة المقترحة', fit: 'التقييم (0–10)', gymPart: 'النادي', needPart: 'الحاجة', toCheck: 'للتحقق شخصياً', links: 'الملفات', pitch: 'العرض التقديمي', json: 'ملف الأداة',
    indexNote: 'التقييم = ملاءمة النادي (5) + حاجته لخدماتنا (5)، بنقطة لكل بند. ملاءمة النادي: تقييم 4.6 أو أعلى، 150 مراجعة أو أكثر، تدريب أو حصص قائمة، لا شكاوى من الخدمة في المراجعات التي قرأناها، ومفتوح حتى 22:00 أو بعدها. الحاجة: لا إعلانات على ميتا موجهة لأعضاء جدد، لا موقع إلكتروني أو حجز عبر الإنترنت، حساب إنستغرام ضعيف أو غير نشط، مجال لأعضاء جدد، وصاحب قرار يمكن الوصول إليه. البنود غير المعروفة بعد تُحسب صفراً وتُذكر للتحقق شخصياً. للاستخدام الداخلي فقط: لا يظهر التقييم في صفحات العروض. جميع الأرقام المالية تقديرية حتى يؤكدها صاحب النادي.',
    flag_belowMinMargin: 'أقل من الهامش الأدنى', flag_paybackOnPackage: 'البرنامج وحده يغطي تكلفة الاكتساب',
    flag_retentionCapped: 'الاستمرار محدود بـ 24 شهراً', flag_negativeLtv: 'قيمة دائمة سالبة', reviews: 'مراجعة',
    campaign: 'كيف سنعلن عنه', testHooks: 'أول 3 خطافات للاختبار (باللهجة الأردنية)', briefLink: 'افتح ملخص الحملة كاملاً',
    brief: 'ملخص الحملة', backToPitch: 'العودة إلى العرض', competitorAds: 'إعلانات منافسيك الآن'
  }
};

// ---------- helpers ----------
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byId = (list, id) => list.find((x) => x.id === id) || null;
const isObj = (o) => o !== null && typeof o === 'object' && !Array.isArray(o);
const L = (o, lg) => (o ? o[lg] || '' : '');
const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
const cur = (lg) => (lg === 'ar' ? 'د.أ' : 'JOD');
const money = (n, lg) => (Number.isFinite(n) ? `${n.toFixed(2)} ${cur(lg)}` : '—');
const pct = (x, lg) => (Number.isFinite(x) ? (x * 100).toFixed(1).replace(/\.0$/, '') + (lg === 'ar' ? '٪' : '%') : '—');
function weeksLabel(W, lg) {
  if (lg === 'en') return `${W} weeks`;
  if (W === 1) return 'أسبوع واحد';
  if (W === 2) return 'أسبوعين';
  if (W >= 3 && W <= 10) return `${W} أسابيع`;
  return `${W} أسبوعاً`;
}
function fmtDate(iso, lg) {
  if (!iso) return '—';
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return esc(iso);
  return d.toLocaleDateString(lg === 'ar' ? 'ar-JO-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}
const remedyOf = (p) => (byId(C.GUARANTEES, p.offer && p.offer.guaranteeId) || {}).remedy;
const gymForCalc = (p) => Object.assign({}, p.gym, { remedy: remedyOf(p) });

// ---------- validation (shared with tests) ----------
function bilingual(o) { return isObj(o) && typeof o.en === 'string' && o.en.trim() && typeof o.ar === 'string' && o.ar.trim(); }
function bilingualList(o, min, max) {
  return isObj(o) && Array.isArray(o.en) && Array.isArray(o.ar) && o.en.length === o.ar.length &&
    o.en.length >= min && o.en.length <= max && o.en.concat(o.ar).every((s) => typeof s === 'string' && s.trim());
}

function computeProfile(p) {
  const g = gymForCalc(p);
  const econ = p.tiers.map((t) => E.tierEconomics(t, g));
  const hero = econ[p.heroTier];
  const vs = E.valueScore(p.value);
  const m = p.meta || {};
  const maps = m.maps || {};
  // Score = gym fit (5) + need for our services (5). Need points can be null (not known yet: check in person).
  const sf = isObj(m.fit) ? m.fit : {};
  const fg = isObj(sf.gym) ? sf.gym : {};
  const fn = isObj(sf.need) ? sf.need : {};
  const fitParts = {
    gym: {
      rating: typeof maps.rating === 'number' && maps.rating >= 4.6,
      reviews: typeof maps.reviews === 'number' && maps.reviews >= 150,
      format: fg.format === true, noComplaints: fg.noComplaints === true, lateHours: fg.lateHours === true
    },
    need: {}
  };
  for (const k of NEED_KEYS) fitParts.need[k] = fn[k] === true ? true : fn[k] === false ? false : null;
  const gymScore = Object.values(fitParts.gym).filter((v) => v === true).length;
  const needScore = Object.values(fitParts.need).filter((v) => v === true).length;
  const toCheck = NEED_KEYS.filter((k) => fitParts.need[k] === null);
  const fit = gymScore + needScore;
  const ads = p.ads || {};
  const targets = E.campaignTargets(hero, { leadToMember: ads.leadToMember, spots: p.offer && p.offer.scarcity && p.offer.scarcity.spots, split: ads.split });
  return { econ, hero, vs, fitParts, fit, gymScore, needScore, toCheck, targets };
}

function validateProfile(p, fileName) {
  const errs = [];
  const e = (msg) => errs.push(`${fileName || (p && p.meta && p.meta.slug) || '?'}: ${msg}`);
  if (!isObj(p) || !isObj(p.gym) || !Array.isArray(p.tiers) || p.tiers.length !== 3 || !isObj(p.offer) || !isObj(p.avatar) || !isObj(p.meta) || !isObj(p.pitch)) {
    e('missing top-level structure'); return errs;
  }
  for (const k of Object.keys(C.EXAMPLE_GYM)) if (!(k in p)) e(`missing key ${k}`);
  const m = p.meta;
  if (!/^[a-z0-9-]+$/.test(m.slug || '')) e('meta.slug invalid');
  if (fileName && fileName !== `${m.slug}.json`) e(`file name must be ${m.slug}.json`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(m.researchDate || '')) e('meta.researchDate invalid');
  if (!Array.isArray(m.sources) || !m.sources.length || !m.sources.every((u) => /^https:\/\//.test(u))) e('meta.sources needs https URLs');
  else if (!m.sources.some((u) => AD_LIBRARY.test(u))) e('meta.sources needs the gym\'s Meta Ad Library URL');
  if (!Array.isArray(m.confirmed)) e('meta.confirmed must be an array');
  if (!isObj(m.maps) || typeof m.maps.rating !== 'number' || typeof m.maps.reviews !== 'number' || !/^https:\/\//.test(m.maps.url || '')) e('meta.maps {rating, reviews, url} required');
  const mustEstimate = ['profile.monthlyPrice', 'gym.C', 'gym.H', 'gym.f', 'gym.g', 'gym.S_free', 'gym.r', 'gym.churn', 'gym.minMarginPct', 'gym.targetRatio', 'gym.Gw', 'gym.Hg', 'gym.groupSize']
    .concat(...p.tiers.map((t, i) => ['P', 'M', 'S', 'W'].map((f) => `tiers.${i}.${f}`)));
  if (!Array.isArray(m.estimated)) e('meta.estimated must be an array');
  else for (const k of mustEstimate) if (!m.estimated.includes(k) && !(m.confirmed || []).includes(k)) e(`meta.estimated missing ${k}`);

  const pi = p.pitch;
  if (!bilingualList(pi.found, 2, 4)) e('pitch.found must have 2–4 en/ar items');
  if (!bilingualList(pi.opportunity, 2, 3)) e('pitch.opportunity must have 2–3 en/ar items');
  if (!bilingual(pi.angle)) e('pitch.angle must be en/ar');
  if (!bilingual(pi.area)) e('pitch.area must be en/ar');
  if (!bilingualList(pi.rollout, 3, 3)) e('pitch.rollout must have exactly 3 en/ar steps');
  if (!bilingualList(pi.questions, 3, 5)) e('pitch.questions must have 3–5 en/ar items');

  if (!byId(C.GUARANTEES, p.offer.guaranteeId)) e('unknown guaranteeId');
  if (typeof p.heroTier !== 'number' || !p.tiers[p.heroTier]) e('heroTier invalid');
  const lists = [['avatar.objections', p.avatar.objections, C.OBJECTIONS], ['offer.deliverables', p.offer.deliverables, C.DELIVERABLES],
    ['offer.bonuses', p.offer.bonuses, C.BONUSES]];
  for (const [name, arr, src] of lists) {
    if (!Array.isArray(arr)) { e(`${name} must be an array`); continue; }
    for (const id of arr) if (!byId(src, id)) e(`${name}: unknown id ${id}`);
  }
  if ((p.avatar.objections || []).length < 8) e('need at least 8 objections');
  if ((p.offer.bonuses || []).length < 2) e('need at least 2 bonuses');
  // campaign: the same rules as the Offer Builder (engine.validateAds), plus the research block
  const av = E.validateAds(p.ads, p.profile && p.profile.gymName);
  for (const er of av.errors) e(`ads.${er.field}: ${er.code}`);
  const rs = p.research;
  if (!isObj(rs) || !Array.isArray(rs.customerWords) || rs.customerWords.length < 3 || rs.customerWords.length > 8 ||
      !rs.customerWords.every((w) => typeof w === 'string' && w.trim())) e('research.customerWords needs 3–8 phrases');
  if (!isObj(rs) || !isObj(rs.competitorAds) || !/^\d{4}-\d{2}-\d{2}$/.test(rs.competitorAds.date || '') ||
      !(typeof rs.competitorAds.notes === 'string' && rs.competitorAds.notes.trim())) e('research.competitorAds {date, notes} required');
  if (!C.DREAM[p.avatar.goal]) e('avatar.goal invalid');
  const n = p.offer.naming || {};
  if (!byId(C.NAMING.magnet, n.magnet) || !byId(C.NAMING.avatar, n.avatar) || !byId(C.NAMING.container, n.container)) e('offer.naming ids invalid');
  for (const t of p.tiers) if (!C.TIER_NAMES[t.id]) e(`unknown tier id ${t.id}`);
  if (errs.length) return errs;

  const r = computeProfile(p);
  r.econ.forEach((x, i) => {
    // A tier below the gym's minimum margin is shown with a flag, not rejected: the owner decides the margin.
    if (!x.valid) e(`tier ${i} invalid: ${JSON.stringify(x.errors)}`);
  });
  if (!r.vs.valid) e('value score invalid');
  if ((p.offer.deliverables || []).includes('smallGroup') && !(p.gym.Gw > 0)) e('offer includes small-group sessions but gym.Gw is 0, so their coach pay is not costed');
  const spots = p.offer.scarcity && p.offer.scarcity.spots;
  if (p.gym.Gw > 0 && typeof spots === 'number' && spots > p.gym.groupSize) e(`spots ${spots} is more than one group of ${p.gym.groupSize}`);
  if (r.hero && r.hero.valid && r.hero.allowableCac < 15) e(`hero allowable CAC ${r.hero.allowableCac.toFixed(2)} < 15`);
  if (!r.targets.valid) e(`campaign targets invalid: ${JSON.stringify(r.targets.errors)}`);

  // price bands anchored to the research
  const mp = p.profile.monthlyPrice;
  const premium = PREMIUM.includes(m.slug);
  const [lo, hi] = premium ? [90, 120] : [40, 60];
  if (!(typeof mp === 'number' && mp >= lo && mp <= hi)) e(`monthlyPrice ${mp} outside ${lo}–${hi}`);
  const hp = p.tiers[p.heroTier].P;
  if (!(hp >= 1.6 * mp && hp <= 2.6 * mp)) e(`hero P ${hp} outside 1.6–2.6 × ${mp}`);
  p.tiers.forEach((t, i) => { if (t.M > 0 && (t.M < 0.75 * mp || t.M > 1.25 * mp)) e(`tier ${i} M ${t.M} outside ±25% of ${mp}`); });

  // stored score parts: gym points are booleans (rating and reviews must match meta.maps); need points are true, false or null
  const f = isObj(m.fit) ? m.fit : {};
  if (!isObj(f.gym) || !isObj(f.need)) e('meta.fit needs {gym, need}');
  else {
    for (const k of GYM_KEYS) if (typeof f.gym[k] !== 'boolean') e(`meta.fit.gym.${k} must be a boolean`);
    for (const k of ['rating', 'reviews']) if (f.gym[k] !== r.fitParts.gym[k]) e(`meta.fit.gym.${k} is ${f.gym[k]} but computes to ${r.fitParts.gym[k]}`);
    for (const k of NEED_KEYS) if (!(k in f.need) || !(f.need[k] === true || f.need[k] === false || f.need[k] === null)) e(`meta.fit.need.${k} must be true, false or null`);
  }
  return errs;
}

// ---------- rendering ----------
function offerName(p, lg) {
  const n = p.offer.naming; const W = p.tiers[p.heroTier].W;
  return E.nameOffer({
    magnet: byId(C.NAMING.magnet, n.magnet)[lg], avatar: byId(C.NAMING.avatar, n.avatar)[lg],
    goal: C.NAMING.goal[p.avatar.goal][lg], interval: lg === 'en' ? `${W}-Week` : weeksLabel(W, lg),
    container: byId(C.NAMING.container, n.container)[lg]
  }, lg);
}

function flagsText(flags, lg) {
  return ['belowMinMargin', 'negativeLtv', 'paybackOnPackage', 'retentionCapped'].filter((k) => flags[k])
    .map((k) => `<span class="flag${k === 'paybackOnPackage' ? ' good' : (k === 'retentionCapped' ? '' : ' bad')}">${esc(UI[lg]['flag_' + k])}</span>`).join(' ');
}

function renderLang(p, r, lg, by) {
  const u = UI[lg]; const s = (k) => esc(u[k]);
  const m = p.meta; const pi = p.pitch; const hero = p.tiers[p.heroTier];
  const pending = m.estimated.some((k) => !m.confirmed.includes(k));
  const badge = pending ? `<span class="badge">${s('estimate')}</span>` : `<span class="badge ok">${s('confirmed')}</span>`;
  const weeks = weeksLabel(hero.W, lg);
  const li = (arr) => arr.map((x) => `<li>${esc(x)}</li>`).join('');

  const delivs = p.offer.deliverables.map((id) => byId(C.DELIVERABLES, id));
  const bons = p.offer.bonuses.map((id) => Object.assign({ bonus: true }, byId(C.BONUSES, id)));
  const stack = E.buildStack(delivs.concat(bons));
  const g = byId(C.GUARANTEES, p.offer.guaranteeId);
  const sc = p.offer.scarcity;
  const scVars = { spots: sc.spots, date: fmtDate(sc.cohortStart, lg), deadline: fmtDate(sc.bonusDeadline, lg) };
  const lx = p.logistics; const corp = lx.corporate || {};
  const logi = [];
  if (lx.cliq) logi.push(L(C.LOGISTICS.cliq, lg));
  if (lx.installments > 0) logi.push(fill(L(C.LOGISTICS.installments, lg), { n: lx.installments }));
  if (C.LOGISTICS.sessions[lx.sessions]) logi.push(L(C.LOGISTICS.sessions[lx.sessions], lg));
  (lx.slots || []).forEach((k) => C.LOGISTICS.slots[k] && logi.push(L(C.LOGISTICS.slots[k], lg)));
  if (lx.ramadan) logi.push(L(C.LOGISTICS.ramadan, lg));
  if (corp.enabled) logi.push(fill(L(C.LOGISTICS.corporate, lg), { n: corp.minGroup, pct: pct(corp.discountPct, lg) }));

  const tierRows = p.tiers.map((t, i) => {
    const x = r.econ[i];
    return `<tr class="${i === p.heroTier ? 'hero' : ''}"><td>${esc(L(C.TIER_NAMES[t.id], lg))}${i === p.heroTier ? ` <span class="tag">${s('hero')}</span>` : ''}</td>` +
      `<td class="num">${t.W}</td><td class="num">${t.S}</td><td class="num"><strong>${money(t.P, lg)}</strong></td><td class="num">${t.M > 0 ? money(t.M, lg) : '—'}</td>` +
      `<td class="num">${money(x.packageMargin, lg)}</td><td class="num">${pct(x.packageMarginPct, lg)}</td><td class="num">${money(x.ltv, lg)}</td>` +
      `<td class="num">${money(x.allowableCac, lg)}</td><td>${flagsText(x.flags, lg)}</td></tr>`;
  }).join('');
  const gy = p.gym;
  const assumptions = [['a_C', money(gy.C, lg)], ['a_H', money(gy.H, lg)], ['a_f', pct(gy.f, lg)], ['a_g', pct(gy.g, lg)],
    ['a_r', pct(gy.r, lg)], ['a_churn', pct(gy.churn, lg)], ['a_min', pct(gy.minMarginPct, lg)], ['a_ratio', `${gy.targetRatio}:1`]]
    .concat(gy.Gw > 0 ? [['a_Gw', String(gy.Gw)], ['a_Hg', money(gy.Hg, lg)], ['a_groupSize', String(gy.groupSize)]] : [])
    .map(([k, v]) => `<li>${s(k)}: <strong>${esc(v)}</strong></li>`).join('');
  const sources = m.sources.map((u2, i) => `<a href="${esc(u2)}" rel="noopener">${s('source')} ${i + 1}</a>`).join(' · ');

  return `
  <section data-section="cover" class="cover">
    <p class="eyebrow">${s('preparedFor')}</p>
    <h1>${esc(p.profile.gymName)}</h1>
    <p class="meta-line">${esc(pi.area[lg])} · ${s('date')}: ${esc(fmtDate(m.researchDate, lg))} · ${s('preparedBy')}: ${esc(by[lg])}</p>
    <p class="offer-name">${esc(offerName(p, lg))}</p>
    <p class="angle">${esc(pi.angle[lg])}</p>
  </section>
  <div class="cols">
    <section data-section="found"><h2>${s('found')}</h2><ul>${li(pi.found[lg])}</ul>
      <p class="small"><a href="${esc(m.maps.url)}" rel="noopener">Google Maps</a>: ${m.maps.rating} (${m.maps.reviews} ${s('reviews')}) · ${sources}</p></section>
    <section data-section="opportunity"><h2>${s('opportunity')}</h2><p class="small">${s('segment')}</p><ul>${li(pi.opportunity[lg])}</ul></section>
  </div>
  <section data-section="offer"><h2>${s('offer')}</h2>
    <p><strong>${s('dream')}:</strong> ${esc(fill(L(C.DREAM[p.avatar.goal], lg), { weeks }))}</p>
    <div class="cols">
      <div><h3>${s('stack')}</h3><table class="stack">${stack.items.map((it) => `<tr><td>${it.bonus ? `<span class="tag">${s('bonus')}</span> ` : ''}${esc(L(it.name, lg))}</td><td class="num">${money(it.value, lg)}</td></tr>`).join('')}
        <tr class="total"><td>${s('total')}</td><td class="num">${money(stack.totalValue, lg)}</td></tr></table></div>
      <div><h3>${s('guarantee')}</h3><p class="guarantee">${esc(L(g.text, lg))}</p>
        <h3>${s('scarcity')}</h3><ul>${C.SCARCITY.map((x) => `<li>${esc(fill(x[lg], scVars))}</li>`).join('')}</ul>
        <h3>${s('logistics')}</h3><ul>${li(logi)}</ul></div>
    </div>
  </section>
  ${campaignSection(p, r, lg, badge)}
  <section data-section="economics"><h2>${s('economics')} ${badge}</h2>
    <p class="small">${s('monthly')}: <strong>${money(p.profile.monthlyPrice, lg)}</strong></p>
    <table class="econ"><thead><tr><th>${s('tier')}</th><th>${s('weeks')}</th><th>${s('oneToOne')}</th><th>${s('price')}</th><th>${s('then')}</th><th>${s('margin')}</th><th>${s('marginPct')}</th><th>${s('ltv')}</th><th>${s('cac')}</th><th>${s('flags')}</th></tr></thead>
    <tbody>${tierRows}</tbody></table>
    <p class="small"><strong>${s('assumptions')}</strong></p><ul class="assumptions">${assumptions}</ul>
  </section>
  <div class="cols">
    <section data-section="rollout"><h2>${s('rollout')}</h2><ol>${li(pi.rollout[lg])}</ol></section>
    <section data-section="questions"><h2>${s('questions')}</h2><ol>${li(pi.questions[lg])}</ol></section>
  </div>
  <section data-section="next" class="next"><h2>${s('next')}</h2><p>${s('nextText')}</p></section>
  <p data-section="disclaimer" class="disclaimer">${esc(L(C.DISCLAIMER, lg))}</p>`;
}

// ---------- campaign (advertising-fundamentals) ----------
const T = (lg, k) => esc(C.UI[lg][k]);
const arSpan = (text) => `<span dir="rtl" lang="ar">${esc(text)}</span>`;
function positioningLine(ads, lg) {
  const pos = ads.positioning;
  return fill(C.POSITIONING_TPL[lg], { category: pos.category[lg], who: pos.who[lg], need: pos.need[lg] });
}
function targetsTable(tg, lg) {
  const byStage = E.AD_STAGES.map((k) => `${T(lg, 'split_' + k)} ${money(tg.budgetByStage[k], lg)}`).join(' · ');
  return `<table class="targets"><tbody>
    <tr><th>${T(lg, 'targetCpa')}</th><td class="num">${money(tg.targetCpa, lg)}</td></tr>
    <tr><th>${T(lg, 'maxCpl')}</th><td class="num">${money(tg.maxCpl, lg)}</td></tr>
    <tr><th>${T(lg, 'cohortBudget')}</th><td class="num">${money(tg.cohortBudget, lg)}</td></tr>
    <tr><th>${T(lg, 'byStage')}</th><td>${byStage}</td></tr>
    <tr><th>${T(lg, 'killSpend')}</th><td class="num">${money(tg.killSpend, lg)}</td></tr>
    <tr><th>${T(lg, 'hookRate')}</th><td class="num">≥ ${pct(tg.hookRateMin, lg)}</td></tr>
    <tr><th>${T(lg, 'frequency')}</th><td class="num">${tg.frequencyMax}</td></tr>
  </tbody></table>`;
}
function campaignSection(p, r, lg, badge) {
  const u = UI[lg]; const s = (k) => esc(u[k]); const a = p.ads; const tg = r.targets;
  const tests = a.hooks.filter((h) => h.test).map((h) => `<li>${arSpan(h.text)}</li>`).join('');
  return `<section data-section="campaign"><h2>${s('campaign')}</h2>
    <div class="cols">
      <div>
        <p><strong>${T(lg, 'desire')}:</strong> ${esc(a.desire[lg])}</p>
        <p><strong>${T(lg, 'usp')}:</strong> ${esc(a.usp[lg])}</p>
        <p><strong>${T(lg, 'bigIdea')}:</strong> ${esc(a.bigIdea[lg])}</p>
        <p><strong>${T(lg, 'positioning')}:</strong> ${esc(positioningLine(a, lg))}</p>
        <p><strong>${T(lg, 'firstStep')}:</strong> ${esc(L(C.FIRST_STEPS[a.firstStep], lg))}</p>
      </div>
      <div>
        <h3>${s('testHooks')}</h3><ol class="ar-list">${tests}</ol>
        <h3>${T(lg, 'measurement')} ${badge}</h3>
        <p class="small">${T(lg, 'targetCpa')}: <strong>${money(tg.targetCpa, lg)}</strong> · ${T(lg, 'maxCpl')}: <strong>${money(tg.maxCpl, lg)}</strong> · ${T(lg, 'cohortBudget')}: <strong>${money(tg.cohortBudget, lg)}</strong></p>
        <p><a class="brief-link" href="briefs/${esc(p.meta.slug)}.html${lg === 'ar' ? '?lang=ar' : ''}">${s('briefLink')} →</a></p>
      </div>
    </div>
  </section>`;
}

function renderBriefLang(p, r, lg, by) {
  const u = UI[lg]; const s = (k) => esc(u[k]); const a = p.ads; const tg = r.targets; const rs = p.research; const m = p.meta;
  const sec = (id, key, body) => `<section data-section="${id}"><h2>${T(lg, key)}</h2>${body}</section>`;
  const pending = m.estimated.some((k) => !m.confirmed.includes(k));
  const badge = pending ? `<span class="badge">${s('estimate')}</span>` : `<span class="badge ok">${s('confirmed')}</span>`;
  const adLib = m.sources.filter((x) => AD_LIBRARY.test(x));
  const research = `<ul>${rs.customerWords.map((w) => `<li><bdi>“${esc(w)}”</bdi></li>`).join('')}</ul>
    <p class="small"><strong>${s('competitorAds')} (${esc(fmtDate(rs.competitorAds.date, lg))}):</strong> <bdi>${esc(rs.competitorAds.notes)}</bdi>
    ${adLib.map((x, i) => ` · <a href="${esc(x)}" rel="noopener">Meta Ad Library ${adLib.length > 1 ? i + 1 : ''}</a>`).join('')}</p>`;
  const strategy = `<p><strong>${T(lg, 'audience')}:</strong> ${T(lg, 'ages')} ${a.ageMin}–${a.ageMax}, ${T(lg, 'within')} ${a.radiusKm} ${T(lg, 'km')} (${esc(p.pitch.area[lg])}).</p>
    <p><strong>${T(lg, 'firstStep')}:</strong> ${esc(L(C.FIRST_STEPS[a.firstStep], lg))}</p>
    <ul>${E.AD_STAGES.map((k) => `<li><strong>${esc(L(C.AD_STAGES[k], lg))}</strong> ${a.split[k]}% · ${money(tg.budgetByStage[k], lg)}</li>`).join('')}</ul>`;
  const tests = a.hooks.filter((h) => h.test).map((h) => `<li>${arSpan(h.text)}</li>`).join('');
  const bank = a.hooks.filter((h) => !h.test).map((h) => `<li>${arSpan(h.text)}</li>`).join('');
  const bodies = a.bodies.map((b) => `<li><strong>${esc(L(C.AD_STAGES[b.stage], lg).split(':')[0])} · ${esc(L(C.AD_FORMATS[b.format], lg))}:</strong> ${arSpan(b.text)}</li>`).join('');
  const creative = `<h3>${T(lg, 'testHooks')}</h3><ol class="ar-list">${tests}</ol>
    <h3>${T(lg, 'bodies')}</h3><ul class="ar-list">${bodies}</ul>
    <p><strong>${T(lg, 'cta')}:</strong> ${arSpan(a.cta)}</p>
    <h3>${T(lg, 'otherHooks')}</h3><ol class="ar-list bank" start="4">${bank}</ol>`;
  const platforms = `<ul>${a.platforms.map((k) => `<li><strong>${esc(L(C.AD_PLATFORMS[k].name, lg))}:</strong> ${esc(L(C.AD_PLATFORMS[k].why, lg))}</li>`).join('')}</ul>`;
  const vars = { kill: money(tg.killSpend, lg), maxCpl: money(tg.maxCpl, lg), freq: tg.frequencyMax, hookRate: pct(tg.hookRateMin, lg) };
  const scaling = `<ol>${C.SCALING.map((x) => `<li>${esc(fill(L(x, lg), vars))}</li>`).join('')}</ol>`;
  return `
  <section data-section="cover" class="cover">
    <p class="eyebrow">${T(lg, 'briefTitle')}</p>
    <h1>${esc(p.profile.gymName)}</h1>
    <p class="meta-line">${esc(p.pitch.area[lg])} · ${s('preparedBy')}: ${esc(by[lg])} · <a href="../${esc(m.slug)}.html${lg === 'ar' ? '?lang=ar' : ''}">${s('backToPitch')}</a></p>
    <p class="offer-name">${esc(offerName(p, lg))}</p>
  </section>
  ${sec('research', 'b_research', research)}
  <div class="cols">
    ${sec('desire', 'b_desire', `<p>${esc(a.desire[lg])}</p>`)}
    ${sec('usp', 'b_usp', `<p>${esc(a.usp[lg])}</p>`)}
  </div>
  <div class="cols">
    ${sec('bigIdea', 'b_bigIdea', `<p class="big-idea">${esc(a.bigIdea[lg])}</p>`)}
    ${sec('positioning', 'b_positioning', `<p>${esc(positioningLine(a, lg))}</p>`)}
  </div>
  ${sec('strategy', 'b_strategy', strategy)}
  ${sec('creative', 'b_creative', creative)}
  ${sec('platforms', 'b_platforms', platforms)}
  <section data-section="measurement"><h2>${T(lg, 'b_measurement')} ${badge}</h2>${targetsTable(tg, lg)}<p class="small">${T(lg, 'estimateNote')}</p></section>
  ${sec('scaling', 'b_scaling', scaling)}
  <p data-section="disclaimer" class="disclaimer">${esc(L(C.DISCLAIMER, lg))}</p>`;
}

function renderBrief(p, by) {
  const r = computeProfile(p);
  return page(`${p.profile.gymName} · ${C.UI.en.briefTitle}`, { en: renderBriefLang(p, r, 'en', by), ar: renderBriefLang(p, r, 'ar', by) }, '../pitch.css');
}

const TOGGLE_JS = `(function(){var q=new URLSearchParams(location.search).get('lang');function set(l){document.querySelectorAll('[data-lang]').forEach(function(b){b.hidden=b.getAttribute('data-lang')!==l;});document.documentElement.lang=l;document.documentElement.dir=l==='ar'?'rtl':'ltr';}set(q==='ar'?'ar':'en');document.addEventListener('click',function(e){var b=e.target.closest('[data-set-lang]');if(b)set(b.getAttribute('data-set-lang'));var pr=e.target.closest('[data-print]');if(pr)window.print();});})();`;

function page(title, bodyByLang, cssHref) {
  const blocks = LANGS.map((lg) => {
    const other = lg === 'en' ? 'ar' : 'en';
    return `<div class="lang-block" data-lang="${lg}" lang="${lg}" dir="${lg === 'ar' ? 'rtl' : 'ltr'}"${lg === 'ar' ? ' hidden' : ''}>
  <div class="bar"><button type="button" data-set-lang="${other}">${esc(UI[lg].toggle)}</button><button type="button" data-print>${esc(UI[lg].print)}</button></div>
  ${bodyByLang[lg]}
</div>`;
  }).join('\n');
  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<link rel="stylesheet" href="${cssHref}">
</head>
<body>
${blocks}
<script>${TOGGLE_JS}</script>
</body>
</html>
`;
}

function renderPitch(p, by) {
  const r = computeProfile(p);
  return page(`${p.profile.gymName} · ${offerName(p, 'en')}`, { en: renderLang(p, r, 'en', by), ar: renderLang(p, r, 'ar', by) }, 'pitch.css');
}

function renderIndex(profiles) {
  const rows = profiles.map((p) => ({ p, r: computeProfile(p) }))
    .sort((a, b) => b.r.fit - a.r.fit || b.r.needScore - a.r.needScore || a.p.meta.slug.localeCompare(b.p.meta.slug));
  const body = {};
  for (const lg of LANGS) {
    const u = UI[lg];
    body[lg] = `<section data-section="cover" class="cover"><h1>${esc(u.indexTitle)}</h1><p class="small">${esc(u.indexNote)}</p></section>
<table class="econ index"><thead><tr><th>${esc(u.gym)}</th><th>${esc(u.area)}</th><th>${esc(u.maps)}</th><th>${esc(u.offerName)}</th><th>${esc(u.heroPrice)}</th><th>${esc(u.ltv)}</th><th>${esc(u.cac)}</th><th>${esc(u.fit)}</th><th>${esc(u.links)}</th></tr></thead><tbody>
${rows.map(({ p, r }) => `<tr><td><strong>${esc(p.profile.gymName)}</strong></td><td>${esc(p.pitch.area[lg])}</td><td class="num">${p.meta.maps.rating} (${p.meta.maps.reviews})</td><td>${esc(offerName(p, lg))}</td>` +
  `<td class="num">${money(p.tiers[p.heroTier].P, lg)}</td><td class="num">${money(r.hero.ltv, lg)}</td><td class="num">${money(r.hero.allowableCac, lg)}</td><td class="num"><strong>${r.fit}</strong><br><span class="small">${esc(u.gymPart)} ${r.gymScore}/5 · ${esc(u.needPart)} ${r.needScore}/5${r.toCheck.length ? ` · ${r.toCheck.length} ${esc(u.toCheck)}` : ''}</span></td>` +
  `<td><a href="${esc(p.meta.slug)}.html${lg === 'ar' ? '?lang=ar' : ''}">${esc(u.pitch)}</a> · <a href="briefs/${esc(p.meta.slug)}.html${lg === 'ar' ? '?lang=ar' : ''}">${esc(u.brief)}</a> · <a href="data/${esc(p.meta.slug)}.json">${esc(u.json)}</a></td></tr>`).join('\n')}
</tbody></table>
<p data-section="disclaimer" class="disclaimer">${esc(L(C.DISCLAIMER, lg))}</p>`;
  }
  return page(UI.en.indexTitle, body, 'pitch.css');
}

function loadProfiles(dataDir) {
  return fs.readdirSync(dataDir).filter((f) => f.endsWith('.json')).sort()
    .map((f) => ({ file: f, data: JSON.parse(fs.readFileSync(path.join(dataDir, f), 'utf8')) }));
}

function build({ dataDir = path.join(ROOT, 'pitches', 'data'), outDir = path.join(ROOT, 'pitches'), by } = {}) {
  by = by || { en: 'Your growth consultant', ar: 'مستشار النمو' };
  const loaded = loadProfiles(dataDir);
  const errors = loaded.flatMap(({ file, data }) => validateProfile(data, file));
  if (errors.length) return { ok: false, errors, written: [] };
  fs.mkdirSync(outDir, { recursive: true });
  const written = [];
  fs.mkdirSync(path.join(outDir, 'briefs'), { recursive: true });
  for (const { data } of loaded) {
    const f = path.join(outDir, `${data.meta.slug}.html`);
    fs.writeFileSync(f, renderPitch(data, by)); written.push(f);
    const b = path.join(outDir, 'briefs', `${data.meta.slug}.html`);
    fs.writeFileSync(b, renderBrief(data, by)); written.push(b);
  }
  const idx = path.join(outDir, 'index.html');
  fs.writeFileSync(idx, renderIndex(loaded.map((x) => x.data))); written.push(idx);
  const css = path.join(ROOT, 'pitches', 'pitch.css');
  if (path.resolve(outDir) !== path.resolve(path.join(ROOT, 'pitches'))) fs.copyFileSync(css, path.join(outDir, 'pitch.css'));
  return { ok: true, errors: [], written, profiles: loaded.map((x) => x.data) };
}

module.exports = { validateProfile, computeProfile, renderPitch, renderBrief, renderIndex, build, SECTIONS, BRIEF_SECTIONS, UI, GYM_KEYS, NEED_KEYS };

if (require.main === module) {
  const args = process.argv.slice(2);
  const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
  const byArg = opt('--by');
  const res = build({
    dataDir: opt('--data') ? path.resolve(opt('--data')) : undefined,
    outDir: opt('--out') ? path.resolve(opt('--out')) : undefined,
    by: byArg ? { en: byArg, ar: byArg } : undefined
  });
  if (!res.ok) { console.error(res.errors.join('\n')); process.exit(1); }
  console.log(`Wrote ${res.written.length} files:\n` + res.written.map((f) => '  ' + path.relative(ROOT, f)).join('\n'));
}
