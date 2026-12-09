# Shot list: Kiosk festival ticketing, Swiss look (1080×1080, 12 s, must read on a phone ~360 px wide)

To render: copy `../../kit/` to `assets/kit/` next to `index.html` (the page links `kit.css`, then `looks/swiss.css`),
then `npx hyperframes render --fps 60`. Sound: `node ../../scripts/sound.mjs .` writes the effects from the `kCue`
marks, then `python3 ../../scripts/master_audio.py renders/<film>.mp4`. No music ships with the example.
Fictional product (Kiosk, Kiosk Festival, the QR code is a made-up code).

Story: **the "14—16 JUIN" poster composes → the pass list → "3 jours" is chosen → the price ticks to 119 € → pay → PAYÉ →
the ticket with its QR code → the end card.** Readable labels (≤ 3 per shot): the date, the pass, the price, the button,
the ticket, the word KIOSK. Legibility floor 36 px on screen at phone width.

## DA sheet (`kit/looks/swiss.css`)

- **Background**: pure white (`--k-surface`) under a visible 180 px grid of 1 px light-grey rules (`.k-grid`, the film's
  module: poster cells, row height and camera jumps all land on it). No gradient, no ambient blobs, no vignette.
- **Chrome**: none of the macOS look. The "window" is a flat sheet with a 6 px black border and a solid black title strip
  (square dots, caps title). No phone, no traffic lights.
- **Depth**: none. No shadow, glow, glass or blur (`--k-sh-*: none`). Hierarchy comes from thick rules (6 px, 12 px),
  black fills against white, and one red block. The ticket is an opaque card with a 6 px border, not a floating panel.
- **Shapes**: radius 0 everywhere (`--k-r-*: 0`); rectangles, hard rules, square dots, square "tiles".
- **Typography**: Anton (one weight, condensed, capitals, line-height .86, `font-synthesis: none`) for titles, the pass
  names, prices and the huge figures (poster 419 px, price 300 px, ticket date 119 px). Archivo (variable, `font-stretch:
  80%`, weight 800, caps, +.08 em tracking) for every label at 28-40 px. Archivo regular for running text. Sizes jump by
  ×3-×6 between a label and its figure. Anton is subsetted with `ascent-override: 86%; descent-override: 0%` so that a
  text box is exactly its capitals (cap height .859 em): margins and the framing check measure the visible letters.
- **Colours** (roles): `--k-ink` #000 (text, rules, black blocks), `--k-surface` #fff, `--k-accent` #e5200d (the single
  signal: the JUIN block, the PAYER band, the euro sign, the ticket band, the scan line, the end card ground),
  `--k-night` #000 for the full black bands. White on the red is 4.6:1: text on red is always ≥ 38 px or bold.
- **Texture**: the grid only. No grain.
- **Icons**: almost none (the cursor, arrows set in the text font). When one is needed: 4-6 px strokes, square caps.
- **Motion tempo**: see below.

### Motion tempo (this look's values; they replace the skill's SaaS defaults)

