# Shot list: invoice card (1080×944, 5 s loop, shown ~380 px wide)

To render: copy `../../kit/` to `assets/kit/` next to `index.html`, then `npx hyperframes render --fps 60`.

Story: **opens the €1,240 invoice → pays it → payment received.**
Readable labels (≤ 3 per shot): amounts, the pay button, the notification. Everything else is texture: client names and invoice numbers as short real text in muted ink, icons in kit tiles.
Legibility floor: 12 × 1080 / 380 = 34 px → amounts 44 px, button 40 px, notification 40 / 34 px.
Ground: visible on the left edge and above the window in every shot (window top ≥ 57 px on screen at the tightest push).

| t (s) | Framing: scale × focus (set px) | Action | Camera move | Feedback / payoff | Sound cue (kind @ t) |
|---|---|---|---|---| --- |
| 0.00-0.75 | ×1.12 on the list (560, 430) → ×1.16 (560, 440) | cursor arcs in from off-frame to the €1,240 row | drift toward the row, `sine.inOut` | — | — |
| 0.68 | same | click the row | still drifting | ring, row presses, border turns accent, its status pill lights up (0.45 → 1, it rests dimmed as context); pay button rises 0.03 s later (0.71, 0.4 s) | `click` @ 0.68 |
| 0.75-1.20 | → ×1.24 on row + button (500, 560), placed low so the ground shows above | cursor heads for the button | push, 0.45 s `power2.inOut` | button lands | — |
| 1.20-2.10 | ×1.25 (488, 566), held | click "Pay €1,240" at 1.70 | held, drifting | green cross-fades in 0.18 s, label (leaves at 1.82) → "Paid", row status turns green | `click` @ 1.70 |
| 2.10-2.60 | → ×1.10 (520, 480) | cursor moves clear | pull back, `power2.inOut` | glass notification rises beside the button (24 px clear of it: the button is 340 px wide for that), over the empty bottom right of the window | `notify` @ 2.14, readable |
| 2.60-4.15 | ×1.08 (530, 490) | — | slow drift | notification floats ±4 px | — |
| 4.15-5.00 | → opening frame | cursor leaves | return to ×1.12, `sine.inOut` | notification exits 0.25 s; button, row and status reset inside the move; the status pill returns to its dimmed 0.45 rest (the loop seam: the checker reads the last visible line as a closing line needing 2 s, a loop has none) | — |

## Measured
- `hyperframes check --json`: 0 errors, 0 warnings (info: `panel_out_of_canvas` on the window bar, `audio_none`).
- Reading: the button rises at 0.71 and its label leaves at 1.82, past the check's 1.05 s floor for 3 words. The "Due" pill rests at opacity 0.45 at the loop seam, like the other context text, and lights up on the row click: the loop has no closing line to hold.
- `preflight.py`: 0 errors, 0 warnings. `framing.mjs`: ok (1080×944, margin 38 px, every 0.1 s).
- `motion_report.py` (60 fps, 5.0 s): still 2.0 %, longest still 0.03 s, empty frames none.
- `sound_report.py` (`sound.mjs`, then `master_audio.py --target -16`): 3 effects, all ok, attacks +15 ms after their picture (measured, not heard), -16.4 LUFS, true peak -1.5 dBTP.
