# Ambient and physical motion (`kit/ambient.js`)

What separates "correct" from "premium" in a motion.dev-grade film is not the main move: it is what keeps living around it (a slow field behind a still title), how depth is ordered (cards on a helix with inertia, not a row sliding in), and physics made legible (a ghost target the object overshoots and settles into). Take the cleanliness and the techniques, not the look: colours come from the kit (`kRgb("accent-2")`, `kColor`), type is Geist / Instrument Serif, radii are `--k-r-*`, never a hard-coded hue, never a mono-capitals label.

Load after GSAP: `<script src="assets/kit/ambient.js"></script>` (after `motion.js` if you want `kSpring` for the helix and the ghost). Independent of `kFollow`. Everything is a pure function of the timeline time: seeded `kRng`, no `Date`, no `Math.random`, no timer, no `requestAnimationFrame`. Proof: on a 9.2 s bench film (1920x1080, 60 fps), two renders of the film are frame-for-frame identical (552 frames, 0 differing frame hashes).

API: `kRng(seed)`, `kRgb(name|hex|[r,g,b])`, `kGlide(k)` (exponential-decay ease), `kField(tl, canvas, t0, dur, opts)`, `kHelix(tl, cards, opts)`, `kGhost(tl, obj, ghost, t0, opts)`.

## 1. Ambient field (orb or cloud of points)

**When.** A dark statement scene (M11) whose title would otherwise sit on a flat ground: the field is the only mover, the text stays perfectly still, so the eye reads the page as alive and the sentence as calm. Not behind product UI (it competes) and not on a light ground (points need `lighter` compositing on dark).

**Values.**

| Parameter | Value | Why |
|---|---|---|
| points `n` | 1500 (cloud) to 4000 (orb) | 4000 is dense enough for a 900 px orb; more is invisible after H.264 |
| drift | `.035` rad/s | motion.dev's own; 2 degrees a second reads as alive, never as a spin |
| entry | two channels `1-(1-p)^3` over `1.4 s`, second `.16 s` later | shell and fibres first, core and dust after; each point staggered by its seed (`spread .6`) plus a little extra yaw that settles |
| pulse | `.012` of the radius, 6 s period | felt, not seen |
| sweep | patch of light at `.105` rad/s, softstep 0.55-0.95 on the silhouette | the part that looks like a light source rather than a cloud |
| leave | `{ at, dur }` .6-.7 s fade, started 0.1-0.2 s before the next scene's first move | no empty ground between scenes |
| canvas | at least 1.2 x the orb's diameter, placed so dust does not touch the frame edge | `canvas_content_at_edge` |

**Minimal code.**

```html
<canvas id="orb" width="1400" height="1400" style="position:absolute;left:600px;top:-160px"></canvas>
<script>
  // after the timeline exists, before anything else is added; the title has NO tween
  kField(tl, document.getElementById("orb"), 0, 4.0, { n: 4000, seed: 7, size: 0.35, dot: 2.1, leave: { at: 3.15, dur: 0.7 } });
</script>
```

One linear proxy tween (`t0` to `t0 + dur`) is the clock; entry, drift, pulse and sweep are all computed from `proxy.t` inside `draw()`, so tween order never matters. `dur` must cover the whole time the field is visible (including `leave`). `color` and `light` default to the kit's `accent-2` and `night-em`; a brand.css changes them. A soft glow behind the canvas is a plain CSS `radial-gradient` div (cheaper and cleaner than blurring on canvas).

**Measured** (1920x1080, 60 fps, 4 s = 240 frames, `hyperframes render`, same machine): no field 6.5 s, `n = 1500` 7.0 s, `n = 4000` 7.0 s. The field costs about 0.5 s per 240 frames (about 2 ms a frame); canvas 2D with `fillRect` and `lighter` is not the bottleneck, screenshot capture is.

**Mistakes.**
- `Math.random()`, `Date.now()` or `performance.now()` for the points or the drift: two renders differ. Seed with `kRng`.
- A `requestAnimationFrame` or `setInterval` loop to animate the canvas: it never runs in the frame-by-frame renderer, the field is frozen. Only the timeline drives it.
- Moving the title with the field (parallax, fade-in): the whole effect is the contrast between a still sentence and a living layer.
- A `shadowBlur`, `filter: blur()` or `createRadialGradient` per point: cost grows with `n` and makes renders minutes long. Draw squares of 1.5-2.5 px, glow in CSS.
- Sorting points per frame: not needed with `lighter` (order-independent).
- Measuring it with `motion_report.py`: a drift of .035 rad/s is under its still threshold (the report counts the hero as still); judge it on frames and on the title's static hold, not on the percentage. A long field scene can push the film past the 10 % still target on its own: name that scene and its seconds when you deliver; the rest of the film still meets the target.

## 2. Helix / coverflow carousel

**When.** A set of 6-12 UI cards that must read as "a family" (modules, templates, integrations): the helix gives depth ordering and a reason for the camera to stay still. Not for content the viewer must read card by card (use a normal scroll or a camera move).

