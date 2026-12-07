/* Gym Offer Builder — UI wiring. Classic script; needs window.Content and window.Engine. */
(function () {
  'use strict';
  var C = window.Content, E = window.Engine;
  var KEY = 'gymOfferBuilder.v1';
  var STEPS = ['gym', 'econ', 'avatar', 'offer', 'campaign', 'output'];
  var store, step = 'gym';

  // ---------- small utils ----------
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function isObj(o) { return o !== null && typeof o === 'object' && !Array.isArray(o); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function getPath(o, p) { return p.split('.').reduce(function (a, k) { return a == null ? undefined : a[k]; }, o); }
  function setPath(o, p, v) {
    var ks = p.split('.'), last = ks.pop();
    var t = ks.reduce(function (a, k) { if (a[k] === null || typeof a[k] !== 'object') a[k] = {}; return a[k]; }, o);
    t[last] = v;
  }
  // Fill missing keys from defaults; keep every key the value already has.
  function mergeDefaults(def, val) {
    if (!isObj(def) || !isObj(val)) return val === undefined ? clone(def) : val;
    var out = {};
    Object.keys(def).forEach(function (k) { out[k] = k in val ? mergeDefaults(def[k], val[k]) : clone(def[k]); });
    Object.keys(val).forEach(function (k) { if (!(k in out)) out[k] = val[k]; });
    return out;
  }
  // A profile without a campaign gets an empty one, never the example gym's copy: one gym's hooks
  // must not ship under another gym's name. Targeting numbers keep the example defaults.
  function emptyResearch() { return { customerWords: [], competitorAds: { date: '', notes: '' } }; }
  function withOwnCampaign(data) {
    if (!isObj(data)) return data;
    if (!isObj(data.research)) data.research = emptyResearch();
    if (!isObj(data.ads)) {
      var a = clone(C.EXAMPLE_GYM.ads), bi = function () { return { en: '', ar: '' }; };
      a.desire = bi(); a.usp = bi(); a.bigIdea = bi();
      a.positioning = { category: bi(), who: bi(), need: bi() };
      a.hooks = []; a.bodies = []; a.platforms = []; a.cta = '';
      data.ads = a;
    }
    return data;
  }
  function newId() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  // ---------- store ----------
  function loadStore() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (s && isObj(s.profiles) && s.profiles[s.currentId]) return s;
    } catch (e) { /* corrupt or blocked storage: start fresh */ }
    var id = newId(), profiles = {};
    profiles[id] = clone(C.EXAMPLE_GYM);
    return { lang: 'en', currentId: id, profiles: profiles };
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* storage full/blocked */ } }
  function state() { return store.profiles[store.currentId]; }
  function lang() { return store.lang === 'ar' ? 'ar' : 'en'; }
  function t(key) { return C.UI[lang()][key] || C.UI.en[key] || key; }
  function L(obj) { return obj ? (obj[lang()] || obj.en || '') : ''; }

  // ---------- formatting ----------
  function money(n) { return (typeof n === 'number' && Number.isFinite(n)) ? n.toFixed(2) + ' ' + t('currency') : '—'; }
  function pct(x) { return (typeof x === 'number' && Number.isFinite(x)) ? (x * 100).toFixed(1).replace(/\.0$/, '') + (lang() === 'ar' ? '٪' : '%') : '—'; }
  function weeksLabel(W) {
    if (lang() === 'en') return W + ' weeks';
    if (W === 1) return 'أسبوع واحد';
    if (W === 2) return 'أسبوعين';
    if (W >= 3 && W <= 10) return W + ' أسابيع';
    return W + ' أسبوعاً';
  }
  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(iso + 'T00:00:00');
    if (isNaN(d)) return esc(iso);
    return d.toLocaleDateString(lang() === 'ar' ? 'ar-JO-u-nu-latn' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function fill(tpl, vars) { return tpl.replace(/\{(\w+)\}/g, function (m, k) { return k in vars ? vars[k] : m; }); }
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }

  // ---------- derived ----------
  function heroTier(s) {
    var i = s.heroTier;
    return s.tiers[(typeof i === 'number' && s.tiers[i]) ? i : 0] || {};
  }
  function remedyOf(s) { var g = byId(C.GUARANTEES, s.offer.guaranteeId); return g ? g.remedy : undefined; }
  function gymForCalc(s) { return Object.assign({}, s.gym, { remedy: remedyOf(s) }); }
  function allEconomics(s) { var g = gymForCalc(s); return s.tiers.map(function (tier) { return E.tierEconomics(tier, g); }); }
  function offerName(s) {
    var n = s.offer.naming || {}, lg = lang();
    var W = heroTier(s).W;
    var mag = byId(C.NAMING.magnet, n.magnet), av = byId(C.NAMING.avatar, n.avatar), ct = byId(C.NAMING.container, n.container);
    var goal = C.NAMING.goal[s.avatar.goal];
    return E.nameOffer({
      magnet: mag ? mag[lg] : '', avatar: av ? av[lg] : '',
      goal: goal ? goal[lg] : '',
      interval: typeof W === 'number' ? (lg === 'en' ? W + '-Week' : weeksLabel(W)) : '',
      container: ct ? ct[lg] : ''
    }, lg);
  }

  // ---------- static render (labels, option lists) ----------
  function renderStatic() {
    var lg = lang();
    document.documentElement.lang = lg;
    document.documentElement.dir = lg === 'ar' ? 'rtl' : 'ltr';
    document.title = t('appTitle');
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.dataset.i18n); });

    var lists = {
      slots: Object.keys(C.LOGISTICS.slots).map(function (k) { return { id: k, label: L(C.LOGISTICS.slots[k]) }; }),
      objections: C.OBJECTIONS.map(function (o) { return { id: o.id, label: L(o.problem) }; }),
      deliverables: C.DELIVERABLES.map(function (d) { return { id: d.id, label: L(d.name) + ' (' + money(d.value) + ')' }; }),
      bonuses: C.BONUSES.map(function (d) { return { id: d.id, label: L(d.name) + ' (' + money(d.value) + ')' }; }),
      platforms: E.AD_PLATFORMS.map(function (k) { return { id: k, label: L(C.AD_PLATFORMS[k].name) + ': ' + L(C.AD_PLATFORMS[k].why) }; })
    };
    $$('[data-list]').forEach(function (box) {
      box.innerHTML = lists[box.dataset.source].map(function (it) {
        return '<label class="check"><input type="checkbox" value="' + esc(it.id) + '"><span>' + esc(it.label) + '</span></label>';
      }).join('');
    });

    function options(sel, items) {
      sel.innerHTML = items.map(function (it) { return '<option value="' + esc(it.id) + '">' + esc(it.label) + '</option>'; }).join('');
    }
    options($('#sessionsSelect'), Object.keys(C.LOGISTICS.sessions).map(function (k) { return { id: k, label: L(C.LOGISTICS.sessions[k]) }; }));
    options($('#riskSelect'), ['low', 'medium', 'high'].map(function (k) { return { id: k, label: t('risk_' + k) }; }));
    options($('#guaranteeSelect'), C.GUARANTEES.map(function (g) { return { id: g.id, label: L(g.name) }; }));
    $$('[data-naming]').forEach(function (sel) {
      options(sel, C.NAMING[sel.dataset.naming].map(function (o) { return { id: o.id, label: o[lg] || '—' }; }));
    });
    options($('#firstStepSelect'), E.FIRST_STEPS.map(function (k) { return { id: k, label: L(C.FIRST_STEPS[k]) }; }));
    renderCampaignEditors(options);

    // editable tiers table
    var head = '<thead><tr><th>' + t('tier') + '</th><th>' + t('hero') + '</th><th>' + t('f_P') + '</th><th>' + t('f_W') +
      '</th><th>' + t('f_S') + '</th><th>' + t('f_M') + '</th><th>' + t('packageMargin') + '</th><th>' + t('marginPct') +
      '</th><th>' + t('continuityValue') + '</th><th>' + t('ltv') + '</th><th>' + t('allowableCac') + '</th><th>' + t('flags') + '</th></tr></thead>';
    var body = state().tiers.map(function (tier, i) {
      function num(f, stepv) {
        return '<td><input type="number" step="' + stepv + '" data-path="tiers.' + i + '.' + f + '" data-type="number"></td>';
      }
      return '<tr data-tier="' + i + '"><th>' + esc(L(C.TIER_NAMES[tier.id]) || tier.id) + '</th>' +
        '<td><input type="radio" name="hero" value="' + i + '" data-path="heroTier" data-type="int"></td>' +
        num('P', '1') + num('W', '1') + num('S', '1') + num('M', '1') +
        '<td data-out="packageMargin"></td><td data-out="packageMarginPct"></td><td data-out="continuityValue"></td>' +
        '<td data-out="ltv"></td><td data-out="allowableCac"></td><td data-out="flags"></td></tr>';
    }).join('');
    $('#tiersEdit').innerHTML = head + '<tbody>' + body + '</tbody>';

    var sel = $('#profileSelect');
    sel.innerHTML = Object.keys(store.profiles).map(function (id) {
      var p = store.profiles[id].profile || {};
      return '<option value="' + esc(id) + '"' + (id === store.currentId ? ' selected' : '') + '>' + esc(p.gymName || t('untitled')) + '</option>';
    }).join('');
  }

  // ---------- campaign editors (step 5) ----------
  // Hooks are always exactly HOOKS_COUNT slots and bodies 1–5 rows, so saved/exported arrays never have holes.
  function blankHook() { return { text: '', test: false }; }
  function blankBody() { return { stage: 'cold', format: 'talkingHead', text: '' }; }
  function normalizeAds(s) {
    var a = s.ads;
    if (!Array.isArray(a.hooks)) a.hooks = [];
    a.hooks = a.hooks.filter(isObj).slice(0, E.HOOKS_COUNT);
    while (a.hooks.length < E.HOOKS_COUNT) a.hooks.push(blankHook());
    if (!Array.isArray(a.bodies)) a.bodies = [];
    a.bodies = a.bodies.filter(isObj).slice(0, 5);
    if (!a.bodies.length) a.bodies.push(blankBody());
    if (!Array.isArray(a.platforms)) a.platforms = [];
    if (!isObj(s.research)) s.research = emptyResearch();
    if (!Array.isArray(s.research.customerWords)) s.research.customerWords = [];
  }
  function renderCampaignEditors(options) {
    var s = state();
    normalizeAds(s);
    var bi = [['desire', 'ads.desire'], ['usp', 'ads.usp'], ['bigIdea', 'ads.bigIdea'],
      ['posCategory', 'ads.positioning.category'], ['posWho', 'ads.positioning.who'], ['posNeed', 'ads.positioning.need']];
    $('#thinkingEdit').innerHTML = bi.map(function (f) {
      return '<div class="bi-row"><span class="bi-label">' + esc(t(f[0])) + '</span>' +
        '<label><small>' + esc(t('inEnglish')) + '</small><input type="text" dir="ltr" lang="en" data-path="' + f[1] + '.en"></label>' +
        '<label><small>' + esc(t('inArabic')) + '</small><input type="text" dir="rtl" lang="ar" data-path="' + f[1] + '.ar"></label></div>';
    }).join('') + '<p class="hint" id="positioningPreview"></p>';
    $('#hooksEdit').innerHTML = s.ads.hooks.map(function (h, i) {
      return '<li><input type="text" dir="rtl" lang="ar" data-path="ads.hooks.' + i + '.text">' +
        '<label class="check"><input type="checkbox" data-path="ads.hooks.' + i + '.test" data-type="bool"><span>' + esc(t('test')) + '</span></label></li>';
    }).join('');
    $('#bodiesEdit').innerHTML = s.ads.bodies.map(function (b, i) {
      return '<div class="body-row" data-body="' + i + '"><div class="grid">' +
        '<label><span>' + esc(t('stage')) + '</span><select data-path="ads.bodies.' + i + '.stage" data-src="stages"></select></label>' +
        '<label><span>' + esc(t('format')) + '</span><select data-path="ads.bodies.' + i + '.format" data-src="formats"></select></label></div>' +
        '<textarea rows="3" class="wide" dir="rtl" lang="ar" data-path="ads.bodies.' + i + '.text"></textarea>' +
        '<button type="button" data-remove-body="' + i + '"' + (s.ads.bodies.length <= 1 ? ' disabled' : '') + '>' + esc(t('removeBody')) + '</button></div>';
    }).join('');
    $$('select[data-src="stages"]').forEach(function (sel) { options(sel, E.AD_STAGES.map(function (k) { return { id: k, label: L(C.AD_STAGES[k]) }; })); });
    $$('select[data-src="formats"]').forEach(function (sel) { options(sel, E.AD_FORMATS.map(function (k) { return { id: k, label: L(C.AD_FORMATS[k]) }; })); });
    $('#btnAddBody').disabled = s.ads.bodies.length >= 5;
  }
  // Fill only empty hook slots, preferring bank hooks tagged with the profile's selected objections.
  function loadStarterHooks() {
    var s = state();
    normalizeAds(s);
    var picked = s.avatar.objections || [];
    var used = {};
    s.ads.hooks.forEach(function (h) { if (h.text.trim()) used[h.text.trim()] = true; });
    var ranked = C.HOOK_BANK.filter(function (b) { return picked.indexOf(b.tag) !== -1; })
      .concat(C.HOOK_BANK.filter(function (b) { return picked.indexOf(b.tag) === -1; }));
    var queue = ranked.filter(function (b) { return !used[b.text]; });
    s.ads.hooks.forEach(function (h) { if (!h.text.trim() && queue.length) h.text = queue.shift().text; });
  }
  function positioningLine(ads, lg) {
    var pos = ads.positioning || {};
    function v(k) { return pos[k] && pos[k][lg] ? pos[k][lg] : '…'; }
    return fill(C.POSITIONING_TPL[lg], { category: v('category'), who: v('who'), need: v('need') });
  }
  function adsTargets(s, econ) {
    return E.campaignTargets(econ[s.heroTier], {
      leadToMember: s.ads.leadToMember, spots: (s.offer.scarcity || {}).spots, split: s.ads.split
    });
  }
  // Map a validateAds/campaignTargets field to the input that should show the error.
  function adsFieldEl(field) {
    var map = { hooks: '#hooksEdit', bodies: '#bodiesEdit', platforms: '#platformsList', split: '[data-path="ads.split.hot"]',
      hero: '#campaignTargets', spots: '[data-path="offer.scarcity.spots"]' };
    if (map[field]) return $(map[field]);
    return $('[data-path="ads.' + field + '"]') || $('[data-path="ads.' + field + '.en"]') || $('[data-path="ads.' + field + '.text"]');
  }

  // ---------- inputs <-> state ----------
  function readInput(el) {
    var type = el.dataset.type;
    if (type === 'lines') return el.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 8);
    if (type === 'bool') return el.checked;
    if (type === 'number' || type === 'percent' || type === 'int') {
      if (String(el.value).trim() === '') return null;
      var n = Number(el.value);
      if (!Number.isFinite(n)) return null;
      if (type === 'percent') n = Math.round((n / 100) * 1e8) / 1e8;
      return n;
    }
    return el.value;
  }
  function writeInput(el, v) {
    var type = el.dataset.type;
    if (el.type === 'radio') { el.checked = String(v) === el.value; return; }
    if (type === 'bool') { el.checked = !!v; return; }
    if (type === 'lines') { el.value = Array.isArray(v) ? v.join('\n') : ''; return; }
    if (type === 'percent') { el.value = (typeof v === 'number' && Number.isFinite(v)) ? +(v * 100).toFixed(4) : ''; return; }
    el.value = v == null ? '' : v;
  }
  function syncInputs() {
    var s = state();
    $$('[data-path]').forEach(function (el) { writeInput(el, getPath(s, el.dataset.path)); });
    $$('[data-list]').forEach(function (box) {
      var arr = getPath(s, box.dataset.list) || [];
      $$('input', box).forEach(function (cb) { cb.checked = arr.indexOf(cb.value) !== -1; });
    });
  }

  // ---------- computed render ----------
  function clearErrors() {
    $$('.invalid').forEach(function (el) { el.classList.remove('invalid'); });
    $$('.err').forEach(function (el) { el.remove(); });
  }
  function markError(el, code) {
    if (!el || el.classList.contains('invalid')) return;
    el.classList.add('invalid');
    var m = document.createElement('small');
    m.className = 'err';
    m.textContent = t('err_' + code);
    el.insertAdjacentElement('afterend', m);
  }

  function renderComputed() {
    var s = state();
    clearErrors();
    var econ = allEconomics(s);
    var anyInvalid = false;

    econ.forEach(function (res, i) {
      var row = $('#tiersEdit tr[data-tier="' + i + '"]');
      var cells = {};
      $$('[data-out]', row).forEach(function (td) { cells[td.dataset.out] = td; });
      if (!res.valid) {
        anyInvalid = true;
        Object.keys(cells).forEach(function (k) { cells[k].textContent = '—'; });
        res.errors.forEach(function (er) {
          if (['P', 'W', 'S', 'M'].indexOf(er.field) !== -1) markError($('[data-path="tiers.' + i + '.' + er.field + '"]'), er.code);
          else if (er.field === 'remedy') markError($('#guaranteeSelect'), er.code);
          else markError($('[data-field="' + er.field + '"]'), er.code);
        });
        row.classList.remove('below');
        return;
      }
      cells.packageMargin.textContent = money(res.packageMargin);
      cells.packageMarginPct.textContent = pct(res.packageMarginPct);
      cells.continuityValue.textContent = money(res.continuityValue);
      cells.ltv.textContent = money(res.ltv);
      cells.allowableCac.textContent = money(res.allowableCac);
      cells.flags.innerHTML = flagsHtml(res.flags);
      row.classList.toggle('below', res.flags.belowMinMargin || res.flags.negativeLtv);
    });

    var vs = E.valueScore(s.value);
    if (!vs.valid) {
      anyInvalid = true;
      vs.errors.forEach(function (er) { markError($('[data-path="value.' + er.field + '"]'), er.code); });
    }
    var spots = getPath(s, 'offer.scarcity.spots');
    if (spots != null && !validSpots(spots)) markError($('[data-path="offer.scarcity.spots"]'), 'spots');
    $$('output[data-for]').forEach(function (o) { var v = getPath(s, o.dataset.for); o.textContent = v == null ? '—' : v; });

    var g = byId(C.GUARANTEES, s.offer.guaranteeId);
    $('#remedyNote').textContent = g ? L(g.name) + ' → ' + g.remedy : '—';
    var rec = byId(C.GUARANTEES, E.pickGuarantee(s.gym, s.offer.riskTolerance));
    $('#recommendedGuarantee').textContent = rec ? L(rec.name) : '—';

    var warns = [];
    if (anyInvalid) warns.push(t('warnInvalid'));
    if ((s.avatar.objections || []).length < 8) warns.push(t('warnObjections'));
    if ((s.offer.bonuses || []).length < 2) warns.push(t('warnBonuses'));
    var av = E.validateAds(s.ads, (s.profile || {}).gymName);
    av.errors.forEach(function (er) { markError(adsFieldEl(er.field), er.code); });
    var tg = adsTargets(s, econ);
    if (!tg.valid) tg.errors.forEach(function (er) { markError(adsFieldEl(er.field), er.code); });
    if (!av.valid || !tg.valid) warns.push(t('warnCampaign'));
    $('#warnings').innerHTML = warns.map(function (w) { return '<li>' + esc(w) + '</li>'; }).join('');
    $('#positioningPreview').textContent = positioningLine(s.ads, lang());
    $('#campaignTargets').innerHTML = targetsHtml(tg);

    $('#handout').innerHTML = handoutHtml(s, econ, vs);
    $('#brief').innerHTML = briefHtml(s, tg);
  }

  function targetsHtml(tg) {
    if (!tg.valid) return '<p class="small">' + esc(t('warnCampaign')) + '</p>';
    var st = E.AD_STAGES.map(function (k) { return esc(t('split_' + k)) + ' ' + money(tg.budgetByStage[k]); }).join(' · ');
    return '<table class="targets"><tbody>' +
      '<tr><th>' + esc(t('targetCpa')) + '</th><td class="num">' + money(tg.targetCpa) + '</td></tr>' +
      '<tr><th>' + esc(t('maxCpl')) + '</th><td class="num">' + money(tg.maxCpl) + '</td></tr>' +
      '<tr><th>' + esc(t('cohortBudget')) + '</th><td class="num">' + money(tg.cohortBudget) + '</td></tr>' +
      '<tr><th>' + esc(t('byStage')) + '</th><td>' + st + '</td></tr>' +
      '<tr><th>' + esc(t('killSpend')) + '</th><td class="num">' + money(tg.killSpend) + '</td></tr>' +
      '<tr><th>' + esc(t('hookRate')) + '</th><td class="num">≥ ' + pct(tg.hookRateMin) + '</td></tr>' +
      '<tr><th>' + esc(t('frequency')) + '</th><td class="num">' + tg.frequencyMax + '</td></tr>' +
      '</tbody></table><p class="small">' + esc(t('estimateNote')) + '</p>';
  }

  // Page 2: the consultant's campaign brief, in the skill's 11-point order.
  function briefHtml(s, tg) {
    var lg = lang(), a = s.ads, r = s.research || {}, p = s.profile || {};
    function ar(text) { return '<span dir="rtl" lang="ar">' + esc(text) + '</span>'; }
    function sec(key, body) { return '<section><h3>' + esc(t(key)) + '</h3>' + body + '</section>'; }
    var words = (r.customerWords || []).map(function (w) { return '<li><bdi>“' + esc(w) + '”</bdi></li>'; }).join('');
    var comp = r.competitorAds || {};
    var research = '<ul>' + words + '</ul>' + (comp.notes ? '<p class="small"><strong>' + esc(t('competitorAds')) +
      (comp.date ? ' (' + esc(fmtDate(comp.date)) + ')' : '') + ':</strong> <bdi>' + esc(comp.notes) + '</bdi></p>' : '');
    var split = a.split || {};
    var strategy = '<p class="small"><strong>' + esc(t('audience')) + ':</strong> ' + esc(t('ages')) + ' ' + esc(a.ageMin) + '–' + esc(a.ageMax) +
      ', ' + esc(t('within')) + ' ' + esc(a.radiusKm) + ' ' + esc(t('km')) + (p.area ? ' (' + esc(p.area) + ')' : '') + '.</p>' +
      '<p class="small"><strong>' + esc(t('firstStep')) + ':</strong> ' + esc(C.FIRST_STEPS[a.firstStep] ? L(C.FIRST_STEPS[a.firstStep]) : '—') + '</p>' +
      '<ul>' + E.AD_STAGES.map(function (k) {
        return '<li><strong>' + esc(L(C.AD_STAGES[k])) + '</strong> ' + esc(split[k]) + '%' + (tg.valid ? ' · ' + money(tg.budgetByStage[k]) : '') + '</li>';
      }).join('') + '</ul>';
    var hooks = a.hooks || [];
    var testHooks = hooks.filter(function (h) { return h.test && h.text; }).map(function (h) { return '<li>' + ar(h.text) + '</li>'; }).join('');
    var bank = hooks.filter(function (h) { return !h.test && h.text; }).map(function (h) { return '<li>' + ar(h.text) + '</li>'; }).join('');
    var bodies = (a.bodies || []).map(function (b) {
      return '<li><strong>' + esc(C.AD_STAGES[b.stage] ? L(C.AD_STAGES[b.stage]).split(':')[0] : '—') + ' · ' +
        esc(C.AD_FORMATS[b.format] ? L(C.AD_FORMATS[b.format]) : '—') + ':</strong> ' + ar(b.text || '') + '</li>';
    }).join('');
    var creative = '<h4>' + esc(t('testHooks')) + '</h4><ol class="ar-list">' + testHooks + '</ol>' +
      '<h4>' + esc(t('bodies')) + '</h4><ul class="ar-list">' + bodies + '</ul>' +
      '<p class="small"><strong>' + esc(t('cta')) + ':</strong> ' + ar(a.cta || '') + '</p>' +
      '<h4>' + esc(t('otherHooks')) + '</h4><ol class="ar-list bank" start="4">' + bank + '</ol>';
    var platforms = '<ul>' + (a.platforms || []).filter(function (k) { return C.AD_PLATFORMS[k]; }).map(function (k) {
      return '<li><strong>' + esc(L(C.AD_PLATFORMS[k].name)) + ':</strong> ' + esc(L(C.AD_PLATFORMS[k].why)) + '</li>';
    }).join('') + '</ul>';
    var vars = tg.valid ? { kill: money(tg.killSpend), maxCpl: money(tg.maxCpl), freq: tg.frequencyMax, hookRate: pct(tg.hookRateMin) } : {};
    var scaling = '<ol>' + C.SCALING.map(function (x) { return '<li>' + esc(fill(L(x), vars)) + '</li>'; }).join('') + '</ol>';
    return '<header class="h-head"><p class="h-gym">' + esc(p.gymName || t('untitled')) + ' · ' + esc(offerName(s)) + '</p>' +
      '<h2 class="h-name">' + esc(t('briefTitle')) + '</h2></header>' +
      '<div class="h-cols">' +
        '<div>' + sec('b_research', research) +
          sec('b_desire', '<p class="small">' + esc(L(a.desire)) + '</p>') +
          sec('b_usp', '<p class="small">' + esc(L(a.usp)) + '</p>') +
          sec('b_bigIdea', '<p class="small"><strong>' + esc(L(a.bigIdea)) + '</strong></p>') +
          sec('b_positioning', '<p class="small">' + esc(positioningLine(a, lg)) + '</p>') +
          sec('b_strategy', strategy) + sec('b_platforms', platforms) +
          sec('b_measurement', targetsHtml(tg)) + '</div>' +
        '<div>' + sec('b_creative', creative) + sec('b_scaling', scaling) + '</div>' +
      '</div>';
  }

  function flagsHtml(flags) {
    return ['belowMinMargin', 'negativeLtv', 'paybackOnPackage', 'retentionCapped']
      .filter(function (k) { return flags[k]; })
      .map(function (k) {
        var cls = (k === 'belowMinMargin' || k === 'negativeLtv') ? 'flag bad' : (k === 'paybackOnPackage' ? 'flag good' : 'flag');
        return '<span class="' + cls + '">' + esc(t('flag_' + k)) + '</span>';
      }).join(' ');
  }

  function handoutHtml(s, econ, vs) {
    var lg = lang(), p = s.profile || {}, hero = heroTier(s), lgx = s.logistics || {};
    var W = typeof hero.W === 'number' ? hero.W : 0;
    var weeks = weeksLabel(W);
    var dream = C.DREAM[s.avatar.goal] ? fill(L(C.DREAM[s.avatar.goal]), { weeks: weeks }) : '';

    var problems = C.OBJECTIONS.filter(function (o) { return (s.avatar.objections || []).indexOf(o.id) !== -1; })
      .map(function (o) { return '<li><strong>' + esc(L(o.problem)) + '</strong> ' + esc(L(o.solution)) + '</li>'; }).join('');

    var delivs = (s.offer.deliverables || []).map(function (id) { return byId(C.DELIVERABLES, id); }).filter(Boolean);
    var bons = (s.offer.bonuses || []).map(function (id) { var b = byId(C.BONUSES, id); return b ? Object.assign({ bonus: true }, b) : null; }).filter(Boolean);
    var stack = E.buildStack(delivs.concat(bons));
    var validPrices = s.tiers.map(function (tr, i) { return econ[i].valid ? tr.P : null; }).filter(function (x) { return x !== null; });
    var priceFrom = validPrices.length ? Math.min.apply(null, validPrices) : null;
    var stackRows = stack.items.map(function (it) {
      return '<tr><td>' + (it.bonus ? '<span class="tag">' + esc(t('bonusTag')) + '</span> ' : '') + esc(L(it.name)) + '</td><td class="num">' + money(it.value) + '</td></tr>';
    }).join('');

    var tierRows = s.tiers.map(function (tr, i) {
      return '<tr class="' + (i === s.heroTier ? 'hero' : '') + '"><td>' + esc(L(C.TIER_NAMES[tr.id]) || tr.id) + '</td><td class="num">' +
        esc(tr.W) + '</td><td class="num">' + esc(tr.S) + '</td><td class="num"><strong>' + money(tr.P) + '</strong></td><td class="num">' +
        (tr.M > 0 ? money(tr.M) : '—') + '</td></tr>';
    }).join('');

    var econRows = s.tiers.map(function (tr, i) {
      var r = econ[i], name = esc(L(C.TIER_NAMES[tr.id]) || tr.id);
      if (!r.valid) return '<tr><td>' + name + '</td><td colspan="5">' + esc(t('warnInvalid')) + '</td></tr>';
      return '<tr class="' + (r.flags.belowMinMargin || r.flags.negativeLtv ? 'below' : '') + '"><td>' + name + '</td><td class="num">' +
        money(r.packageMargin) + '</td><td class="num">' + pct(r.packageMarginPct) + '</td><td class="num">' + money(r.ltv) +
        '</td><td class="num">' + money(r.allowableCac) + '</td><td>' + flagsHtml(r.flags) + '</td></tr>';
    }).join('');

    var g = byId(C.GUARANTEES, s.offer.guaranteeId);
    var sc = s.offer.scarcity || {};
    var scVars = { spots: sc.spots, date: fmtDate(sc.cohortStart), deadline: fmtDate(sc.bonusDeadline) };
    // An invalid spot count would print a false claim ("Only -5 spots"), so that line is dropped instead.
    var scarcity = C.SCARCITY.filter(function (x) { return x.id !== 'spots' || validSpots(sc.spots); })
      .map(function (x) { return '<li>' + esc(fill(x[lg], scVars)) + '</li>'; }).join('');

    var corp = lgx.corporate || {};
    var logi = [];
    if (lgx.cliq) logi.push(L(C.LOGISTICS.cliq));
    if (lgx.installments > 0) logi.push(fill(L(C.LOGISTICS.installments), { n: lgx.installments }));
    if (C.LOGISTICS.sessions[lgx.sessions]) logi.push(L(C.LOGISTICS.sessions[lgx.sessions]));
    (lgx.slots || []).forEach(function (k) { if (C.LOGISTICS.slots[k]) logi.push(L(C.LOGISTICS.slots[k])); });
    if (lgx.ramadan) logi.push(L(C.LOGISTICS.ramadan));
    if (corp.enabled) logi.push(fill(L(C.LOGISTICS.corporate), { n: corp.minGroup, pct: pct(corp.discountPct) }));


    var scoreHtml = vs.valid
      ? '<div class="meter"><span style="inline-size:' + vs.normalized.toFixed(0) + '%"></span></div><p class="small">' +
        esc(t('formula')) + ' = (' + s.value.dream + ' × ' + s.value.likelihood + ') ÷ (' + s.value.timeDelay + ' × ' + s.value.effort +
        ') = <strong>' + vs.score.toFixed(2) + '</strong> → <strong>' + vs.normalized.toFixed(0) + '/100</strong> · ' + esc(t('weakest')) + ': ' + esc(t('v_' + vs.weakest)) + '. ' + esc(L(C.LEVER_ADVICE[vs.weakest])) + '</p>'
      : '<p class="small">' + esc(t('warnInvalid')) + '</p>';

    return '' +
      '<header class="h-head"><p class="h-gym">' + esc(p.gymName || t('untitled')) + (p.area ? ' · ' + esc(p.area) : '') + '</p>' +
      '<h2 class="h-name">' + esc(offerName(s)) + '</h2>' +
      '<p class="h-dream"><span class="label">' + esc(t('out_dream')) + ':</span> ' + esc(dream) + '</p></header>' +
      '<div class="h-cols">' +
        '<section><h3>' + esc(t('out_problems')) + '</h3><ul class="problems">' + problems + '</ul></section>' +
        '<div>' +
          '<section><h3>' + esc(t('out_stack')) + '</h3><table class="stack">' + stackRows +
            '<tr class="total"><td>' + esc(t('out_total')) + '</td><td class="num">' + money(stack.totalValue) + '</td></tr>' +
            '<tr class="total"><td>' + esc(t('out_priceFrom')) + '</td><td class="num">' + money(priceFrom) + '</td></tr></table></section>' +
          '<section><h3>' + esc(t('out_tiers')) + '</h3><table class="tiers"><thead><tr><th>' + esc(t('tier')) + '</th><th>' + esc(t('out_weeks')) +
            '</th><th>' + esc(t('out_sessions')) + '</th><th>' + esc(t('f_P')) + '</th><th>' + esc(t('out_continuity')) + '</th></tr></thead><tbody>' +
            tierRows + '</tbody></table></section>' +
          '<section class="guarantee"><h3>' + esc(t('out_guarantee')) + '</h3><p>' + esc(g ? L(g.text) : '—') + '</p></section>' +
          '<section><h3>' + esc(t('out_scarcity')) + '</h3><ul>' + scarcity + '</ul></section>' +
          '<section><h3>' + esc(t('out_logistics')) + '</h3><ul>' + logi.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>' +
        '</div>' +
      '</div>' +
      '<div class="h-cols consultant">' +
        '<section><h3>' + esc(t('out_econ')) + '</h3><table class="econ"><thead><tr><th>' + esc(t('tier')) + '</th><th>' + esc(t('packageMargin')) +
          '</th><th>' + esc(t('marginPct')) + '</th><th>' + esc(t('ltv')) + '</th><th>' + esc(t('allowableCac')) + '</th><th>' + esc(t('flags')) +
          '</th></tr></thead><tbody>' + econRows + '</tbody></table></section>' +
        '<section><h3>' + esc(t('out_value')) + '</h3>' + scoreHtml + '</section>' +
      '</div>' +
      '<p class="disclaimer">' + esc(L(C.DISCLAIMER)) + '</p>';
  }

  // ---------- navigation ----------
  function showStep(name) {
    if (STEPS.indexOf(name) === -1) name = 'gym';
    step = name;
    $$('.step').forEach(function (sec) { sec.hidden = sec.id !== 'step-' + name; });
    $$('#stepNav button').forEach(function (b) { b.classList.toggle('active', b.dataset.step === name); });
  }
  function showMsg(text) {
    var el = $('#globalMsg');
    el.textContent = text; el.hidden = false;
    clearTimeout(showMsg.timer);
    showMsg.timer = setTimeout(function () { el.hidden = true; }, 6000);
  }
  function fullRender() { renderStatic(); syncInputs(); renderComputed(); showStep(step); }

  // ---------- profiles ----------
  function addProfile(data) {
    var id = newId();
    store.profiles[id] = data;
    store.currentId = id;
    save(); fullRender();
  }
  function validSpots(n) { return typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 100; }
  // Every key the import shares with EXAMPLE_GYM must have the same kind (object / array / primitive),
  // and array items must match the kind of the example's items, so rendering never meets a wrong shape.
  function kindOf(v) { return Array.isArray(v) ? 'array' : isObj(v) ? 'object' : 'primitive'; }
  function sameShape(def, val) {
    if (val === undefined) return true;
    if (kindOf(def) !== kindOf(val)) return false;
    if (Array.isArray(def)) return !def.length || val.every(function (x) { return sameShape(def[0], x); });
    if (isObj(def)) return Object.keys(def).every(function (k) { return sameShape(def[k], val[k]); });
    return true;
  }
  function isValidImport(o) {
    return isObj(o) && isObj(o.gym) && Array.isArray(o.tiers) && o.tiers.length === 3 && sameShape(C.EXAMPLE_GYM, o);
  }
  function exportJson() {
    var s = state();
    var blob = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    var slug = String((s.profile && s.profile.gymName) || 'gym').toLowerCase().replace(/[^a-z0-9؀-ۿ]+/g, '-').replace(/^-|-$/g, '') || 'gym';
    a.href = URL.createObjectURL(blob);
    a.download = slug + '-offer.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }
  function importFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      var data;
      try { data = JSON.parse(reader.result); } catch (e) { data = null; }
      if (!isValidImport(data)) { showMsg(t('importError')); return; }
      addProfile(mergeDefaults(C.EXAMPLE_GYM, withOwnCampaign(data)));
    };
    reader.onerror = function () { showMsg(t('importError')); };
    reader.readAsText(file);
  }

  // ---------- events ----------
  function onFieldChange(e) {
    var el = e.target, s = state();
    if (el.closest('[data-list]')) {
      var box = el.closest('[data-list]');
      setPath(s, box.dataset.list, $$('input:checked', box).map(function (cb) { return cb.value; }));
    } else if (el.dataset.path) {
      if (el.type === 'radio' && !el.checked) return;
      var v = el.type === 'radio' && el.dataset.type === 'int' ? Number(el.value) : readInput(el);
      setPath(s, el.dataset.path, v);
      if (el.dataset.path === 'offer.riskTolerance') {
        s.offer.guaranteeId = E.pickGuarantee(s.gym, v);
        writeInput($('#guaranteeSelect'), s.offer.guaranteeId);
      }
      if (el.dataset.path === 'profile.gymName') {
        var opt = $('#profileSelect option[value="' + store.currentId + '"]');
        if (opt) opt.textContent = v || t('untitled');
      }
    } else return;
    save(); renderComputed();
  }

  function bind() {
    document.addEventListener('input', onFieldChange);
    document.addEventListener('change', function (e) { if (e.target.id !== 'profileSelect' && e.target.id !== 'importFile') onFieldChange(e); });
    $('#stepNav').addEventListener('click', function (e) { var b = e.target.closest('[data-step]'); if (b) showStep(b.dataset.step); });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-go]');
      if (b) { showStep(b.dataset.go); window.scrollTo(0, 0); }
    });
    $('#btnLang').addEventListener('click', function () { store.lang = lang() === 'ar' ? 'en' : 'ar'; save(); fullRender(); });
    $('#profileSelect').addEventListener('change', function (e) { store.currentId = e.target.value; save(); fullRender(); });
    $('#btnNew').addEventListener('click', function () {
      var d = clone(C.EXAMPLE_GYM); d.profile.gymName = ''; d.profile.area = '';
      delete d.ads; delete d.research; withOwnCampaign(d);
      addProfile(d); showStep('gym');
    });
    $('#btnDelete').addEventListener('click', function () {
      if (!window.confirm(t('confirmDelete'))) return;
      delete store.profiles[store.currentId];
      var ids = Object.keys(store.profiles);
      if (!ids.length) { var id = newId(); store.profiles[id] = clone(C.EXAMPLE_GYM); ids = [id]; }
      store.currentId = ids[0]; save(); fullRender();
    });
    $('#btnExample').addEventListener('click', function () { store.profiles[store.currentId] = clone(C.EXAMPLE_GYM); save(); fullRender(); });
    $('#btnExport').addEventListener('click', exportJson);
    $('#btnImport').addEventListener('click', function () { $('#importFile').value = ''; $('#importFile').click(); });
    $('#importFile').addEventListener('change', function (e) { if (e.target.files[0]) importFile(e.target.files[0]); });
    $('#btnPrint').addEventListener('click', function () { window.print(); });
    $('#btnLoadHooks').addEventListener('click', function () { loadStarterHooks(); save(); fullRender(); });
    $('#btnAddBody').addEventListener('click', function () {
      var s = state(); normalizeAds(s);
      if (s.ads.bodies.length < 5) { s.ads.bodies.push(blankBody()); save(); fullRender(); }
    });
    $('#bodiesEdit').addEventListener('click', function (e) {
      var b = e.target.closest('[data-remove-body]'); if (!b) return;
      var s = state(); s.ads.bodies.splice(Number(b.dataset.removeBody), 1); save(); fullRender();
    });
  }

  // ---------- boot ----------
  store = loadStore();
  var params = new URLSearchParams(location.search);
  if (params.get('lang') === 'ar' || params.get('lang') === 'en') store.lang = params.get('lang');
  if (params.get('example') === '1') store.profiles[store.currentId] = clone(C.EXAMPLE_GYM);
  if (params.get('step')) step = params.get('step');
  // make sure older/partial profiles have every key
  Object.keys(store.profiles).forEach(function (id) { store.profiles[id] = mergeDefaults(C.EXAMPLE_GYM, withOwnCampaign(store.profiles[id])); });
  save();
  bind();
  fullRender();
})();
