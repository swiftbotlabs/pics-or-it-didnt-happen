# Pics or It Didn't Happen

**A fan-made mobile game for the poidh community.** A bounty asks for proof. Three claim photos come in. Only one
really proves it. Tap the real proof before the bounty expires.

![Pics or It Didn't Happen](claim.png)

## How to play

1. Read the bounty: *"two red mugs on a desk"*, *"a dog next to a bicycle at night"*, *"a snowman with three buttons"*.
   Every word counts: colour, number, hat, companion, place, day or night.
2. Check the three claims. Two are near misses: wrong count, wrong colour, wrong hat, the bicycle is missing,
   shot in daylight, cropped so the key detail is out of frame, a stock photo with a watermark, a photo of a screen.
3. Tap the real proof. Right: the issuer stamps it **ACCEPTED** and you earn (pretend) ETH. Fast picks pay more,
   and a streak multiplies the payout up to x3. Wrong: **REJECTED, pics or it didn't happen**, with one line on why
   that claim fails. After every pick each photo is labelled, so you learn the near misses.

Two modes:

- **Daily run**: 10 bounties, the timer shrinks from 11 s to 5.6 s. Same run for everyone on the same UTC date
  (seeded from the date), so scores are comparable. Ends with your issuer reputation (Rubber Stamper to Legendary
  Issuer), score, accuracy, best streak and a 1200x630 result card PNG you can save or share.
- **Endless practice**: random bounties, slowly faster, three rejections and you are out.

Controls: tap. Keyboard also works (1/2/3 or A/B/C to pick, Enter for next).

## How the photos are made

Nothing is a stored image. Each claim photo is an SVG scene drawn from a small scene model:

| Part | Values |
|---|---|
| Subject | cat, dog, rubber duck, penguin, frog, robot, snowman, pumpkin, mug, cupcake, cactus |
| Count | 1 to 4 |
| Colour | per subject (orange cat, red mug, pink frosting, blue pot...) |
| Accessory | party hat, top hat, crown, sunglasses, bow tie, scarf |
| Companion | bicycle, umbrella, beach ball, laptop, stack of books, skateboard |
| Place / time | grass, snow, beach, desk (indoors, with a window); day or night |
| Details | snowman buttons, cupcake candles |
| Fakes | crop (viewBox that leaves the key detail out of frame), stock watermark, photo of a phone screen |

There are **50 bounty templates**, each a set of requirements (for example `{subject: dog, companion: bicycle,
time: night}`). For each round the game:

1. draws the real proof: a scene that meets every requirement, with random extras (background, time, side props)
   so the proof is not simply "the odd one out";
2. picks two **near-miss types** (12 in all: subject, count, colour, accessory, companion, time, place, buttons,
   candles, crop, watermark, screen), weighted towards obvious ones early in a run and subtle ones (counts, colours,
   crops) later;
3. builds each near miss from a fresh scene and breaks exactly one requirement, with a one-line reason
   ("Count the candles: 3, not four.", "Cropped: the party hat is out of frame.");
4. runs the game's judge over all three and keeps a near miss only if it fails for exactly the stated reason.

The daily run is seeded with `xmur3 + mulberry32` from the UTC date, so the same date always gives the same run.

## Tests

```
node tests/check.mjs
```

Generates 500 seeded rounds (30 daily runs plus 4 practice runs of 50) and checks, with a rule oracle written
separately from the game's judge and reading facts off the **rendered SVG**:

- exactly one claim per round proves the bounty;
- each near miss fails for exactly the one reason it states;
- the SVG shows what the scene says (subject count, accessory, companion, day or night, place, buttons, candles,
  watermark, phone frame), and a cropped detail is fully outside the frame;
- daily runs are deterministic per date and speed up; all 50 templates and all 12 near-miss types are used.

Fault injection proves the checker can fail: `PLANT=same`, `PLANT=noacc` and `PLANT=nocolor` each plant a bug
(a near miss identical to the proof, the renderer dropping accessories, the judge ignoring colour) and the run
then exits 1.

## Run it locally

It is one static file with no build step.

```
python3 -m http.server 8000      # then open http://localhost:8000 on your phone or desktop
```

Opening `index.html` directly from disk works too.

## Privacy and build

- No network at runtime: no CDN, fonts, analytics or trackers. A Content-Security-Policy (`default-src 'none'`)
  blocks any outside request.
- No accounts, no wallet, nothing sent anywhere. Only your sound/vibration settings and best score are kept in your
  browser's local storage on your device.
- Sound is off by default (WebAudio clicks only, no audio files). Vibration on tap where the phone supports it.
- Mobile first (390 px wide and up, one-handed, big tap targets), respects `prefers-reduced-motion`, screen-reader
  labels describe each photo.
- About 88 KB in total.

Not the official poidh site and not affiliated with it. The ETH in the game is pretend.

## License

MIT, see [LICENSE](LICENSE). Made by Swift Bot Labs.