**Values.**

| Parameter | Value |
|---|---|
| `perspective` | 1200-1400 px on the stage (`.stage`), `preserve-3d` on the rig (`.rig`) |
| radius `R` | 1.4-1.7 x card width (780 for 480-px cards, 9 cards) |
| `pitch` | 0 = coverflow arc; 400-600 px = helix; `tiltX` 6-8 deg shows the ring |
| `lean` | .5 of the angle: side cards turn toward the centre |
| `push` | 120-160 px: the front card closer, larger |
| depth | `shade .62` black overlay by depth, opacity falls only on the far third (`minOpacity` 0 on a helix, .22 on a coverflow) |
| turn | `h.turn(t, steps, { dur: 1.8, mode: "glide" })`: exponential decay, no overshoot, 90 % done at 0.38 x `dur`; `mode: "spring"` (bounce .2) when the carousel should settle with a small overshoot |
| open | `h.open(t, { stagger: .05 })`, each card its own `kSpring(.7, .12)` |
| close | `h.close(t, { stagger: .04 })`: last card first, `power3.in` .55 s |

**Minimal code.**

```html
<div class="stage"><div class="rig"> <div class="card">...</div> x 9 </div></div>
<script>
  const h = kHelix(tl, [...document.querySelectorAll(".card")], { R: 780, pitch: 560, tiltX: 7, push: 150, lean: .55 });
  h.open(3.35, { stagger: .05 });
  h.turn(4.2, 2, { dur: 1.8, mode: "glide" });
  h.close(5.8, { stagger: .04 });
</script>
```

Cards are `position:absolute` with a fixed CSS size (read once); the helper centres them and writes `transform`, `opacity`, `z-index` and the shade. Every tween it adds carries the render callback: use only `h.open`, `h.turn`, `h.close`, `h.drift`, never tween `h.st` yourself.

**Mistakes.**
- `overflow: hidden` on `.stage` or `.rig`: it flattens `preserve-3d` and the cards paint in DOM order, not depth order. Clip on an ancestor above the stage.
- Linear rotation: the carousel looks mechanical. Use `kGlide` (default) or the spring.
- Fading opacity with depth on every card: cards look like glass. Darken (shade), fade only the far third.
- `filter: brightness()` per card (flattens each 3D layer and costs a render pass): the shade child is cheaper.
- Text on side and back cards falls under the checker's 28 px floor (`text_below_floor`) and flashes for less than its read time (`line_unread`): expected for texture cards; keep the story text on the front card and in the static caption.
- Adding `data-layout-allow-overlap` is required on cards (3D overlap is the point): `content_overlap`.

## 3. Visible physics beat

**When.** One beat of 1-2 s where the film must show that the interface is physical: an event dropped into a slot, a sheet snapping, a toggle landing. A ghost outline says where, the object arrives with a spring that goes past and comes back. Use it once or twice a film, on the thing the sentence is about; not on every element.

**Values.**

| Parameter | Value |
|---|---|
| ghost | outline in `night-em` (dashed 4 px, `--k-r-card`), fades in 0.28 s, held 0.2 s before the object moves |
| spring | `kSpring(.55-.6, .35)` (bounce .3-.4 overshoots by 6.8 % at visual .6; measured with the kit's kSpring); the settle time is `sp.duration` (1.19 s) |
| launch | squash `.04` on scaleX/scaleY over 0.7 x visual duration |
| object | fades in with the ghost (after it), so the viewer sees the target first |
| ghost out | fades 0.4 s starting at 0.8 x visual duration, as the object crosses it |
| distance | 300-450 px in the bench film |

**Minimal code.**

```html
<div class="ghost" id="ghost"></div>            <!-- sits at the target -->
<div class="evt" id="evt">Design review</div>   <!-- same layout position: rest = target -->
<script>
  const end = kGhost(tl, "#evt", "#ghost", 6.6, { dx: -430, dy: 190, bounce: .35, visual: .6 });  // returns the time it settles
</script>
```

**Mistakes.**
- Bounce above .4 or a visual duration above .7 s: it reads as jelly, not as an object with weight.
- `back.out` instead of a spring: it overshoots on a fixed curve with no relation to a duration; `kSpring` is the same physics as the product's.
- Without `motion.js` loaded `kGhost` falls back to `power3.out` (no overshoot): the beat is then pointless; load `kSpring`.
- Tweening `x`/`y` with the spring and `scale` with another eased tween on the same property: use the squash through `scaleX`/`scaleY`, not `scale`.
- Showing the numbers (`spring .55 s, bounce .35`) as a mono-capital label: set them in the body face, `font-variant-numeric: tabular-nums`.

## Order of a film

Field (hero, 0-3.4 s) leaves while the helix opens (stagger .05) with the hero text fading in 0.35 s; the helix turns once with inertia and closes (stagger .04 from the last) while the next scene's panel fades in; the physics beat lands in the last third and is held 0.5 s or more. In the bench film: field 0-3.9 s, helix 3.35-6.7 s, beat 6.2-9.2 s.
