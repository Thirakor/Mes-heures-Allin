# Shot list: drawn phone (1920×1080, 6 s)

To render: copy `../../kit/` to `assets/kit/` next to `index.html`, then `npx hyperframes render --fps 60`.
Sound: `node ../../scripts/sound.mjs .` writes the effects from the `kCue` marks. No music ships.

Story: **taps the mini-player → the player opens → play → the music moves to the Dynamic Island.**
The set is drawn at 3200 × 1800 and shown at 0.6; phone at (1500, 50), caption on the left.
Readable labels: the caption. The screen is texture: short real text (album names) in iOS sizes.

| t (s) | Action | Motion | Feedback / payoff | Sound cue (kind @ t) |
|---|---|---|---|---|
| 0.00-0.90 | phone rises 60 px, caption arrives | spring 0.7 s; title masked word by word | — | — |
| 0.80-1.30 | finger travels to the mini-player | `power3.inOut` 0.5 s | — | — |
| 1.30 | tap the mini-player | `pTap` | ripple | `key` @ 1.30 |
| 1.34-2.00 | player opens from the mini-player's shape | `pSheetFrom`, spring 0.6 s | library fades, status bar turns white | `whoosh` @ 1.42 |
| 2.40 | tap play | `pTap` | play → pause (spring 0.3 s), progress starts, mini-player shows pause | `key` @ 2.40 |
| 3.00-3.50 | player closes down | `power3.in` 0.5 s | library back, status bar black | `whoosh` @ 3.00 |
| 3.45 | island takes the music | width 250 → 348 px, spring 0.45 s | artwork left, live bars right | — |
| 4.20-5.80 | island expands then folds back | `pIsland` open 4.2, close 5.3 | title, artist, progress; status bar hidden while open | `pop` @ 4.20 |
