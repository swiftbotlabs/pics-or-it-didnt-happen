# STATUS - poidh "Make the best poidh mobile game" entry: Pics or It Didn't Happen

State: DONE (built, tested in node and in a real browser at 390x844, committed locally, not deployed)

## Files
- index.html  - the whole game (inline CSS + JS, ~88 KB, CSP default-src 'none', no network, no deps)
- README.md, LICENSE (MIT, Swift Bot Labs)
- claim.png / og.png - 1200x630 composite made from real gameplay screenshots
- shots/ - mobile-1-home, mobile-2-round, mobile-3-accepted, mobile-4-rejected, mobile-5-expired, mobile-6-end,
  mobile-7-end-card, result-card (the PNG the game generates), small-360x640-round, desktop-1-home
- tests/check.mjs - 500-round checker with an independent rule oracle reading the rendered SVG
- Working sources (not needed to run): ~/agent/tmp/poidh-mobilegame/{head.html,core.js,ui.js,build.sh,drive.py,geom.py,poster.html}

## Test results (2026-12-12)
- `node tests/check.mjs` -> rounds checked: 500, claims checked: 1500, templates: 50 (50 seen);
  near misses by type: subject=98 count=84 color=105 acc=79 comp=53 time=49 setting=83 buttons=24 candles=20
  crop=125 watermark=143 screen=137; re-rolls 0, fallbacks 0; RESULT: PASS (rc 0)
- Positive controls: PLANT=same rc=1, PLANT=noacc rc=1, PLANT=nocolor rc=1 (each planted bug is caught)
- Browser (own Chrome tab, 390x844 mobile + touch emulation, served on 127.0.0.1:8912, tab closed after):
  full 10-round daily run by real touch events (8 right, 1 deliberate wrong pick, 1 timeout) -> end screen
  "Proof Detective", 80%, best streak 4, strip 10, result card 1200x630, toBlob 141 KB PNG; copy -> "Result copied";
  practice run by keyboard (1/2/3 + Enter) -> ends after 3 rejections, "Rubber Stamper";
  prefers-reduced-motion honoured (0 entry animations); console errors/warnings: 0 (collector positive control:
  a planted console.error was caught); network: only index.html plus in-page data: URLs.
- Geometry: drawn accessory/companion bboxes (getBBox) inside the model boxes used for crop checks:
  640 + 400 checked, 0 out of box; control with tightened boxes flags 640/640.
- Bug found and fixed in browser run: lives dots showed in daily mode after a practice run ([hidden] vs display CSS).

## Open issues / notes
- og:image is relative ("og.png"); a deployer should make it an absolute URL for link previews.
- Daily run number counts from 2026-12-11 UTC (#1). Daily seed uses the UTC date.
- `window.__pidh` debug hook is exposed (read-only state, used by the test driver); harmless.
- Live check after deploy: open the URL on a phone, home shows "Play daily run #N"; play 10 rounds; end screen shows
  the result card image and "Save result card" downloads pics-or-it-didnt-happen-daily-N.png; DevTools console clean.
