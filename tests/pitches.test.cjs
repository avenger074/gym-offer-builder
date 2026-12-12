'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const B = require('../tools/build-pitches.cjs');
const C = require('../content.js');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'pitches', 'data');
const SLUGS = ['change-gym', 'circles', 'core-fitness-studio', 'fitness-park', 'kayi-fitness', 'magma', 'one-ii-one', 'project-01', 'quicksand', 'ucan-fitness'];
const load = (slug) => JSON.parse(fs.readFileSync(path.join(DATA, `${slug}.json`), 'utf8'));
const clone = (o) => JSON.parse(JSON.stringify(o));
const money = (n) => `${n.toFixed(2)} JOD`;

test('exactly the 10 planned profiles exist', () => {
  assert.deepEqual(fs.readdirSync(DATA).filter((f) => f.endsWith('.json')).sort(), SLUGS.map((s) => `${s}.json`));
});

test('every profile passes validation (engine, lists, CAC, price bands, group size, score)', () => {
  for (const slug of SLUGS) assert.deepEqual(B.validateProfile(load(slug), `${slug}.json`), [], slug);
});

test('profiles keep the Offer Builder schema (every EXAMPLE_GYM object path exists)', () => {
  const walk = (ex, p, where) => {
    for (const k of Object.keys(ex)) {
      assert.ok(p && k in p, `${where}.${k} missing`);
      if (ex[k] && typeof ex[k] === 'object' && !Array.isArray(ex[k])) walk(ex[k], p[k], `${where}.${k}`);
    }
  };
  for (const slug of SLUGS) walk(C.EXAMPLE_GYM, load(slug), slug);
});

test('every figure on a profile is listed as an estimate until confirmed', () => {
  for (const slug of SLUGS) {
    const m = load(slug).meta;
    assert.deepEqual(m.confirmed, [], `${slug} should have nothing confirmed yet`);
    assert.ok(m.estimated.includes('profile.monthlyPrice') && m.estimated.includes('gym.C') && m.estimated.includes('tiers.1.P'));
  }
});

test('ratings and review counts match the research file', () => {
  const research = fs.readFileSync(path.join(ROOT, 'research', 'west-amman-gyms.md'), 'utf8');
  for (const slug of SLUGS) {
    const { rating, reviews } = load(slug).meta.maps;
    assert.ok(research.includes(`${rating.toFixed(1)} (${reviews})`), `${slug}: ${rating} (${reviews}) not in research`);
  }
});

test('score is gym fit (0–5) plus need (0–5), and unknown need points count 0 and are listed to check', () => {
  for (const slug of SLUGS) {
    const p = load(slug);
    const r = B.computeProfile(p);
    assert.ok(Number.isInteger(r.fit) && r.fit >= 0 && r.fit <= 10, slug);
    assert.equal(r.gymScore, B.GYM_KEYS.filter((k) => r.fitParts.gym[k] === true).length, slug);
    assert.equal(r.needScore, B.NEED_KEYS.filter((k) => r.fitParts.need[k] === true).length, slug);
    assert.equal(r.fit, r.gymScore + r.needScore, slug);
    assert.deepEqual(r.toCheck, B.NEED_KEYS.filter((k) => p.meta.fit.need[k] === null), slug);
    assert.equal(p.meta.fit.need.weakInstagram, null, `${slug}: Instagram was not read, so it stays to check`);
  }
  const p = load('change-gym');
  p.meta.fit.need.weakInstagram = true;
  assert.equal(B.computeProfile(p).fit, B.computeProfile(load('change-gym')).fit + 1, 'a confirmed need point adds 1');
});

test('the score stays off the owner-facing pitch pages', () => {
  const p = load('change-gym');
  const html = B.renderPitch(p, { en: 'x', ar: 'x' });
  assert.ok(!html.includes(B.UI.en.needPart + ' ') && !html.includes(B.UI.en.toCheck), 'pitch page must not show the need score');
});

test('a tier under the minimum margin is flagged, not rejected (the owner decides the margin)', () => {
  const p = clone(load('change-gym')); p.tiers[2].S = 14;
  const r = B.computeProfile(p);
  assert.equal(r.econ[2].flags.belowMinMargin, true);
  assert.deepEqual(B.validateProfile(p, 'change-gym.json'), []);
  assert.ok(B.renderPitch(p, { en: 'x', ar: 'x' }).includes(B.UI.en.flag_belowMinMargin));
});

