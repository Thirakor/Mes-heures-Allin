# Shot list: expense post (1080×1080, 10.8 s, a social post that must read on a phone ~360 px wide)

To render: copy `../../kit/` to `assets/kit/` next to `index.html`, then `npx hyperframes render --fps 60`.
Sound: `node ../../scripts/sound.mjs . [--music your-bed.mp3]` writes the effects (and the bed) from the `kCue`
marks, then `python3 ../../scripts/master_audio.py renders/<film>.mp4`. No music ships with the example.

Story: **a receipt is scanned → the expense fills itself in → one tap submits it → it is paid → the money is back.**
Readable labels (≤ 3 per shot): the hook line, the amount, the button, the pill, the notification, the logo.
Legibility floor: 12 × 1080 / 360 = 36 px on screen. Every shot passes `node ../../scripts/framing.mjs .`
(words wholly in frame or wholly out, 43 px margin; direction: longest stretch without hero text 0.4 s, shot
scale ×4.3 between the median text of the widest and the tightest frames).

What this example shows, by technique (`references/directing.md`):

| Technique | Where |
|---|---|
| Title with a lead word: one word at ×1.9 in the centre, then the line builds around it | 0.0-1.8 s |
| Zoom through the title into the product (0.2 s ease-in + blur, hard swap on the fastest frame) | 1.8-2.0 s |
| Land from a bigger, blurred frame (the cut's second half) | 2.0-2.4 s |
| Camera path: close → close → wide reveal → engaged zoom → crash zoom → pull back | 2.0-6.7 s |
| Reveal by zooming out: the close-up was one pane of a bigger screen | 3.5-4.2 s |
| Isolate: the rest of the screen dims while the camera is on one element | 4.2-5.2 s, 6.8-7.7 s |
| Crash zoom: 6 frames ease-in to 3 % past the target, blur 0 → 10 → 0, settle | 5.12-5.52 s |
| The payoff lifts out of the screen to centre stage (the app falls back to ×0.8) | 6.78-7.7 s |
| End card by stripping layers (3 frames apart) down to one element that becomes the logo | 7.7-8.5 s |
| The survivor becomes the mark; ink opens behind it; the word slides out of the mark | 7.95-8.95 s |

| t (s) | Framing: scale × focus (set px) | Action | Camera move | Feedback / payoff | Sound cue (kind @ t) |
|---|---|---|---|---|---|
| 0.00-1.00 | hook, "Expenses," alone at ×1.9 → ×2.0 | — | lead word drifts in, then goes to its place, `kBezier(.5,0,.05,1)` | — | — |
| 0.70-1.80 | hook, 112 px | the other words enter 4 frames apart (blur 4 → 0) | the line breathes to ×1.04 | "done in one tap." readable 1 s | — |
| 1.80-2.00 | hook → ×1.35, blur 14 | — | zoom through, `power3.in` | — | `whoosh` @ 1.82 |
| 2.00-2.60 | ×2.3 on the receipt (805, 313), from ×2.58 blurred | scan line sweeps the receipt | lands 0.4 s `expo.out` | scanned | — |
| 2.62-3.50 | ×2.0 on the fields (815, 548) | merchant types, amount rolls €12.00 → €48.20, "Meals" pops | pan 0.5 s `power2.inOut` | the expense fills itself in | `type` @ 2.78, `pop` @ 3.25 |
| 3.50-4.20 | ×1.0, whole window (540, 450) | the new row lands on top of the list at 3.78 (the others step down at 3.7) | zoom out 0.7 s `expo.out`, blur 6 → 0 | the receipt was one pane of the app | `whoosh` @ 3.5 |
| 4.20-5.10 | ×1.6 on Submit, list dimmed to 0.12 (dim starts 4.25, so "Pending" is read) | cursor arcs in, clicks at 4.95 | engaged zoom 0.65 s `expo.out` | button presses, fills green, "Submitted" | `click` @ 4.95 |
| 5.12-6.15 | ×2.3 on the first row, other rows at 0.35 | Pending → Paid | crash zoom (6 frames) then settles 0.3 s, drifts | the pill turns green and pops | `whoosh` @ 5.1, `pop` @ 5.35 |
| 6.15-6.78 | ×0.88, window + ground below (540, 470) | notification lands under the window at 6.35 | pull back 0.55 s | "€48.20 reimbursed", sub-line "Sent to your bank" (the merchant is already on the row) | `notify` @ 6.4 |
| 6.78-7.70 | app at ×0.8 dimmed to 0.22; notification ×1.25 → ×1.28 at the centre | — | notification lifts 0.7 s `expo.out` | the money is back, 90 px | — |
| 7.70-8.24 | ×1.5 on the green button | every layer but the button leaves, 3 frames apart ("Submitted" too, 7.72-7.78); the button folds into a square tile and presses once more | 0.5 s `power2.inOut` | one green tile alone on the ground | `whoosh` @ 7.72 |
| 8.24-10.8 | end card | the tile is swapped for the mark (same size, same place) and grows; the ink opens behind it; "fennel" slides out of the mark; the call to action rises | the lockup drifts to ×1.07, linear, to the last frame | logo + "Try it free", held 2.1 s | `pop` @ 8.24 |

Measured (60 fps): `check` ok, 0 errors 0 warnings (info only). Reading: "Submitted" leaves at 7.72-7.78 with the first
layers of the exit, so it never shows half-faded on the green; "Pending" and the notification's sub-line "Sent to your bank"
(4 words) stay past the check's floors (0.40 s and 1.28 s). `preflight` 0/0; `framing` ok, margin 43 px, shot scale ×3.66
(median text 47 → 172 px), longest stretch without hero text 0 s; `motion_report` (10.8 s): still 7.0 %, longest
still 0.2 s, no empty frame; `sound_report` (`sound.mjs`, then `master_audio.py --target -16`): 10 effects, all ok,
attacks +15 to +30 ms after their picture (measured, not heard), -16.3 LUFS, true peak -1.2 dBTP. "fennel" and the call to action are on screen 2.1-2.3 s to the last frame.
