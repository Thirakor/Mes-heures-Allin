# Shot list: Maison Orme booking (editorial look, 1080×1350 4:5, 12 s, a feed post that must read on a phone ~360 px wide)

To render: copy `../../kit/` to `assets/kit/` next to `index.html` (the look is `assets/kit/looks/editorial.css`,
linked after `kit.css`), then `node ../../scripts/sound.mjs .`, `npx hyperframes render --fps 60`,
`python3 ../../scripts/master_audio.py renders/<film>.mp4`. No music ships with the example.

## DA sheet: look `editorial` (`kit/looks/editorial.css`)

| Part | Decision |
|---|---|
| Ground | One flat paper cream `#efe8d8` plus a 128 px grain tile (`looks/editorial-grain.png`, alpha ≤ 5 %). No gradient, no highlight, no pastel pair (the `g-*` classes are ignored). The `background-image` of the look replaces the kit's gradient. |
| Chrome | No macOS window, no traffic lights. The "window" is a printed sheet: `#faf6ec`, 1 px ink rule, radius 2 px, no shadow. Its bar is a masthead: caps name left, caps section right, a double rule (3 px `double`) under it. It bleeds off the frame like a page held close. |
| Depth | None by shadow, blur or glow (`--k-sh-*: none`, no `backdrop-filter`). Depth comes from a 1 px rule, a change of paper (sheet on cream, card on dimmed sheet, ink end card) and white space. The notification/e-mail is a card with a double frame (outer rule plus an inset hairline). |
| Shapes | Radii 2 px everywhere (`--k-r-*`), pills and tags are caps with a 1 px outline, no fills. Lists are rows between hairlines, the selected row is a full accent band. Icon tile is a square drawn with a rule. |
| Type | Display: Fraunces (variable, weight 300-400, opsz auto, SOFT and WONK pinned to 0, roman only), tracking -0.02 to -0.03 em, line-height 0.94-1.05. Titles 210-250 px with real scale contrast against 28-30 px caps labels. UI: Hanken Grotesk 400-600. Labels: uppercase, tracking .12-.18 em ("small caps" by case, the fonts have no `smcp`), always ≥ 28 px. Numerals: lining, tabular. |
| Colour roles | Paper `--k-cream`/`--k-surface`, ink `#1b1713`, ONE accent, bordeaux `#6b1d2a` (selected band, accent word, section labels, price), muted sepia greys for secondary text (all ≥ 4.7:1 on paper), ok-green only for a state word. Night end card `#1b1713` with a rosé accent word `#dba9a0`. |
| Texture | Paper grain only, under 5 % alpha. No halftone, no noise on text. |
| Icons | Line icons at 1.5 px stroke, accent colour, used sparingly (the check, one chevron). No gloss, no filled tile. |
| Tempo | Slow and fluid. Entrances 0.7-1.2 s, `power3.out`/`power3.inOut`, camera moves 1.0-1.5 s (`power2.inOut` travel, `power3.out` arrive), nothing under 0.25 s except the click (0.07 s press). Reveals by masks and curtains: text rises from under a line mask, rules draw left to right (`scaleX`), pages rise like a sheet, ink rises from the bottom as a curtain. Seams: curtain (sheet over cover, ink over e-mail), scroll (same page continues), push + dim (isolate the chosen row), slow crossfade (page falls to 20 % under the card). Forbidden: bounce and overshoot (every `kMask`/`kRoll` spring is `[x, 0]`), crash zoom, motion blur, blur-in, whip pans, hard cuts. Every hold is chained into a slow `ease: "none"` drift (×1.015-1.04 over 1.5-2.7 s) so no frame is dead. |
| Cuts | Five camera framings (×2.26 close, ×1.0 wide, ×1.15 scroll, ×1.15 push, ×1.0 pull) and an end card; about one move every 1.2 s. |
| Fits | Publishing houses, press and magazines, gastronomic restaurants, hotels, wine and spirits, jewellery, galleries and museums, premium wellness and luxury brands: anything sold by taste, not by speed. Not for tools that sell speed or density. |
| With `brand.py` | `--look editorial --accent "#1f5c4a"` recolours the selected band, accent word, labels, ring and the night card's accent word, and keeps the paper, the ink and the night card (tested). Without `--look` the neutrals become cold greys and the ground a white-grey. `--font` reaches the UI face only, not the display serif (`--k-display`). Add `--ink` / `--surface` / `--page` only when the account's paper or ink differ. |

