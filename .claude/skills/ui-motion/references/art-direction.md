# Wearing the account's art direction

A film made for an account (a brand's site, its Instagram, its LinkedIn page) has to look like the next post in
that account's grid, not like this kit. Colours are the smallest part of that: an account is recognised first by
its ground, its depth, its type and its tempo. `brand.md` covers the colour and font layer; this file covers the
rest, and the order: **read the account → pick the nearest look → brand it → set the tempo → check side by side.**

## 1. Read the account

Gather, in a folder next to the project (`da/`): the site (`npx hyperframes capture <url> --json`: screenshots and
computed styles), the last 9-12 posts of the account as images, and 1-3 of its own videos if it posts any. Then
fill this grid, one line each, from what you see, never from what the brand "should" be:

| Axis | Read it from | Write down |
|---|---|---|
| Ground | posts, site hero | flat colour, gradient, photo, paper, dark; one hex or pair |
| Chrome | product screenshots in their posts | browser/macOS window, phone, bare UI, printed card, none |
| Depth | cards and buttons | soft shadow, hard offset shadow, 1 px outline, glow, frosted glass, none |
| Shape | buttons, cards, tags | radii in px at 1080; pill or square |
| Type | titles in posts | family (or the closest free one), weight, case, tracking, how one word is marked |
| Colour | posts as a grid | roles: ground, ink, one accent or several, how saturated |
| Texture | close-ups | grain, paper, scanlines, halftone, none |
| Icons | UI and posts | line, filled, duotone, emoji, glossy tiles, none |
| Motion | their videos | shot length (`python3 scripts/cuts.py their.mp4`), energy curve (`python3 scripts/motion_report.py their.mp4`), springs or none, cuts or glides |
| Format | the platform | 1:1, 4:5, 9:16, 16:9; the platform's interface zones |

No video of their own: take the motion from the type of account (section 3), never from this kit's defaults.

## 2. Pick the nearest look, then brand it

The kit ships looks in `kit/looks/`, each a full layer (ground, chrome, depth, shapes, type, texture) over
`kit.css`. Link the one nearest to the grid, then `brand.css` from `scripts/brand.py` on top:

```html
<link rel="stylesheet" href="assets/kit/kit.css">
<link rel="stylesheet" href="assets/kit/looks/<look>.css">   <!-- omit for the kit's own look -->
<link rel="stylesheet" href="assets/kit/brand.css">
```

| Look | Ground | Chrome | Depth | Shape | Type | Accounts it fits | Recolour |
|---|---|---|---|---|---|---|---|
| none (the kit) | pastel gradient pair, white highlight | white macOS window | one long soft shadow, glass notification | radii 30 / 22 / 18, pills | Geist 600-700, one italic serif word | B2B SaaS, productivity, booking, finance tools with a light UI | `brand.py` with no `--look` |
| `night` | near-black, dot grid, fine grain, one accent glow | dark window drawn by a 1 px outline, hollow dots | 1 px light outlines, no shadow; glow on the accent only | 4-10 px, square-ish chips | Geist 600 white + JetBrains Mono labels and code | CLIs, APIs, infra, observability, security, dev tools | `--look night --accent X --ok X` |
| `editorial` | flat cream paper, light grain | a printed sheet with a masthead and a double rule | none: 1 px rules, a change of paper | 2 px | Fraunces roman display, Hanken Grotesk UI, tracked caps labels | publishing, press, restaurants, hotels, wine, jewellery, galleries, luxury | `--look editorial --accent X` |
| `swiss` | pure white under a visible 180 px grid | flat sheet, 6 px black border, black title strip | none: 6-12 px rules, black and accent blocks | 0 | Anton capitals 120-420 px, Archivo condensed caps labels | culture, festivals, events, agencies, fashion, studios | `--look swiss --accent X` |
| `pop` | one flat saturated colour with an ink dot screen | phone with a thick ink bezel | 4 px ink outline and a hard offset shadow, no blur | 32-96 px, pills and stickers | Fredoka 700 with an ink stroke, one colour per role | consumer apps, habits, sport, games, creators, students | `--look pop --accent X` |
| `glass` | blue-black under a drifting aurora, grain | none: glass panels float | backdrop blur 32 px, lit top edge, parallax of the aurora | 20-44 px, pills | Sora 500, white-to-lilac title gradient | AI assistants, fintech, crypto, premium dark SaaS | `--look glass --accent X` |

Each look has a reference film in `examples/` whose `SHOTS.md` opens with the look's sheet: copy its tempo
values, its seams and its banned list before writing a single tween. When no look is close (two axes or more
differ from every row), start from the closest and change those axes in a project stylesheet linked after
`brand.css`, through `var(--k-…)`, and say which axes you changed in `SHOTS.md`.

What that stylesheet usually needs, met on a poster-like account (flat ground, condensed caps, outlined cards, no
window):

- **Weight.** The looks set `font-synthesis: none` on their display face. When the account's titles are heavier than
  the nearest free face (a black condensed against Anton's one weight), set `font-synthesis: weight` on the title
  rule with `font-weight: 700`, or take a free face that has the weight; check the side-by-side, not the name.
- **No window.** Cards straight on the ground: `.k-win` with `background: none; box-shadow: none; border: 0` and its
  `.k-bar` hidden, or the cards outside any window; `aim()` the camera on the cards' set coordinates.
- **Touch, not a mouse.** A phone account taps: `kit/looks/pop.css` restyles `.k-cursor` as a dot (96 px, outline, its
  `path` hidden); copy that rule with the account's colours.
- **4:5 (1080×1350).** Same width as the square: `k-square` gives the label sizes; the extra 270 px goes to the title
  or to air, never to smaller type.
- **Full-width cards leave no push.** A 928 px card at 1080 reaches the 43 px margin at ×1.07, so `framing.mjs` fails
  any push on it. Isolate by the account's own grammar (cuts, wipes, a colour block, the others dimmed under 0.35),
  or set the cards the film pushes on narrower (≤ 760 px allows ×1.3). Plan it in the shot list, not after the
  first framing failure.

## 3. Set the tempo

The tempo is part of the art direction: the kit's `expo.out` with light springs reads as a SaaS film whatever the
colours. Take the values from the look's example, or from this table when the account's videos say otherwise:

| Account type | Entrances | Camera | Springs | Seams | A new framing every |
|---|---|---|---|---|---|
| B2B SaaS, productivity (the kit) | 0.35-0.5 s `expo.out` | 0.5-0.7 s, `power2.inOut` travel, `expo.out` arrival | `kSpring(.4, .1-.35)` | zoom through, crash zoom, strip to the mark | 0.8-1.5 s |
| Dev tools, infra (`night`) | 0.25-0.4 s `expo.out`, typed text | 0.4-0.5 s, arrivals at ×1.7-2.3 | overshoot ≤ .1 | hard cut on motion, zoom through a word | 0.5-1.0 s |
| Luxury, editorial, food, hospitality (`editorial`) | 0.7-1.2 s `power3.out`, by masks and curtains | 1.0-1.5 s `power2.inOut` | none | curtain, a page rising, a rule drawing | ~1.2 s, a read hold up to 1.4 s |
| Culture, events, fashion (`swiss`) | 0.12-0.3 s `power4.out`, masked by bands | jumps by `steps(9-14)` over 0.22-0.32 s, drifts `ease: "none"` | none, no blur | match on a colour block, black band, jump on the beat | each beat (cues ≤ 2 per second) |
| Consumer apps, games, creators on TikTok or Reels (`pop`) | 0.3-0.45 s `kSpring(.4-.45, .4-.55)`, squash on every press | jumps: `back.out(1.6)` in 0.36-0.42 s, then a linear drift | bounce .4-.55 | zoom through, crash zoom, colour flood with a survivor | 0.9-1.8 s |
| AI, fintech, crypto (`glass`) | 0.6-0.8 s `expo.out` from `blur(8px)` | 0.9-1.0 s, slow, parallax on the far layer | `kSpring(.5-.85, 0-.05)` | pull back with depth dim, layers leaving in blur; no crash zoom, no dry cut | 1.5-2.5 s |

With their own videos, their numbers win: the median shot length from `cuts.py` is the "new framing" column, and
the share of still frames from `motion_report.py` says whether they hold (editorial) or keep moving (pop).

## 4. Check side by side

Before rendering: snapshot three frames (the hook, one UI frame, the end card) and lay them next to three of the
account's posts, each scaled to the same height
(`ffmpeg -v error -i a.png -i b.png -filter_complex "[0]scale=-2:540[a];[1]scale=-2:540[b];[a][b]hstack" pair.png`). Read the grid of section 1 axis by axis on both sides; any axis
that differs is a change to make, unless the brief asked for it. After rendering, the contact sheet goes next to
their grid the same way: the film must read as the next post, not as a guest.

## Mistakes

| What comes out | Instead |
|---|---|
| The kit's pastel window in the account's accent colour, called "their DA" | read the grid of section 1; colour is one axis of ten |
| A look recoloured with `brand.py` and no `--look`: neutrals turn grey-blue, the paper white, the bounce gone | `--look <name>`, then only the flags the account differs on |
| The `editorial` look moving with the kit's 0.4 s `expo.out` and springs | the tempo of the look's `SHOTS.md`: the motion is part of the look |
| A film that matches the account's posts frame by frame but its end card is the kit's ink circle | the end card in the look too: the look's ground, its type, its seam (curtain, colour block, flood) |
| An account with no look close to it forced into the nearest one | the nearest look, plus a project stylesheet for the axes that differ, named in `SHOTS.md` |
| A camera that never moves because full-width cards fail every push | cuts and wipes between shots, or narrower cards where the film pushes (section 2) |

