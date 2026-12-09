# The drawn phone (`kit/phone.css`, `kit/phone.js`)

A phone screen in a film is a set built in HTML, not a screenshot. These parts are the ones every iOS screen
needs; the screen's own content still comes from official references (`references/real-interfaces.md`).
Example: `examples/phone/`.

## Sizes (measured on Apple's images)

The screen is 776 × 1656 px, so 1 pt = 1.975 px. Draw it at that size and scale the set, never the reverse.

| Part | Class | Value |
|---|---|---|
| Phone body | `.ph` | 820 × 1700 px, radius 150, thin steel edge in `box-shadow` |
| Screen | `.ph .scr` | 776 × 1656 px at (22, 22), radius 128 |
| Home bar | `.ph .hi` | 220 × 8 px, 16 px from the bottom |
| Status bar | `.sb` (`.sb.dk` on dark) | 54 pt high; time 17 pt semibold, centred on x 151 |
| Carrier (lock screen only) | `.sb-op` | replaces the time at the left |
| Status icons | `P_SB_ICONS` | signal, Wi-Fi, battery as one SVG, `currentColor` |
| Island at rest | `.isl` or an SVG rect | 126 × 37 pt, 11 pt from the top |
| Glass button | `.gbt` | 44 pt round, white glass, glyph 22 pt |
| Glass surface | `.gl` | blur 16, saturate 1.9, light inner edges |
| Monogram | `.mono` | grey gradient, white initials: a contact without a photo |
| Finger, ripple | `.tch`, `.rip` | 68 px, outside the phone, in the set's pixels |

Font: the system stack (`-apple-system`) resolves to SF on a Mac render. No Apple font file ships with the kit;
bundling SF is not allowed by its licence.

## Helpers

- `pTap(tl, touch, rip, x, y, t, { move, gain })`: the finger travels for `move` s, presses at `t`, a ripple
  leaves and a `key` cue is set. `x, y` in the set's pixels: convert a screen point with the phone's position
  plus 22 px.
- `pIsland(tl, { island, clip, small, big, hide }, from, to, o, c)`: the Dynamic Island in the order iOS uses.
  Compact content leaves, the black shape grows alone (spring 0.55 s, bounce 0.2), expanded content arrives only
  when the shape is nearly open (+0.24 s); closing runs the other way. The island is an SVG `<rect>` and its
  content sits in a wrapper clipped to the same shape. It sets `from` at build time: if the island rests at
  another size before `o`, set that size again after the call. Not on the lock screen: iOS shows a card there.
- `pSheetFrom(tl, sheet, tint, rect, t)`: a full-screen sheet that opens from a small element (mini-player to
  player). It starts with the small element's exact shape and colour (`tint` layer), then grows (spring 0.6 s)
  and the tint fades. Fade what the sheet covers, and turn the status bar white over a dark sheet.

## Real glyphs and icons

Never redraw an SF Symbol or an app icon. On a Mac, `scripts/ios/sym.swift` exports symbols to PNG and
`scripts/ios/ico.swift` exports app icons. Use a symbol as a mask on `.sy`, the image written in the `style`
attribute: a `url()` held in a CSS variable shows in the preview but is dropped from the MP4. Exported Apple
images stay in the film's folder for a local film; they are not shipped with the kit and not published.

## Checks

- Snapshot each screen and compare it side by side with its official reference before showing it.
- `npx hyperframes check`: text hidden under a sheet means the covered content should fade out.
- Look at the island frame by frame at its opening: the content must never appear before the shape.
