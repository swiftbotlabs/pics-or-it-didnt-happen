// Round checker for "Pics or It Didn't Happen".
// Loads the game's own <script id="core"> from index.html, generates 500 seeded rounds
// (30 daily runs x 10 + 4 practice runs x 50) and asserts, with a rule oracle written
// independently of the game's own judge:
//   - exactly one claim per round proves the bounty,
//   - every near miss fails for exactly the one reason it states (and that reason is what the renderer drew),
//   - the rendered SVG matches the scene (subject count, accessory, companion, day/night, setting,
//     buttons, candles, watermark, phone-screen frame, crop viewBox; cropped details are fully out of frame),
//   - daily runs are deterministic per date, templates >= 40, every near-miss type is exercised.
// Exit code 0 only when every assertion passes and the counts are non-zero.
// Positive controls: PLANT=same | PLANT=noacc | PLANT=nocolor inject a bug; the run must then fail.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = process.argv[2] || path.join(here, '..', 'index.html');
let html = fs.readFileSync(file, 'utf8');
const PLANT = process.env.PLANT || '';
const m = html.match(/<script id="core">([\s\S]*?)<\/script>/);
if (!m) { console.error('FAIL: no <script id="core"> in ' + file); process.exit(2); }
let src = m[1];
if (PLANT === 'noacc') src = src.replace(`'<g data-k="acc" data-a="' + sc.acc + '">' + drawAcc(sc.acc, S, k, sc.color) + '</g>'`, "''");
if (PLANT === 'nocolor') src = src.replace("if (req.color && sc.color !== req.color) f.push('color');", '');
if ((PLANT === 'noacc' || PLANT === 'nocolor') && src === m[1]) { console.error('FAIL: plant ' + PLANT + ' did not apply'); process.exit(2); }
const P = new Function(src + '\nreturn PIDH;')();

let failures = 0;
const fail = (msg) => { failures++; if (failures <= 15) console.log('  FAIL ' + msg); };
const count = (s, re) => (s.match(re) || []).length;

// Independent oracle: reads facts off the rendered SVG (not off the game's judge) and applies the bounty rules.
function facts(svg) {
  const vb = svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
  const subj = [...svg.matchAll(/data-k="subj" data-s="(\w+)" data-c="(\w+)"/g)];
  const acc = [...svg.matchAll(/data-k="acc" data-a="(\w+)"/g)].map(x => x[1]);
  const comp = [...svg.matchAll(/data-k="comp" data-c="(\w+)"/g)].map(x => x[1]);
  const set = svg.match(/data-k="set" data-v="(\w+)" data-t="(\w+)"/);
  return {
    vb, n: subj.length, kinds: [...new Set(subj.map(x => x[1]))], colors: [...new Set(subj.map(x => x[2]))],
    acc, comp, set: set[1], time: set[2], moon: count(svg, /data-k="moon"/g), sun: count(svg, /data-k="sun"/g),
    btn: count(svg, /data-k="btn"/g), candle: count(svg, /data-k="candle"/g),
    wm: count(svg, /data-k="wm"/g) > 0, screen: count(svg, /data-k="screen"/g) > 0
  };
}
function oracle(req, sc, F) {
  const out = [];
  const n = req.n || 1;
  if (F.wm) out.push('watermark');
  if (F.screen) out.push('screen');
  if (F.kinds.length !== 1 || F.kinds[0] !== req.s) out.push('subject');
  if (F.n !== n) out.push('count');
  if (req.color && !(F.colors.length === 1 && F.colors[0] === req.color)) out.push('color');
  if (req.acc && !(F.acc.length === F.n && F.acc.every(a => a === req.acc))) out.push('acc');
  if (req.comp && !(F.comp.length === 1 && F.comp[0] === req.comp)) out.push('comp');
  if (req.time && F.time !== req.time) out.push('time');
  if (req.set && F.set !== req.set) out.push('setting');
  if (req.buttons && F.btn !== req.buttons * F.n) out.push('buttons');
  if (req.candles !== undefined && F.candle !== req.candles * F.n) out.push('candles');
  // crop: a required detail counts as shown only if at least half of it is inside the photo frame
  const L = P.layout(sc), vb = F.vb;
  let hidden = L.subs.some(u => { const cx = (u.box[0] + u.box[2]) / 2; return cx < vb[0] || cx > vb[0] + vb[2]; });
  if (req.acc && F.acc.length && F.acc.every(a => a === req.acc)) hidden = hidden || L.subs.some(u => u.accBox && P.inter(u.accBox, vb) < 0.5 * P.area(u.accBox));
  if (req.comp && F.comp[0] === req.comp) hidden = hidden || P.inter(L.comp.box, vb) < 0.5 * P.area(L.comp.box);
  if (hidden) out.push('crop');
  return out;
}
function renderMatches(sc, F, where) {
  const S = P.SUBJ[sc.s];
  if (F.n !== sc.n) fail(where + ': drew ' + F.n + ' subjects, scene has ' + sc.n);
  if (F.kinds[0] !== sc.s) fail(where + ': drew ' + F.kinds + ', scene is ' + sc.s);
  const wantAcc = sc.acc && S.wear ? sc.n : 0;
  if (F.acc.length !== wantAcc) fail(where + ': drew ' + F.acc.length + ' accessories, want ' + wantAcc);
  if ((F.comp.length === 1) !== !!sc.comp) fail(where + ': companion mismatch');
  if (sc.time === 'night' ? !(F.moon === 1 && F.sun === 0) : !(F.sun === 1 && F.moon === 0)) fail(where + ': day/night not drawn');
  if (F.set !== sc.set) fail(where + ': setting mismatch');
  if (F.btn !== (S.buttons ? sc.buttons * sc.n : 0)) fail(where + ': buttons drawn ' + F.btn);
  if (F.candle !== (S.candles ? sc.candles * sc.n : 0)) fail(where + ': candles drawn ' + F.candle);
  if (F.wm !== !!sc.watermark || F.screen !== !!sc.screen) fail(where + ': watermark/screen mismatch');
  const full = F.vb.join(',') === '0,0,320,180';
  if (full === !!sc.crop) fail(where + ': crop viewBox mismatch');
  if (sc.crop) {
    const L = P.layout(sc);
    const boxes = sc.crop === 'acc' ? L.subs.map(u => u.accBox) : [L.comp.box];
    boxes.forEach(b => { if (P.inter(b, F.vb) > 0) fail(where + ': cropped detail still partly in frame'); });
    if (Math.abs(F.vb[2] / F.vb[3] - 16 / 9) > 0.02) fail(where + ': crop is not 16:9');
    L.subs.forEach(u => { const cx = (u.box[0] + u.box[2]) / 2; if (cx < F.vb[0] || cx > F.vb[0] + F.vb[2]) fail(where + ': crop cut a subject out'); });
  }
}