| Thing | Value |
|---|---|
| Entry of a block or a word | `power4.out` in 0.12-0.3 s; masked by a band (`clip-path` or `yPercent` under a clip) |
| Hard cut / jump | `steps(n)` with n = 9-14 over 0.22-0.32 s (a jump on the first frame, still frames kept ≤ 2 in a row) |
| Camera | grid jumps (`steps`) between shots, `power4.out` 0.4 s for the one zoom-out, `ease: "none"` drifts of +2-5 % inside every hold |
| Exit | `power4.in` 0.14-0.2 s, to the right (bands) or by a clip; never a fade |
| Spring / bounce | none. No `kSpring`, no overshoot, no `expo` |
| Blur | none (no motion blur, no focus pull) |
| Seams | match on a colour block (the red band of the poster grows into the frame, the ticket's red band grows into the end card), black bands (PAYÉ), a hard jump of the camera; each seam shows something to read or a full colour field, no bare ground |
| Cuts on the beat | sound cues land on every jump: tick, click, impact; one cue per beat, ≤ 2 per second |

### Accounts and `brand.py`

Fits culture, festivals and events, agencies and studios, fashion and print-minded brands, ticketing, a launch with a
date and a number to sell. Does not fit a calm fintech or wellness account.
Recolour: `python3 scripts/brand.py --kit assets/kit --look swiss --accent "#1f3bff"` (the one signal; a blue or a green
works as well as the red). Tested: pure black, white, the grid, radius 0 and Anton stay. Do **not** pass `--font` for this look (it replaces Archivo with the brand font in every label) unless the
brand has its own condensed face; do not use `--em serif`.

## What this example shows (`references/directing.md`, adapted)

| Technique | Where |
|---|---|
| Title with a lead word: "14" alone at ×2.05 on frame 0, jump-cut to the whole poster | 0.0-0.52 s |
| Poster built by blocks: dash, "16" by 5 steps, JUIN red block + word rising from a mask | 0.5-1.3 s |
| Seam on a colour block: the red band grows to the frame, then retracts upward on the app | 1.6-2.16 s |
| Grid-jump camera: sheet → price (14 steps) → terminal (power4 zoom out) → button (12 steps) | 1.84-5.0 s |
| Close detail with its own motion: the price ticks 89 → 106 → 119 by steps | 3.4-3.82 s |
| Isolate: the unchosen passes drop to 0.12 and the terminal later keeps only the price + button | 2.95-5.3 s |
| Black bands + a word clapping letter by letter (PAYÉ), cut away by bands to the right | 5.38-6.2 s |
| Payoff: the ticket slides up whole, the QR builds row by row, a crash push isolates the code, a scan line crosses it | 5.9-8.6 s |
| End card by stripping to the red band that becomes the ground, KIOSK slams letter by letter out of masks | 8.6-12 s |

| t (s) | Framing: scale × focus (set px) | Action | Camera move | Feedback / payoff | Sound cue (kind @ t) |
|---|---|---|---|---|---|
| 0.00-0.30 | poster, "14" alone ×2.05 | — | drift 2.0 → 2.05 | the date's first figure | — |
| 0.30-0.52 | poster ×1.0 (540, 540) | jump cut (9 steps) | `steps(9)`, 0.22 s | — | `tick` @ 0.30 |
| 0.52-1.32 | poster ×1.0 → 1.01 | dash (3 steps), "16" opens (5 steps), JUIN block + word | drift `none` | "14—16 JUIN" | `tick` @ 0.62, 1.05 |
| 1.25-1.84 | poster ×1.01 → 1.02 | labels and the black footer appear on one frame | drift `none` | "Billetterie ouverte" | — |
| 1.60-2.16 | red block → whole frame → retracts up | seam | `power4.in` 0.2 s, `power4.out` 0.3 s | — | `whoosh` @ 1.70 |
| 1.84-3.05 | ×1.12, the whole sheet of 4 passes (540, 502) | cursor arcs to "3 jours", clicks at 2.9 | drift 30 px, `none` | black block slams across the row (3 steps), the others to 0.12 | `click` @ 2.90 |
| 3.05-3.37 | ×1.5 on the total (540, 1250) | — | `steps(14)`, 0.32 s | "TOTAL" and the 89 € of the pass before | — |
| 3.37-4.05 | ×1.5, drift 20 px | price ticks 89 → 119 € by 7 steps | drift `none` | 119 € in 300 px, red euro | `pop` @ 3.80 |
| 4.05-4.70 | ×1.0, pass chosen on top, price, PAYER (540, 1062) | the price stays | `power4.out` 0.4 s then drift | the whole terminal in one frame | `whoosh` @ 4.10 |
| 4.70-5.38 | ×1.5 on the PAYER band (540, 1330), price at 0.25 | cursor arcs in, clicks at 5.22, black fill, "Payé ✓" | `steps(12)` 0.28 s then drift | button pressed | `whoosh` @ 4.76, `click` @ 5.22 |
| 5.38-5.90 | black bands over the whole frame | P-A-Y-É claps 0.06 s apart, red square | bands `power4.out` 0.12 s, scale 1.03 | PAYÉ in 420 px | `impact` @ 5.52 |
| 5.90-6.45 | ticket ×1.0 (540, 540) | bands leave to the right, the ticket slides up | `power4.out` 0.5 s | the ticket arrives whole | — |
| 6.45-7.15 | ticket ×1.0 → 1.04 | the QR builds by rows (21 rows, 0.012 s apart) | drift `none` | "3 jours", date, N° 0042 | — |
| 7.15-7.45 | ×1.5 on the QR (centre), left words to 0 | crash push | `power4.out` 0.3 s | the code alone | — |
| 7.45-8.60 | ×1.5 → 1.62 on the QR | a red scan line crosses the code (8 steps) | drift `none` | "Scan → entrée" | `click` @ 7.75 |
| 8.60-8.86 | the ticket's red band | everything else is clipped away (4 steps) | `steps(4)` | one red band | — |
| 8.86-9.17 | red band → whole frame | the band grows into the ground | `power4.out` 0.3 s | red field | `whoosh` @ 8.90 |
| 9.12-12.0 | end card, whole frame | "14—16 JUIN" leaves left, K-I-O-S-K rises from masks, square, call to action rises from the bottom | drift of the word block to ×1.1 | "KIOSK. Billets → 14—16 juin" held 2.4 s | `pop` @ 9.40 |

## Measured (this render, 60 fps, mastered)

- `npx hyperframes check`: ok, 0 errors, 0 warnings (the camera's grid layer extends 900 px past its parent by design,
  so it fills the frame on the zoom-out; it carries `data-layout-allow-overflow` and holds no text).
- `preflight.py`: 0 errors, 0 warnings. `framing.mjs`: ok (43 px margin, every 0.1 s); direction: longest stretch without
  hero-size text 1.6 s (7.3 s, the crash push on the QR), shot scale ×6.76 (median text 45 px → 303 px).
- `motion_report.py`: 8.6 % still frames (1.2 % frozen repeats), longest still 0.15 s; empty frames 0.05 s at 1.8 s
  (the seam band) and 0.15 s at 5.4 s (the black bands, ending on the impact).
- `sound_report.py`: 13 effects, each attack 10-20 ms after its picture, all heard, -14.2 LUFS, true peak -1.1 dBTP.
