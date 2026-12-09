# Look "glass": DA sheet and shot list (Lumen, 1080×1920, 13.82 s, a 9:16 Reel that must read on a phone ~360 px wide)

To render: copy `../../kit/` to `assets/kit/` next to `index.html`, then `npx hyperframes render --fps 60`.
Sound: `node ../../scripts/sound.mjs .` writes the effects from the `kCue` marks, then
`python3 ../../scripts/master_audio.py renders/<film>.mp4`. No music ships. Links, in order: `kit.css`, `looks/glass.css`
(`brand.css` only to recolour). Root: `<div class="k-stage k-glass">`, then `k-far > k-aurora > i i i`, `k-grain`.

## DA sheet

- **Background.** Blue-black ground (`--k-ground-1/2` #0b0c22 / #05060f) under an aurora: three 1500 px radial colour patches
  (accent, accent-2, rose `--k-aur-3`) in `.k-aurora`, drifting on slow sine paths driven by the film's timeline (deterministic,
  scrubbable). On top, one light grain layer (`.k-grain`, SVG feTurbulence).
- **Chrome.** None: no window, no phone frame. The UI floats as glass panels on the aurora.
- **Depth.** Real layers: the aurora far behind (parallax k 0.3: it follows 30 % of every camera move) and the UI on the
  camera (k 1). No spheres, bubbles or props: depth is the aurora, the glass and the parallax between them. Panels use
  `backdrop-filter: blur(32px) saturate(150%)`, a translucent white fill, a 2 px lit top edge and a diagonal sheen; the shadow
  is long, dark and neutral. Never a coloured glow on a panel.
- **Shapes.** Large radii: window 44, card 40, control 28, small 20 px; buttons, pills and tags are full pills; chat bubbles
  keep one tight corner (14 px).
- **Type.** Sora (OFL), variable 100-800. Titles 500, -0.045 em, sentence case, 168-190 px on the hook and end card. Body
  44-62 px at 400-600. Numbers with `tnum`. Titles carry a sober white-to-lilac gradient; the one lead word (`em`) goes
  accent-2 to accent to rose, upright (no italic serif).
- **Colour roles.** Ink #f4f5ff, muted #aeb3d2, accent #7f6bff (violet: the user, buttons, focus), accent-2 #5fd4ff (cyan: the
  data line, the figures the film is about), ok #3ee0a0 (success only), rose only inside the aurora.
- **Texture.** One very light grain layer (noise at 30 %, with a soft vignette in the same layer), sheen on every panel.
- **Icons.** Thin 1.6 px line icons (Lucide set) on tinted glass tiles; no filled glyphs.
- **Motion tempo.** Entries 0.6-0.8 s `expo.out` from `blur(8px)`, y 14 to sharp. Camera 0.9-1.0 s (`expo.out` to arrive,
  `power2.inOut` to travel), drifting between moves (`ease: "none"`), with parallax on the aurora. Springs
  `kSpring(.5-.85, 0-.05)`: critically damped, no visible bounce; only the tiny chart dot has `.05`. Exits 0.4-0.45 s
  `power3.in`. Preferred seams: zoom through the title with blur, land from a bigger blurred frame, camera pull-back with depth
  dim, layers leaving in blur. Banned: dry cuts, flashes, crash zoom, wipes, overshoot above `.05`, bounce, scale pops
  over 4 %. Camera speed: slow, one move per beat, 4 moves over 12 s. Cut rhythm: a change of framing every 1.5-2.5 s.
- **Accounts.** AI assistants, fintech and banking, crypto and web3, premium dark SaaS, devtools with a "future" tone. Not
  for kids, food, craft or editorial accounts.
- **`brand.py` on top.** `python3 scripts/brand.py --kit assets/kit --look glass --accent "#ff8a2a"` recolours the accent
  family (title gradient, button, aurora patches 1 and 2, tiles, chart line) and keeps the blue-black ground, the frosted
  glass, the lit rim, the inks, the radii and the shadows (tested, snapshot read: an orange aurora, the same glass).
  `--font` + `--font-file` for another geometric sans, `--title-weight`, `--title-track`. Do not pass `--mode`,
  `--grounds brand`, `--tiles brand`, `--radius*` or `--surface` with this look: they rewrite the ground and the glass
  tint (`--mode dark` turns the blue-black into brown and the white frost into dark grey). The rose patch is
  `--k-aur-3`: set it in a project stylesheet after `brand.css` when the brand has no rose.

## Shot list

Story: **the user asks → the answer writes itself → a chart draws → a goal card → one tap → "Virement programmé".**
Readable labels (≤ 3 per shot): the hook, the question, the figure, the goal title, the button, the notification, the name.
Rules held (measured): every panel whole in its shot (width × scale ≤ 994 px, so the field, the figure panel and the goal
card keep 43 px or more from the frame edges); no word at rest in the top 200 px or the bottom 250 px (`framing.mjs` checks
the 9:16 bands: ok); no framing sits still more than 3 contact-sheet cells (0.75 s): the shots that must be read
(the question 1.3 s, the answer 2.35 s, the goal card 1.3 s) keep the camera pushing, drifting or sliding the whole time,
and the payoff breathes 1.15 s (`directing.md`).

