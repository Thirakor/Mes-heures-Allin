# Shot list: launch film (1920×1080, 7.2 s, 60 fps, shown ~1280 px wide)

To render: copy `../../kit/` to `assets/kit/` next to `index.html`, then `npx hyperframes render --fps 60`.
Times are film times. `compositions/app.html` runs on its own clock that starts at 1.2 s (local = film − 1.2).

Story: **title "Reply faster" → opens Maya's ticket → types a reply → Send → the inbox shows it Resolved → "Ticket resolved".**
Readable labels (≤ 3 per shot): the title; the typed reply and Send; the Resolved row and the notification. Everything else is texture: names, ticket numbers and subjects as short real text in muted ink, icons in kit tiles.
Legibility floor: 12 × 1920 / 1280 = 18 px on screen; the smallest story text is 32 px × ×1.14 = 36 px.
Ground: pastel visible above the window while the app settles; later shots fill the frame with the UI (film, not card).

| t (s) | Framing: scale × focus (set) | Action | Camera move | Feedback / payoff | Sound cue (kind @ t) |
|---|---|---|---|---| --- |
| 0.00-1.20 | title, centred, ×1.00 → ×1.04 | title is readable from frame 0 | slow drift (x −30 px, scale +5 %), linear | — | — |
| 1.20-1.50 | title leaves up; app at ×1.35 on the ticket header (window top still in frame) | the window rises over the title, same direction | title y 0 → −760 `power2.in`; sheet y 1080 → 0 `power2.inOut`, 0.3 s overlap | first readable thing: "Maya Okafor" and her message | `whoosh` @ 1.35, gain 0.7 (window rising) |
| 1.20-2.20 | → ×1.14 on the reply row, window top kept in frame | the message is read, then the empty "Write a reply…" field | dezoom, 1.0 s `expo.out` | the message stays in frame until the scroll, the placeholder until typing starts: both clear the checker floors | — |
| 2.20-3.40 | ×1.14 → ×1.16 on the reply row, x −24 px | field focuses at 2.45 (0.15 s colour fade), reply typed from 2.55 | linear drift (`ease: "none"`), 1.2 s | characters at 36 ms, caret follows; the typed reply is read before the scroll | `type` 2.59-3.62 (from `kType`) |
| 3.40-3.95 | → ×1.19 on field and Send | cursor arcs in from off-frame to Send (starts 3.15) | push, 0.55 s `sine.inOut`, still moving | typing ends 3.67 | — |
| 3.90 | same | click Send | scroll starts 0.05 s later | ring, squash, press; green cross-fades in 0.18 s, label → "Sent" | `click` @ 3.90 |
| 3.95-4.90 | → ×1.25 on Maya's row (set from `kSet("#row")`), row at screen y 320 | cursor parks up-right, carried out of frame by the scroll | scroll to the list, 0.95 s `expo.out` | row turns Resolved (`.k-tag.ok`, colour fade 0.2 s) at 4.45, after "Open" has been read ~0.5 s | — (same cause as the click) |
| 4.85-7.20 | ×1.25 → ×1.27 on the row | — | slow drift, `sine.in` | glass notification "Ticket resolved" rises beside the list (outside the camera) at 4.85, floats once; the row and the notification stay readable for 2.3 s | `notify` @ 4.89, readable |

## Measured
- `hyperframes check --json`: 0 errors, 0 warnings (info only: canvas/panel overflow of the intended oversized window, `audio_none`).
- Reading: the film is 7.2 s (`data-duration` of `#main` 7.2, of the app clip 6.0, `S = 1.2` in `compositions/app.html` shifts every beat after the typing). Typing starts at local 1.35, after "My CSV export fails every time. Can you help?" and the "Write a reply…" placeholder are read, while a linear drift on the reply row keeps the camera moving; 36 ms per character, so the typed reply is read for 1.5 s or more; "Open" stays past its 0.4 s floor before it turns "Resolved"; the payoff holds 2.3 s.
- `preflight.py`: 0 errors, 0 warnings. `framing.mjs`: ok (1920×1080, margin 43 px, every 0.1 s; shot scale ×5.18, longest stretch without hero-size text 1.9 s).
- `motion_report.py` (60 fps, 7.2 s): still 6.5 %, longest still 0.27 s, empty frames none.
- `sound_report.py` (`sound.mjs`, then `master_audio.py --target -16`): 4 effects, all ok, attacks +15 to +29 ms after their picture (measured, not heard), -16.4 LUFS, true peak -1.2 dBTP.