const rounds = [];
const keys = [];
for (let d = 0; d < 30; d++) keys.push(new Date(Date.UTC(2026, 11, 12 + d)).toISOString().slice(0, 10));
for (const k of keys) P.dailyRun(k).forEach((r, i) => rounds.push({ r, where: 'daily ' + k + ' #' + (i + 1) }));
for (let s = 0; s < 4; s++) { const pr = P.Practice('test-' + s); for (let i = 0; i < 50; i++) rounds.push({ r: pr.next(), where: 'practice ' + s + ' #' + (i + 1) }); }

if (PLANT === 'same') rounds.forEach(({ r }, i) => { if (i % 7 === 3) { const d = r.options.find(o => !o.ok); d.scene = P.clone(r.options.find(o => o.ok).scene); } });

const codeCount = Object.fromEntries(P.CODES.map(c => [c, 0]));
const tplSeen = new Set();
let options = 0;
for (const { r, where } of rounds) {
  tplSeen.add(r.text);
  if (r.options.length !== 3) { fail(where + ': ' + r.options.length + ' options'); continue; }
  const svgs = r.options.map(o => P.render(o.scene));
  if (new Set(svgs).size !== 3) fail(where + ': two claims render identically');
  let proofs = 0;
  r.options.forEach((o, j) => {
    options++;
    const F = facts(svgs[j]);
    renderMatches(o.scene, F, where + ' opt' + j);
    const got = oracle(r.req, o.scene, F);
    const judge = P.check(r.req, o.scene);
    if (got.length === 0) proofs++;
    if (o.ok) {
      if (got.length) fail(where + ': marked proof but fails ' + got.join(','));
    } else {
      codeCount[o.code] = (codeCount[o.code] || 0) + 1;
      if (got.length !== 1 || got[0] !== o.code) fail(where + ': near miss says ' + o.code + ' but oracle finds [' + got.join(',') + '] for "' + r.text + '"');
      if (!o.reason || o.reason.length > 64) fail(where + ': reason missing or too long: ' + o.reason);
    }
    if (judge.join(',') !== got.join(',')) fail(where + ': game judge [' + judge + '] disagrees with oracle [' + got + ']');
  });
  if (proofs !== 1) fail(where + ': ' + proofs + ' claims prove "' + r.text + '" (want exactly 1)');
  if (!(r.limit >= 5 && r.limit <= 11)) fail(where + ': timer ' + r.limit);
}
// determinism + variety
const a = JSON.stringify(P.dailyRun(keys[0])), b = JSON.stringify(P.dailyRun(keys[0])), c = JSON.stringify(P.dailyRun(keys[1]));
if (a !== b) fail('daily run is not deterministic for one date');
if (a === c) fail('two dates gave the same daily run');
const lim = P.dailyRun(keys[0]).map(r => r.limit);
if (!lim.every((x, i) => i === 0 || x < lim[i - 1])) fail('daily rounds do not speed up: ' + lim);
if (P.TEMPLATES.length < 40) fail('only ' + P.TEMPLATES.length + ' templates');
if (tplSeen.size < 40) fail('only ' + tplSeen.size + ' distinct bounties appeared in 500 rounds');
for (const [code, nn] of Object.entries(codeCount)) if (nn < 5) fail('near-miss type "' + code + '" exercised only ' + nn + ' times');
if (P.stats.fallback) fail('generator fell back ' + P.stats.fallback + ' times');
if (rounds.length < 500 || options < 1500) fail('checked only ' + rounds.length + ' rounds');

console.log('rounds checked: ' + rounds.length + ', claims checked: ' + options + ', templates: ' + P.TEMPLATES.length + ' (' + tplSeen.size + ' seen)');
console.log('near misses by type: ' + Object.entries(codeCount).map(([k, v]) => k + '=' + v).join(' '));
console.log('generator re-rolls: ' + P.stats.retries + ', fallbacks: ' + P.stats.fallback + (PLANT ? ', PLANT=' + PLANT : ''));
if (failures) { console.log('RESULT: FAIL (' + failures + ' failures)'); process.exit(1); }
console.log('RESULT: PASS');
