# Recreating a real interface (iOS, Android, macOS, a known app)

A viewer knows their phone by heart. A Messages screen, an incoming call or a Control Center drawn from
memory reads as fake at first glance: wrong reactions, an opaque header where the system has glass, emoji
where the system has its own glyphs, no status bar. Never draw a system or app screen from memory.

## 1. Gather the official references first (before any code)

For each screen in the shot list, at least one **official** image of the current version:

- the maker's newsroom (Apple: `apple.com/newsroom`, the release article of the current OS), whose images
  are full-resolution device screens;
- the maker's user guide (Apple: `support.apple.com/guide/iphone/...`), whose step screenshots show each
  control and state (a long-press menu, a reaction bar, a Control Center layout);
- the maker's official videos (keynote segments, feature clips on its channel): take frames with
  `bash scripts/sheet.sh ref.mp4 ref.jpg 2 10` to see the motion and the in-between states.

Download into a temporary folder outside the project (`ref/`), never into the project. Third-party mock-ups, Dribbble shots and
other creators' films are not references for a system screen. Write in `SPEC.md`, per screen, the file you
copied it from.

## 2. Note what the reference shows, as numbers

Per screen: status bar content (time position, icons, what sits on the left of a lock screen), the island
or notch size, the header (opaque bar or floating glass buttons), the font (system font: on a Mac,
`/System/Library/Fonts/SFNS.ttf` and `SFNSRounded.ttf`, copied to `assets/fonts/`, local use only), text
sizes and radii in points (1 pt = screen width in px ÷ 393 on a 6.1" iPhone), the exact glyphs of system
controls, colours (flat or gradient), and what changes in each state.

## 3. Build, then compare side by side (required, every screen)

```bash
npx hyperframes snapshot --at <t1>,<t2> --no-end
ffmpeg -i frame.png -i ref.png -filter_complex "[0]crop=<phone box>,scale=-1:760[a];[1]scale=-1:760[b];[a][b]hstack" cmp.png
```

Look at `cmp.png` and list every difference: missing element, wrong glyph, wrong position, wrong state.
Fix, snapshot again, compare again. Show the person nothing until each screen survives this check. A
passing `check` says nothing about resemblance.

## Where the real things are

Never draw from memory what exists for real. The drawn phone itself (frame, status bar, island, glass, finger)
is `kit/phone.css` + `kit/phone.js`, explained in `references/phone.md`.

- **Apple, official:** UI kits for iOS 26 and 27 (Figma, Sketch) at https://developer.apple.com/design/resources/, device
  bezels (DMG, licence to accept by the person), the newsroom and the iPhone user guide for real screens.
- **Exporters in this kit (macOS, local films only):** `scripts/ios/sym.swift` renders real SF Symbols to PNG
  (use as a CSS mask), `scripts/ios/ico.swift` renders the real app icons. Build with `swiftc -O`.
- **Open source for measurements:** Konsta UI v5 (https://github.com/konstaui/konsta, MIT, iOS 26 sizes in
  `src/shared/classes/`), GlassKit (https://github.com/JUNGHERZ/GlassKit, MIT, glass in CSS), awesome-liquid-glass
  (https://github.com/carolhsiaoo/awesome-liquid-glass, CC0, a list of techniques). Repos without a licence are
  read, never copied.
- **Faces:** a contact without a photo is a grey monogram; when a face is wanted, a generated one (a person
  who does not exist), never a real person.

## iOS 26 notes (measured on Apple's newsroom, user guide and WWDC25 clips)

These hold for iOS 26 only: check again on the next version.

- **Every screen:** status bar with the time at left, signal, Wi-Fi and battery at right; Dynamic Island
  126 × 37 pt, 11 pt below the top. Lock screen: the carrier name sits at left instead of the time.
- **Icons and glyphs:** never draw them. Export the real app icons (`NSWorkspace.icon` on a Mac running the
  same OS generation) and the real SF Symbols (rendered to PNG and used as a CSS mask), for local films only.
- **Lock screen:** date semibold above a tall clock in solid frosted glass (semibold, normal width, no
  outline); notifications are glass cards; a contact without a photo shows Apple's grey monogram (initials),
  with the app icon as a small badge at bottom right; bold name, time at right ("now").
- **Dynamic Island and Live Activities:** on the lock screen a Live Activity is a card, the island does not
  expand. On the home screen or in an app: compact (logo at left, short value at right) → expanded on an
  update → compact. The compact content fades out first, the black shape grows alone, the expanded content
  fades in only once the shape is nearly open; closing runs in reverse. Use the real widget of the story
  (for a ride: brand logo, "Pickup in 3 min", plate and car, progress track), never an invented one.
- **Messages:** no opaque bar; a glass back button and a glass video button float over a white fade; a round
  photo (a generated face, never a real person, or a monogram) with the name in a glass pill just below
  it, never overlapping; outline video glyph. Bubbles 17 pt, radius about 18 pt, flat blue `#1f8fff` or
  grey `#e9e9eb`, a tail only on the last bubble of a group, "Read" under the last sent one. Composer: glass
  "+" circle, pill field "iMessage" with a mic that becomes the blue send arrow while typing.
- **Reactions (long press):** the thread frosts, the held bubble turns white and lifts; a wide white glass
  pill above it holds a pink heart, thumbs up, thumbs down, "HA HA" in blue rounded letters on two lines,
  a red "!!", a purple "?", then emoji; a small round button with a grey smiley sits below at right. The
  reaction lands as a small blue bubble at the bubble's top corner. An emoji sent alone shows large,
  without a bubble.
- **Incoming call:** for a contact without a poster, a plain dark grey gradient, no face; first name and
  last name centred near the top in SF regular (last name larger), then two small glass buttons ("Message",
  "More") above round red "Decline" and green "Accept" buttons with labels (unlocked phone; every label in
  the phone's language, checked on the official reference). In call: small name and timer at the top, two rows
  of three glass buttons, end in red.
- **Control Center:** "+" and power at the top; a status row with signal bars, carrier name and Wi-Fi at
  left, battery % and battery at right (Apple's guide images have no SIM: add the carrier); a 4-column grid (on a 776 px screen:
  cells 122 px, step 159 px): connectivity block, music block, two round buttons, Focus pill, tall
  brightness and volume sliders with a white fill, Focus as a pill (moon in a darker circle, short label,
  up-down chevron, all on one line), a row of four round buttons; page icons at right; the
  home screen blurred and dimmed behind.
- **Apple Music:** a glass mini-player above a glass tab bar (Home in red under a glass highlight) and a
  separate search circle. Now Playing fills the screen: artwork full width with 30 pt margins (smaller when
  paused), title and artist at left with star and "…" buttons at right, progress bar with times under it,
  plain transport glyphs (no circle), volume slider, a row of lyrics, AirPlay and queue icons.
  Opening: the sheet starts with the mini-player's exact shape and tint and darkens while it grows; the
  artwork flies from the mini-player. A dark shape that appears first and then grows reads as a bug.
- **Dynamic Island growing:** clip its content to the island's shape with the same spring as the island
  (an animated `clip-path: inset(... round r)` on a wrapper): content faded "in time" still shows outside
  the shape while the island moves.

Apple marks (Messages, Contact Poster, Control Center look) are for a local or explicitly approved film:
say so in the review.