test('group coach pay is in every profile\'s costs', () => {
  for (const slug of SLUGS) {
    const p = load(slug);
    const r = B.computeProfile(p);
    r.econ.forEach((x, i) => {
      const t = p.tiers[i];
      assert.ok(Math.abs(x.groupCost - p.gym.Hg * p.gym.Gw * t.W / p.gym.groupSize) < 1e-9, `${slug} tier ${i}`);
      assert.ok(x.groupCost > 0, `${slug} tier ${i}`);
    });
    assert.ok(p.offer.scarcity.spots <= p.gym.groupSize, `${slug}: spots fit one group`);
  }
});

test('validation rejects bad profiles', () => {
  const base = load('change-gym');
  const cases = [
    ['spots more than one group', (p) => { p.offer.scarcity.spots = 12; }, /more than one group of 8/],
    ['group sessions not costed', (p) => { p.gym.Gw = 0; }, /gym\.Gw is 0/],
    ['unknown need value', (p) => { p.meta.fit.need.noWebsite = 'maybe'; }, /meta\.fit\.need\.noWebsite/],
    ['hero price outside band', (p) => { p.tiers[1].P = 200; }, /hero P/],
    ['continuity outside ±25%', (p) => { p.tiers[0].M = 90; }, /M 90 outside/],
    ['no sources', (p) => { p.meta.sources = []; }, /sources/],
    ['estimate not listed', (p) => { p.meta.estimated = p.meta.estimated.filter((k) => k !== 'gym.C'); }, /missing gym\.C/],
    ['wrong stored fit', (p) => { p.meta.fit.gym.rating = false; }, /meta\.fit\.gym\.rating/],
    ['too few objections', (p) => { p.avatar.objections = p.avatar.objections.slice(0, 5); }, /8 objections/],
    ['no Ad Library source', (p) => { p.meta.sources = p.meta.sources.filter((u) => !u.includes('facebook.com/ads/library')); }, /Ad Library/],
    ['19 hooks', (p) => { p.ads.hooks.pop(); }, /ads\.hooks: hooks_count/],
    ['English in a hook', (p) => { p.ads.hooks[4].text = 'Best gym in Amman'; }, /ads\.hooks\.4: latin/],
    ['split not 100', (p) => { p.ads.split.hot = 20; }, /split/],
    ['too few customer words', (p) => { p.research.customerWords = ['one', 'two']; }, /customerWords/],
    ['competitor date not ISO', (p) => { p.research.competitorAds.date = '8 Dec'; }, /competitorAds/],
    ['unknown guarantee', (p) => { p.offer.guaranteeId = 'x'; }, /guaranteeId/],
    ['missing Arabic', (p) => { p.pitch.angle.ar = ''; }, /pitch\.angle/],
    ['rollout not 3 steps', (p) => { p.pitch.rollout.en.pop(); p.pitch.rollout.ar.pop(); }, /rollout/],
    ['monthly price outside band', (p) => { p.profile.monthlyPrice = 80; }, /monthlyPrice 80/]
  ];
  for (const [name, mutate, re] of cases) {
    const p = clone(base); mutate(p);
    const errs = B.validateProfile(p, 'change-gym.json');
    assert.ok(errs.some((e) => re.test(e)), `${name}: ${errs.join(' | ')}`);
  }
});

test('every profile carries a full Arabic-only campaign', () => {
  for (const slug of SLUGS) {
    const p = load(slug);
    assert.equal(p.offer.adAngles, undefined, `${slug}: old adAngles left`);
    assert.equal(p.ads.hooks.length, 20, slug);
    assert.equal(p.ads.hooks.filter((h) => h.test).length, 3, slug);
    assert.ok(p.ads.bodies.length >= 3 && p.ads.bodies.length <= 5, slug);
    assert.ok(typeof p.ads.cta === 'string' && p.ads.cta.trim(), `${slug}: one CTA`);
    assert.ok(p.meta.sources.some((u) => u.startsWith('https://www.facebook.com/ads/library/')), `${slug}: Ad Library URL`);
    // the warm body briefs a consenting member and never asks for weight numbers in the ad
    const warm = p.ads.bodies.find((b) => b.stage === 'warm');
    assert.ok(/بموافقت/.test(warm.text) && /ما منذكر أرقام وزن|ما منوعد/.test(warm.text), `${slug}: warm brief rules`);
  }
});