Story: **the evening menu is shown → one slot, "Samedi 20 h 30 · 2 couverts", is chosen → the row confirms → the confirmation e-mail is printed.**
Readable labels per shot: the hook line; the three dishes (prices are fixed, nothing counts); the section title; the chosen row; the e-mail title, date and time; the name and the button.
Legibility floor: 12 × 1080 / 360 = 36 px on screen. Nothing meaningful at rest is under it: labels are 32-34 px in the set and shown at ×1.15 (≥ 37 px), the cover labels are 36 px, the e-mail captions 30 px at ×1.2-1.27 (≥ 36 px), its hero line 92 px × 1.27 = 117 px.
Every shot passes `node ../../scripts/framing.mjs .` (words wholly in frame or wholly out, 43 px margin; direction: longest stretch
without hero text 0.1 s, shot scale ×5.5 between the median text of the widest and the tightest frames).

What this example shows, by technique (`references/directing.md`):

| Technique | Where |
|---|---|
| Title with a lead line: "La carte" is on the page, "du soir" rises from behind its mask, the rules draw | 0.0-1.8 s |
| Sheet rises over the cover (curtain seam, 0.2 s overlap, same direction), already framed on the first readable element | 1.2-2.7 s |
| Camera path: close ×2.0 → wide ×1.15 → scroll ×1.15 → push ×1.15 → e-mail at centre | 2.7-9.3 s |
| Reveal by zooming out: the close-up was a column of the printed menu, the numerals print in as it widens | 3.4-5.0 s |
| Scroll: the same sheet continues to the booking part | 5.0-6.0 s |
| Isolate: the other rows step back to 50 % while the camera is on the Samedi row | 6.45-7.6 s |
| The confirmed row gives way to the e-mail: the page is gone, the card is printed from the top at the centre and grows ×1.2 → ×1.27 (990 px) | 7.55-9.3 s |
| End card by an ink curtain (the e-mail is covered, not faded); name, rule, line and button set in order | 9.1-12.0 s |

| t (s) | Framing: scale × focus (set px) | Action | Camera move | Feedback / payoff | Sound cue (kind @ t) |
|---|---|---|---|---|---|
| 0.00-2.70 | cover, "La carte du soir" 210 px | double rule and hairline draw left to right (1.2 s); "du soir" rises from its mask (0.9 s); line of caps reveals | cover breathes ×1.06 over 2.7 s, then slides up 260 px | the cover reads at once | none |
| 1.20-2.70 | ×2.0 on the dishes (450, 695), sheet from below | sheet rises behind the cover | 1.5 s `power2.inOut`, no overshoot | the menu is on the page before the cover leaves | `whoosh` @ 1.95 |
| 2.70-3.40 | ×2.0 → ×2.06 on the dishes | four rules draw 0.12 s apart; prices stay put | drift `none` | "Velouté, Pigeon, Poire" 116 px | none |
| 3.40-5.00 | ×1.15, the carte (540, 620) | masthead and headings fade in at 4.0; numerals 1-3 print from under a line at 4.05 | 1.0 s `power3.out`, then drift to ×1.165 | the close-up was a column of the page | `pop` @ 4.20 |
| 5.00-6.00 | ×1.15 on the slots (540, 1690) | Jeudi 19 h 30 / Vendredi complet / Samedi 20 h 30 · 2 couverts / Dimanche 12 h 30; the cursor enters from the right | 1.0 s `power3.inOut` | four rows between hairlines | none |
| 6.00-6.90 | ×1.15 on the Samedi row (540, 1790) | the other rows step back to 50 % at 6.45 | 0.8 s `power3.inOut` | "Samedi 20 h 30 · 2 couverts" | none |
| 6.90-7.55 | ×1.15 → ×1.17 | click at 6.90; the row fills with the accent in 0.5 s; "5 DÉC." rolls up and out, "✓ CONFIRMÉE" rolls up in | drift | the slot confirms | `click` @ 6.90 |
| 7.55-9.30 | e-mail card at the centre, ×1.2 → ×1.27 (990 px) | the page and the band leave (0.4 s) as the card is printed from the top (0.9 s); title masks in (7.85), rule draws (8.0), signature masks in (8.25) | the card grows 2.1 s `power2.out`, then holds in drift | "Votre table est réservée. Samedi 5 décembre 20 h 30", full text from 8.5 s, held about 0.8 s, then covered | `notify` @ 7.90 |
| 9.10-12.00 | end card | ink rises as a curtain (0.75 s) and covers the card; "Maison Orme" masks in line by line (9.74); a rule draws (9.8), the date line (9.8) and the button (9.85) reveal | lockup breathes ×1.04 | name + "Réserver une table", 2.0 s | `whoosh` @ 9.30 |

Measured (`renders/final.mp4`, 60 fps): still frames 5.4 %, longest still 0.13 s; `hyperframes check` ok, 0 errors, 0 warnings (both titles carry `data-layout-allow-overlap`: their line boxes cross
only while a line leaves or rises from its mask, read on snapshots at 2.25 s and 10.0 s, no overlap at rest);
`preflight.py` 0 errors; `framing.mjs` ok; empty frames 0.05 s at 9.6 s; sound -14.2 LUFS, -1.0 dBTP, attacks +15 to +20 ms after the picture.