Measured (`hyperframes check`, `preflight.py`, `framing.mjs`, `motion_report.py`, 60 fps render): check 0 errors, 0 warnings (info
only); `preflight` 0/0; `framing` ok; `motion_report` 13.833 s, still 3.3 % (frozen repeats 0.0 %), longest still 0.15 s, one run of 0.1 s
without sharp text at 1.2 s (the blurred seam from the hook into the field, read on frames 1.10-1.30); `sound_report` (`sound.mjs`, then
`master_audio.py --target -16`): 10 effects, all ok, attacks +15 to +30 ms after their picture (measured, not heard), -16.5 LUFS, true
peak -1.2 dBTP. Reading holds, from the checker's floors (0.75 x (0.5 + 0.3 x words)
s): the typed question lit 2.1 s (7 words), the sent bubble 2.7 s, the answer (7 words, revealed by word with `kMask`, not letter by
letter: a letter-split block is counted as one word per letter) about 2.4 s, "+80 € vs novembre" 1.1 s or more, the goal card's
sub-line 1.8 s, "Programmer le virement" 1.1 s before the tap. The goal card fades to 0 (not 0.2) behind the notification, so the
green "Programmé" label is never read at low contrast; "Programmer le virement" is only sampled once the card is opaque.

| t (s) | Framing: scale × focus (set px) | Action | Camera move | Feedback / payoff | Sound cue (kind @ t) |
|---|---|---|---|---|---|
| 0.00-0.50 | hook, "argent," alone at ×1.5 → ×1.58 (540, 1000), 250 px | the lead word settles out of blur | drift | the promise starts | — |
| 0.42-0.97 | hook, the frame pulls back to ×1.0 | "Votre" and "éclairci." enter around it (0.08 s apart, blur 9 → 0) | `kBezier(.5,0,.05,1)` 0.55 s | "Votre argent, éclairci." 168 px | — |
| 0.97-1.25 | hook → ×1.6, blur 20 | — | zoom through, `power3.in`; aurora ×1.14 | — | `whoosh` @ 1.02 |
| 1.10-1.75 | the field (760 wide) at ×1.08 low on the screen, from ×1.25 blurred | the question types itself | lands 0.93 s `expo.out`, blur 16 → 0 | placeholder, then "Combien puis-je…" | `type` @ 1.28 |
| 1.75-3.05 | ×1.28 on the field (540, 1565), box 973 px wide, text 72 px | typing ends (2.3), the question is read; a touch dot arrives on send (2.55) | push in 0.6 s `power2.inOut`, then drift 0.76 s | "épargner ce mois-ci ?" lit 2.1 s | — |
| 3.05-4.10 | ×1.1, header + conversation (540, 560) | tap; the bubble springs up out of the field; the header blurs in (3.45) | pull back 1.0 s `expo.out` from 3.11, blur 9 → 0 | the message is sent | `tap` @ 3.05, `whoosh` @ 3.20 |
| 3.50-5.85 | ×1.1 → ×1.2 (540, 640), then slides down to ×1.2 (540, 760) | the answer panel arrives (3.5), its words rise one by one (`kMask`, 0.11 s apart) | push in 0.8 s from 3.9, slide 1.0 s `power2.inOut` from 4.75 | "Ce mois-ci, mettez de côté 320 €.", 72 px, lit until 5.9 (about 2.4 s, 7 words) | `type` @ 3.65 |
| 5.86-7.30 | ×1.12 → ×1.2 on the figure panel (540, 1235); question dimmed to 0.1, answer to 0.3 (5.9) | the figure rolls 180 → 320 €; the chart draws; the end dot and halo spring in (6.8); "+80 € vs novembre" blurs in at 6.15 | travel 0.6 s, push 0.5 s, drift 0.38 s | the number the film is about, 216 px | `pop` @ 6.35 |
| 7.31-8.62 | ×1.2 on the goal card (540, 1719 → screen y 1010); everything above at 0.1 | the card blurs in (7.41) and is read; the touch dot slides to "Programmer le virement" (7.85-8.6) | travel 1.1 s `power2.inOut`, then drift | "Objectif : 320 €", 72 px; sub-line lit 1.8 s, button 1.1 s before the tap | `whoosh` @ 7.31 |
| 8.62-8.80 | ×1.2 | tap: button presses, ring, green fill, label becomes "Programmé" | drift | the action is done | `tap` @ 8.62 |
| 8.80-9.22 | notification ×1.0 at the top (screen y 330), the app still lit | it lands, blur 10 → 0, 0.5 s `expo.out` | — | "Virement programmé" | `notify` @ 8.85 |
| 9.22-10.92 | notification ×1.33 → ×1.38 at the centre (710 px × 1.38 = 980), hero line 72 → 99 px; app at ×0.8 dimmed to 0.2, the goal card faded to 0 | it lifts 0.5 s `expo.out` (ends 9.72), then breathes 1.15 s `none` (same framing) | pull back 1.0 s `expo.out`, drift | the money is on its way | — |
| 10.87-11.32 | — | layers leave in blur, y 30, scale .94, 0.05 s apart; the aurora swells ×1.22 | — | — | — |
| 11.22-13.82 | end card as a poster, stacked: tile 200 px, "Lumen" 280 px (cap height ~200), tagline 68 px, button label 52 px; block 494-1396 px at the end, word 60 px from the edges | the lockup comes forward out of blur 18; tagline and button blur in | the whole block breathes ×1.0 → 1.1 to the last frame | "Votre argent, éclairci." / "Essayer Lumen" | `pop` @ 11.32 |

Banned: dry cuts, bounce, flash frames, spheres or props, a panel under a filtered ancestor (`#cam` clears its blur to `filter: none`
after each tween, or the glass shows no aurora behind it), a panel cut by the frame edge while it is the subject, `background-clip: text`
on a parent whose children animate. CSS gotcha: `#cam > .k-card` sets width and left on every card, so a card with its own size
needs `#cam > #id`.