test('build writes 21 clean bilingual pages whose numbers match the engine', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pitches-'));
  try {
    const res = B.build({ outDir: out });
    assert.equal(res.ok, true, res.errors.join('\n'));
    assert.equal(res.written.length, 21);
    assert.ok(fs.existsSync(path.join(out, 'pitch.css')));
    for (const f of res.written) {
      const html = fs.readFileSync(f, 'utf8');
      assert.ok(!/undefined|NaN|Infinity|\[object Object\]/.test(html), `${path.basename(f)} has a broken value`);
      assert.ok(html.includes('data-lang="en" lang="en" dir="ltr"') && html.includes('data-lang="ar" lang="ar" dir="rtl"'), path.basename(f));
      assert.ok(!/<script src=|<link[^>]+https?:/.test(html), 'no external scripts or styles');
    }
    for (const slug of SLUGS) {
      const html = fs.readFileSync(path.join(out, `${slug}.html`), 'utf8');
      for (const s of B.SECTIONS) {
        const n = html.split(`data-section="${s}"`).length - 1;
        assert.equal(n, 2, `${slug}: section ${s} should appear once per language, found ${n}`);
      }
      const p = load(slug);
      const r = B.computeProfile(p);
      r.econ.forEach((x) => {
        assert.ok(html.includes(money(x.packageMargin)), `${slug}: margin ${money(x.packageMargin)}`);
        assert.ok(html.includes(money(x.ltv)), `${slug}: ltv`);
        assert.ok(html.includes(money(x.allowableCac)), `${slug}: cac`);
      });
      assert.ok(html.includes('Estimate, to confirm') && html.includes('تقديري، بانتظار التأكيد'));
      for (const u of p.meta.sources) assert.ok(html.includes(u.replace(/&/g, '&amp;').replace(/'/g, '&#39;')), `${slug}: source link ${u}`);
      // campaign: the pitch and its brief carry the same engine targets and the 3 test hooks
      const brief = fs.readFileSync(path.join(out, 'briefs', `${slug}.html`), 'utf8');
      for (const s of B.BRIEF_SECTIONS) {
        const n = brief.split(`data-section="${s}"`).length - 1;
        assert.equal(n, 2, `${slug} brief: section ${s} should appear once per language, found ${n}`);
      }
      const tg = r.targets;
      assert.equal(tg.valid, true, slug);
      for (const v of [tg.targetCpa, tg.maxCpl, tg.cohortBudget, tg.killSpend]) assert.ok(brief.includes(money(v)), `${slug} brief: ${money(v)}`);
      for (const v of [tg.targetCpa, tg.maxCpl, tg.cohortBudget]) assert.ok(html.split('data-section="campaign"')[1].includes(money(v)), `${slug} pitch campaign: ${money(v)}`);
      const esc = (t) => t.replace(/&/g, '&amp;').replace(/'/g, '&#39;').replace(/"/g, '&quot;');
      for (const h of p.ads.hooks.filter((x) => x.test)) assert.ok(html.includes(esc(h.text)), `${slug} pitch: test hook`);
      for (const h of p.ads.hooks) assert.ok(brief.includes(esc(h.text)), `${slug} brief: hook ${h.text}`);
      assert.ok(brief.includes(esc(p.ads.cta)) && brief.includes('href="../pitch.css"') && brief.includes(`href="../${slug}.html`), `${slug} brief: cta, css, back link`);
      assert.ok(html.includes(`href="briefs/${slug}.html"`), `${slug}: pitch links its brief`);
    }
    const idx = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
    for (const slug of SLUGS) assert.ok(idx.includes(`href="${slug}.html"`) && idx.includes(`href="data/${slug}.json"`), slug);
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});

test('build refuses invalid data and writes nothing', () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pitch-data-'));
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pitch-out-'));
  try {
    const p = load('magma'); p.tiers[1].P = 10;
    fs.writeFileSync(path.join(dataDir, 'magma.json'), JSON.stringify(p));
    const res = B.build({ dataDir, outDir: out });
    assert.equal(res.ok, false);
    assert.ok(res.errors.length > 0);
    assert.deepEqual(fs.readdirSync(out), []);
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
    fs.rmSync(out, { recursive: true, force: true });
  }
});

test('committed pitch pages are up to date with the data', () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'pitches-fresh-'));
  try {
    B.build({ outDir: out });
    const pages = fs.readdirSync(out).filter((x) => x.endsWith('.html'))
      .concat(fs.readdirSync(path.join(out, 'briefs')).map((x) => `briefs/${x}`));
    assert.equal(pages.length, 21);
    for (const f of pages) {
      assert.equal(fs.readFileSync(path.join(ROOT, 'pitches', f), 'utf8'), fs.readFileSync(path.join(out, f), 'utf8'), `${f} is stale: run node tools/build-pitches.cjs`);
    }
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
});
