# Reproducing a reference film ("make it like this one")

When someone points at a film and says "the same", copy its **structure, timing and techniques** and put
their own product, words, brand and assets in it. Never copy the other company's name, logo, wordmark,
screenshots, testimonials, slogans or soundtrack: the result would pass itself off as theirs. Say so in one
line when you start.

## 1. Measure the reference (before any code)

```bash
python3 scripts/cuts.py ref.mp4 --sheets ref-cuts/ > SHOTLIST.md   # cut frames, shot lengths, events
python3 scripts/motion_report.py ref.mp4                           # how much it moves: the target to meet
bash scripts/sheet.sh ref.mp4 ref-overview.jpg 2 10                # one image every 0.5 s
```

`cuts.py` finds hard cuts and isolated flashes. Boundaries without a spike (a dissolve, a camera move into
the next idea, a morph) are not found: add them by eye from the overview and from 10 fps sheets of each
shot (`bash scripts/sheet.sh ref.mp4 s07.jpg 10 10 320 20.0 2.0`).

## 2. Fill the shot list, one row per shot

For every shot write, in numbers: start and end (s, and frame at the source fps), stage (dark/light,
colours sampled), what is on screen with boxes in pixels, the camera (scale and position at start and end,
ease), each text beat with its time and size, the cursor path and click frames, and **how it leaves**
(which carrier crosses into the next shot: `references/transitions.md`). Name each technique by its
M-number from that file, or describe a new one with its values.

Group shots into acts (hook, problem, reveal, how it works, payoff, call to action) and note the pace
(shots per 10 s) per act: copying the pace matters more than copying any single effect.

## 3. Map their content to ours

A two-column table, shot by shot: what they show → what we show. Keep the same kind of thing at the same
place and size (a dashboard → our dashboard; a typed question → our typed question with the keyword at
the same word position; a logo lockup → our lockup). Our words are as short as theirs (count the
characters: a beat that typed 23 characters in 0.65 s stays under ~25). No invented testimonials, numbers
or customers: use real ones or replace the shot with a real artefact (real results, real screens).

## 4. Build act by act

- One sub-composition per act, each timed to the reference to the frame (`data-start` = the act's cut time).
- Every seam between acts is written in the shot list with its anchor box, so the two sides agree.
- Typing with `kWrite`, camera with the M-recipes, colours with `kColor`, brand with `brand.py`.

## 5. Compare with the reference

```bash
python3 scripts/cuts.py ours.mp4 --compare ref.mp4     # every reference cut matched? gap in frames
python3 scripts/motion_report.py ours.mp4 --ref ref.mp4
bash scripts/side_by_side.sh ref.mp4 ours.mp4 compare.mp4
```

Done when every reference cut is matched within ±3 frames (or the shot list says why not), the still-frame
share is within 3 points of the reference, and the side-by-side, watched at full speed, shows the same
beats landing at the same moments.

`side_by_side.sh` takes a 6th argument, `left`, `right` or `none` (default), that keeps the sound of one
side: `bash scripts/side_by_side.sh ref.mp4 ours.mp4 compare.mp4 720 60 left`.

## 6. Frame-level copy (study only)

To learn exactly how a film is built, rebuild it frame for frame with its own words, brand and sound. This
is a private study: it never leaves the machine, never goes in a public repo, and the reference media
and crops stay out of Git. Then build the real film with section 3.

**Score every frame, not the impression.**

```bash
ffprobe -v error -select_streams v -show_entries stream=start_time -of csv=p=0 ref.mp4   # e.g. 0.021
npx hyperframes snapshot . --at 20.256,20.456 --no-end --against ref.mp4 -o r1
python3 scripts/frame_match.py r1          # edges per frame; exit 1 while any is under 0.93
```
`frame_match.py` and `score_render.py` need `numpy` and `Pillow` (`pip install numpy pillow`).

- Our rendered frame n is the snapshot at exactly n/60. With a reference start_time of 0.021, it lines
  up with the decoded reference frame n-1. Score the truth that way: snapshot at n/60 without
  `--against` and compare with reference frame n-1 extracted by index, or score the render itself with
  `python3 scripts/score_render.py ours.mp4 ref.mp4 15 scores.txt --acts "hook:0,reveal:13.817"`
  (every 15th frame, per act and overall; it reads both start_times and pairs each of our frames with
  the reference frame shown at the same time). `--against` at n/60 + 0.006 s is fine for a quick look but is 6 ms off the render: on fast
  tweens it rewards keys placed one frame late.
- `edges` >= 0.93 is the same frame to the eye; ssim is too lenient (0.95 on other content). A near-black
  or blank frame gives a meaningless edges value: check its ssim instead.
- Read the pair sheet of every low frame and fix in this order: content, layout, size, timing, ease.
  Change one parameter at a time on a shot that tweens transform, blur and rotation together.

**Measure, never estimate.** A first shot list from contact sheets was off everywhere: sizes 2-2.5x too
small, cut times one frame late, a zoom called a pan. What matched:

- Per-frame tables: measure the element box (x, y, w, h, blur) on each reference frame, then replay it
  with a proxy tween (`ease:"none"`, `onUpdate` reads a piecewise-linear table) or `tl.set` per frame.
- Boxes from connected components on a colour or white mask; a cursor or a glow pollutes the mask, so
  check every measure on a pair sheet before using it.
- Zoom and tilted screenshots: SIFT match against a flat crop (`estimateAffinePartial2D` for a zoom's
  fixed point, a homography every 3 frames for a tilt), applied as CSS `matrix3d`.
- Images (screens, ad creatives, logos) are crops of the sharpest flat frame; every text on a plain
  background stays live HTML so it can type and morph.
- One crop = one flat element. Never a full frame, and never a crop that bakes several moving elements,
  the background or a motion state (blur, tilt, glow) into one picture: it scores well on its frames
  and teaches nothing. Losing a few points by replacing such a crop with live parts is not a regression.

**Timing a per-frame table.** A value measured on reference frame m goes on our frame m+1: place its
`tl.set` at (m+1)/60 - 0.001, never after it. A key at (m+1)/60 + 0.001 (or + 0.006, the snapshot
habit) lands one frame late in the render; moving such keys back took end-card frames from 0.73 to
0.97 and a tilted screen from 0.61 to 0.97. A table read in `onUpdate` uses `u = t * 60 - first`, not
`(t - 0.006) * 60`. Never shift keys to please `--against` snapshots; check each timing change on the
true score (above), before and after.

**Seams between acts.** An act whose `data-start` falls a fraction of a millisecond after n/60 leaves
frame n to the previous act: put every act start at n/60 - 0.0005 (n = its first frame) and each
duration as the next start minus this one. Its first frame must already show the measured state: a
state set at a negative act time is lost, so clamp it with `Math.max(0, ...)`.

**No pixel patches.** A gain must come from a model: a pose, a timing, a shape, a gradient, a
template of real content (a card, a line of text). Pasting the reference's own difference map, or a
crop of a whole region, raises the score and teaches nothing: remove it and model what it covered.
The same goes for a cut-out taken from each reference frame and shown on that frame only (a hand
rotoscoped frame by frame): a template earns its place by being reused across frames through a pose.

**Techniques that matched, with their trap.**

| Need | What worked | Trap |
|---|---|---|
| Tilt or perspective per frame | homography per frame (SIFT + RANSAC on each frame; chain frame to frame when the motion is fast; refine with `findTransformECC`), applied as `transform: var(--m); transform-origin: 0 0` and `tl.set(el, {"--m": "matrix3d(...)"}, t)` | GSAP decomposes a raw `matrix3d` and drops the perspective terms (a tilted panel went 0.90 → 0.999 once moved to the variable); the ECC `inputMask` must be frame-sized or it fails silently |
| Typing | per-character time from the jumps of the ink's right edge per frame | a constant chars-per-second retime scores lower |
| Erase | each character scales to 0 as the erase front approaches (`clamp((centre - front) / 100, 0, 1)`) | hiding letters outright |
| Cursor | fit the arrow polygon (`approxPolyDP`, 4 vertices) per frame; click ring diameter and centre from a colour mask | hand-tuned tweens |
| Halo, glow | `radial-gradient` rebuilt from the measured reference-minus-background profile | a `box-shadow` guess |
| Veil, wash | per-row regression `ref = (1-a)·ours + a·C`, applied as a gradient overlay above the cards (`z-index`) | a veil under the cards scores 0.15 lower |
| Depth blur | blur sigma per keyframe by search; compare Canny edge counts to see which side is sharper | one fixed blur for a whole shot |
| Word roll | progress per frame from the leading edge of the incoming word (a sigmoid, not linear) | `ease` presets |
| Cut or fade | luma jump between consecutive reference frames (33 → 235 is a hard cut) | assuming a fade |
| Random-looking network | match positions by tracking (Hungarian linking of detected nodes), then a blurred layer from the residual blobs | seeded randomness |
| Word whose letters move apart (zoom through a word) | word matrix per frame, plus one screen-space affine per letter span on top (table `LC`, ECC masked per letter, template match for small glyphs): 0.56-0.72 → 0.94-0.99 | one matrix for the whole word; reading letter boxes with `getBoundingClientRect` at runtime returns 0,0 on the first seek into the range: store the origins as constants |
| Two cards that look like one layer | one layer per card, each with its own homography per frame, clipped to its card: 0.84 → 0.95 | one homography for both: the planes differ, no single fit holds |
| Blur on a stretched element | blur on a wrapper of its own, transform on the inner element (the reference blur was isotropic, sigma 32 → 0.8) | blur and `scaleY` on the same element: the blur scales with it (10 px instead of 30) |
| Streaks, rain, glints | per path, opacity × (reference response / ours) along the path, response = horizontal high-pass of G-R: 0.54 → 0.86 | adding tracks traced from the residual made it worse |
| LED or dot grid | per reference frame: peaks of `G-(R+B)/2` minus a 18 px blur, then a least-squares fit of each dot (x, y, amplitude, radius, profile `A·exp(-ln2·(r/ρ)^2.4)`); packed 6 bytes per dot in base64, replayed on one canvas, a radial-gradient sprite per dot, `lighter` blend. No tracking needed for a per-frame replay | dots detected under text are false: mask the text box |
| Dense depth-blurred particle cloud | matching pursuit (CLEAN) per frame on G minus an opening background, kernel bank ρ 4 to 15 px, ~1.5k blobs per frame, colour ratios R/G and B/G per frame: 0.26-0.56 → 0.94. The whole act went from 0.72 to 0.89 on average | a threshold tied to the frame's std kills blobs in dense frames; in a saturated core the real amplitudes exceed 255 and an additive fit has no holes |
| Flat crop of a panel shown tilted | unwarp each reference frame with the inverse homography (`warpPerspective`), check the offset by mean abs diff against the flat page, crop the sharpest frame: a blurred, pale panel became sharp | a wrong offset shifts the crop; crop only what is on screen |
| Homography where ECC fails (page half off-screen, ends of a move) | chain SIFT homographies frame to frame from a good frame, RANSAC 3 px on moving matches only, both directions | a per-frame table one row shorter than its loop throws and every frame of the act scores ~ -0.1 |
| ECC with a mask | `inputMask` in the reference (input) image space, not the template's | a template-space mask fails the `size == mask.size` assertion |
| Card whose scale changes (no tilt) | white-pixel count per row and column, edges at 0.4 × max, scale = width / native width | the box is truncated at the frame edge: override those frames |
| Chart labels and line appearing | label fade = dark-ink ratio per zone against the final frame (white cover at 1 - ratio); line front = max x of green pixels, a white cover slides with it: 0.71-0.79 → 0.95-0.997 | read the tables with `t * 60 - first` |
| Typed line with a colour band | per character, the frame it appears and the frame it turns black, from a green/black classification of each glyph box: 0.22 → 0.98 | `kWrite` puts each character in an inline-block and loses kerning: measure the real glyph positions and compensate with letter-spacing |
| Many candidates in one snapshot run | one candidate per millisecond inside the same frame interval (`tl.set` at distinct times), snapshot each, about 15 per frame | file names round to 1 ms; never two sweeps into the same output folder |
| Soft light rain matching the blur profile | ridges of G-R minus a 61 px median, chained frame to frame, a robust cubic per streak; drawn per pixel on a canvas with the measured profile `0.75·exp(-d²/2·2.6²) + 0.25·exp(-d²/2·6.5²)`, same code as the numpy model; background as a 64 px colour grid: 0.86-0.92 → 0.93-0.98 | DOM or SVG strokes give the wrong blur |
| Tilted edge, upright text | `matrix3d(1,0,0,0, 0,1,0,-k, 0,0,1,0, 0,0,0,1)`, `k = slope / (960 - x)`, origin on the vanishing axis; pre-compensate y with `-h/(1-k·h)` and `h/(1+k·h)` | a skew also slants the text |
| Cursor pose | IoU between the reference's black core (`g < 80`) and the cursor polygon eroded by half its outline, Nelder-Mead; once scale and rotation prove constant, refit x and y only: 0.84-0.92 → 0.975 | fitting 5 parameters at once stalls on rotation |
| Card entering from off-screen | template match at known scale on the visible overlap only (≥ 40 px), 4 px steps, one pose per frame: 0.01-0.12 → 0.99 | a pose found while the card is invisible is noise |
| Blur-out without dark edges | scale 1 → 1.07 during the blur, cut one frame before the next scene | blur alone leaves a semi-transparent rim |
| Node network (plexus) over other layers | residual fit: render everything except the network, `target = max(0, refG - oursG)` at half resolution, sparse non-negative least squares (`scipy lsq_linear`) on a 48×27 background grid + node Gaussians at 5 radii + uncapped segment Gaussians at 4 widths; per-frame base64 table, replayed on a `plus-lighter` canvas: 0.67 → 0.91 | one radius per node gives blobs; capped segments leave a "+" on each node; store negative coordinates with an offset |
| Word slightly off after a scale | `findTransformECC(ref, ours, MOTION_AFFINE)` gives W with ref(x) = ours(Wx); correct each letter matrix with W⁻¹∘M, 2-3 passes, then one masked ECC per letter; sweep the blur after the geometry: 0.76 → 0.84 | a letter clipped by the frame edge makes ECC oscillate |
| Glow too wide or colour too saturated | count the accent-coloured pixels ours vs ref and shrink the drop-shadow radii; give the moving words their own palette measured on the ref: 0.91 → 0.93-0.96 | do not edit a palette another word shares |
| Fast spin of a card or object | `findTransformECC` in `MOTION_HOMOGRAPHY` on the flat template, blur 2, eroded non-background mask, initialised from the existing row read one frame later; one homography row per frame: 0.57 → 0.98 | initialising from the same frame makes ECC diverge on the first two frames |
| Near-blank frame scoring ~0 | the metric reads the background's contour structure, so match the background exactly: mean of the ref in 6 px rings around a fitted centre, made monotone, smoothed (gaussian σ 1.5), exported as a `radial-gradient` with one stop every 6 px (pixel mean abs diff 1.16 → 0.41 on one frame, 2.59 → 0.43 on another). Rounding each ring to an integer level and emitting hard-stop plateaus at the radii where the level changes (1 px rings, no smoothing before rounding) brought a third to mean abs diff 0.2; fit the ref frame n-1 for our frame n; mask content pixels before fitting the centre. `frame_match.py` scores these frames (detail rms < 1.0 on both sides) on mean luma error, 1 - |a-b|/8, so a good fit reads 0.96-0.98 | before that fallback, two flat frames scored 1.00 even black against white: check any blank frame's mean luma by eye; fill empty rings (centre off-screen) before the monotone pass, or the whole gradient turns black; switch the layer off on the first frame with content, or it covers the next scene (here 0.91 → 0.46); do not crop the reference to fake it |
| Word whose letters pop one by one | per-letter scale table: each letter's row extent in a narrow column window (~0.6 of its half-width) divided by its settled extent; fit the pivot by regressing centre y against -(scale-1) (here 34-39 px below the glyph centre); pivot x offset p so dx = p(1-s): 0.898 → 0.953 | wide windows catch the neighbours and give false plateaus of 1.26-1.31 |
| Card entering blurred | per-frame `blur` in the replay table, pre-roll rows extrapolated by a quadratic fit for the frames before tracking locks: 0.913 → 0.967, 0 → 0.73-0.90 | ECC tracking clamps blur: a 0 in a tracked table may be a heavily blurred ref |
| Whole replay table one frame late from some point on | for each tile, compare the fit cost against ref N-2 and N-1 over a window; where N-2 wins, relabel the rows from there: 0.887 → 0.937, 0.713 → 0.881 | relabelling to the wrong side made a frame drop 0.869 → 0.802: score both directions |
| Tile fading out unevenly | per tile, regress (ref - bg) on (tile - bg) over its opaque pixels: the slope is that frame's opacity; set it per frame: 0.678 → 0.888 | an RGB tile without alpha breaks the fit: add alpha = 1 |
| Card turning edge-on (3D flip) | model the pose as `T·H_known·Tc·[[f·cosθ,0,0],[0,f,0],[sinθ,0,f]]·Ti` (f ≈ 900): grid search θ in 1° steps and tx by NCC on the reduced template, then refine by ECC homography; one row per frame: 0.82 → 0.95, 0.88 → 0.96 | past 90° θ jumps sign (-83° → +85°): the positive fit on the unmirrored template is right; four-corner interpolation cannot model the flip |
| Outlier rows in a tracked table | project the card corners for each row; a row whose corners stray more than 60 px + half the neighbours' spread is wrong: rebuild it with `getPerspectiveTransform` on the interpolated corners: 0.71 → 0.85 | a bad SIFT homography draws a giant polygon (corner beyond 4000 px) |
| Word moving across the frame | per-frame centre of its dark pixels in the ref, plus a fixed offset read once on our render: 0.78 → 0.99 | key tables not derived from the ref drift by ~0.4 frame |
| Word leaving by shrinking | measure its width and centre per ref frame (dark or coloured pixel box in a band of rows), drive scale and x from that table, plus an opacity fade: 0.753 → 0.854, 0.795 → 0.870 | a `clipPath` wipe looks close in a still but is another motion; mask the colour on a row band only, or a nearby badge of the same colour pollutes the box |
| Card already on screen before its keyed entry | extend its pose table backwards: `findTransformECC(MOTION_AFFINE)` from the template to decode m, blur 6/3/1.5, initialised from the next row, row written at (m+2)/60 | fails (NCC < 0.75) when the card is mostly off-screen or heavily blurred: extrapolate there instead |
| Card pose drifting (NCC 0.4-0.85) | re-pose every row by ECC homography, blur 8/4/2, eroded mask, each initialised from the previous frame's pose, not from the interpolated table: 0.916 → 0.985, 0.892 → 0.987 | initialising one frame early makes ECC diverge |
| Veil or shade fading in | sample the ref at a pixel only the overlay changes, write the per-frame alpha table, overlay colour = its end value: 0.846 → 0.953, 0.886 → 0.935 | a linear ramp had both the wrong start and the wrong end colour (0.8 × `#f2f2f2` = 199, ref reaches 231) |
| UI layer pose beyond scale and shift | coordinate descent on tx, ty, sx, sy, then shear h1 (±0.04 → ±0.01) and perspective h6/h7 (±2e-4 → ±5e-5): 0.756 → 0.931 | an optimum sitting on the search-range edge is compensating for another layer; a blur axis gaining 0.001 is noise |
| Tile turning nearly edge-on | free 8-parameter homography (SIFT, ECC) is ill-conditioned there: ECC cc 0.848 rendered at 0.012. Fit a physical model instead: rotation angle + shared perspective, on the tiles together | always render and score a fitted row before keeping it |
| Isolated frame near 0 between frames at 0.97 | scan every frame (not every 15th), flag drops > 0.3 against both neighbours; the cause is almost always a scene hide/show time equal to n/60 or a fraction of a ms past it: set it to n/60 - 0.001: 0.103 → 0.990, 0.375 → 1.000, 0 → 0.910 | a 15-frame sampling step misses them all; a flat-colour ref frame needs its own flat overlay on that one frame |
| Moving word drifting a few px | measure each word's extent per frame by colour mask (green: G > 170 and G - B > 70; white: min channel > 190), subtract ref - ours as a per-frame x-correction table on top of the existing tween: 0.898 → 0.968 | |
| Card too bright on its first frames | per frame, regress mean(ref - bg) / mean(ours - bg) over the card mask, apply it as `brightness()`: +0.012-0.016 | the score ignores global level: a dark overlay gains nothing; opacity 0 on a near-blank frame scores 0 (blank on one side only) |
| Camera residue on a held card | ECC affine on a static zone of the card (its header), composed with the last camera key: 0.877 → 0.979 | the returned warp maps ref → ours: invert it |
| Moving element slightly too big | ECC on its zone gives the scale per frame; correct x, y, width by it only where it exceeds ~1.2 %: 0.891 → 0.974 | correcting a 1.005 scale made it worse |
| Smeared element (multiple exposure) | render the background without the element, then fit 3 copies (x, y, width, opacity) by least squares, initialised from the known pose with several restarts: 0.879 → 0.959 | |
| Group snapping back to its start pose for one frame | hide it at or before the instant its reset fires: 0.752 → 0.933 | a hide set later than the reset, even by 0.017 s, lets the reset frame show |
| Letters entering one by one, free motion | fit x, scale and dy per letter and per frame by silhouette IoU against the ref (glyph mask G > 190 plus a 4×4 opening), after a global shift search: 0.878 → 0.900, 0.896 → 0.927 | a halo-inclusive mask (G > 140) loses letters; a parametric model (L, R, scale) scored worse than the free fit |
| LED particle cloud | blobs A·exp(-ln2·(r/ρ)^2.35) by matching pursuit, 8-byte records, canvas `lighter` with pre-built sprites, gain tuned per range: 0.877 → 0.929, 0.899 → 0.946 | a gain good on one range (×1.35) breaks another (≥ ×1.25 after the icon arrives) |
| Band stretching and shearing on its exit | ECC affine on its zone, composed with the camera, applied as `matrix()` on its container for those frames: 0.820 → 0.984 | reset skew, rotation and scale on the next frame, or GSAP keeps the decomposed matrix |
| Missing object entering in motion (a hand) | blob centroid of (ref - our render), blur 2, threshold 25, pose it per frame with fixed scale and rotation: 0.917 → 0.932, 0.972 → 0.988 | |
| Crossfade between two layers | sweep the outgoing layer's opacity 0 → 1 in 1/16 steps per frame in one snapshot call, keep the best, confirm with the real measure: 0.862 → 0.903, 0.803 → 0.889 | test blur and opacity together: a blur ramp on the fading layer was costing up to 0.09; check a layer is visible on that frame before sweeping its filter, or the sweep returns noise |
| Word fixed on screen while its lockup slides | measure the text's left edge per frame (first coloured run after the icon), key `x` per frame on the word = target edge - (icon edge + gap): 0.890 → 0.981, 0.899 → 0.969 | re-timing the reveal mask first changed almost nothing: check what moves before tuning how it is revealed |
| Cards entering in 1-2 frames | chain ECC backwards from a safe pose, try blur 1.5/3/5 per frame and keep the best NCC: 0.628 → 0.926 | a fixed blur fails on the first frame of the entry |
| Ghost card drawn by a bad pose | truncate the tail rows below NCC 0.2, card by card: 0.670 → 0.922 | truncating every card hurts frames where a card is present but posed badly (-0.07) |
| Strong glow around text (neon) | measure the ref's excess per channel against distance to the glyph edge, fit NNLS weights of Gaussian-blurred copies of the glyph mask (σ 4, 15, 45, 130, 300), one div per σ with `mix-blend-mode: plus-lighter` and colour = weight, spans synced from the text: profile within 1-6 levels, pixel error 7.99 → 6.01 | chained drop-shadows blur each other's output and never reach the profile; the edges score barely moves with glow level, judge it on pixel error; extra layers trip `content_overlap` without `data-layout-allow-overlap` |
| Icon emerging from a dot cloud | slow its opacity with a power curve (exponent 1.9 over 0.55 s) instead of a linear ramp: 0.907 → 0.941, 0.918 → 0.947 | one linear ramp cannot serve both the early and the late frames |
| Is the ref frame motion-blurred? | before building any blur, fit non-negative weights of our frames F(n-2..n+1) against the ref frame: weight ≥ 0.94 on F(n) means the ref is sharp and the error is spatial (shape, scale); a weight on F(n+1) means a one-frame timing shift | `hyperframes snapshot --at` rounds down to the 60 fps frame: sub-frame times give only F(n) and F(n-1), so sub-frame averaging cannot be done through snapshots; an overlay `<img>` inside a camera container inherits its transform: put it directly under `#root` |
| Find which layer draws a stray element | render the frame with each layer hidden in turn; if the mean never moves, the element is in another composition: check the next clip's `data-start` first | |
| Whole text block slightly off | before any per-letter fit, sweep one global number (baseline y ± 5 px) on a dozen frames: 0.918 → 0.934, 0.925 → 0.939 | per-letter fits cannot fix a global offset and diverge; when you shift the baseline, add the opposite offset to the table's dy values |
| Large text placed by its baseline | Inter at line-height 1 has its baseline at ≈ 0.866 em from the box top, not 0.8: use it for both transform-origin and translate: 0.915 → 0.956, 0.945 → 0.984 | at 136 px a wrong ratio is 9 px off |
| Card template cut off at an edge | from a frame where the card is whole, `warpAffine(..., WARP_INVERSE_MAP)` with its ECC pose onto an enlarged canvas (+150 px on the cut side), feather 10 rows into the old template, shift the y rows by -150·scale: 0.552 → 0.651, 0.728 → 0.825 | the crop must hold one element only and no frozen blur |
| Stacked cards leaving the stack | extend each card's ECC rows as long as NCC holds, clamp each card's z below the hero's (z_hero - 2): 0.806 → 0.983, 0.817 → 0.958 | a z one step too high covers the hero |
| ECC diverging on a blurred card | Nelder-Mead on NCC over x, y, scale and blur together | ECC affine went cc 0.447 then absurd values |
| White box on a white background | read the box x, y, w, h straight from the ref's white region (rows and columns whose 90th-percentile luma is ≥ 250), keep only plausible boxes (IoU with ours ≥ 0.25, height in range): 0.934 → 0.953, 0.945 → 0.958, none down | ECC and coordinate search have no edge to lock on |
| Exact colour of each letter | render each letter in its own flat colour (`rgb(255,20i,0) !important`) in a throwaway CSS block to get exact masks, erode 2 px, average the ref inside each mask; apply only once the letter is fully on: 0.965 → 0.976, 0.963 → 0.975 | applied during the fade-in it lowers the score (0.914 → 0.874) |
| Dot network (plexus) a bit thin | detect the ref's peaks (Gaussian 1.5 minus Gaussian 14, `maximum_filter` 21), match them to our nodes with the Hungarian algorithm; add the unmatched peaks as new nodes at 0.6 × peak height: 0.899 → 0.926 | moving matched nodes onto ref peaks lowers the score when they are already within 0.5 px |
| Which layer matters in a busy frame | override each layer's opacity to 0, 0.5 and 1 and score: an unchanged score means the layer is invisible there | |
| Page turning like a door | pin the left and right edge x to the edges measured in the ref, grid the perspective term and the vertical scale, solve the y offset from the top edge, then refine on NCC: 0.533 → 0.803 | free 8- or 5-parameter fits collapse (vertical scale near 0.1) |
| Soft halo on a near-empty frame | fit its radii and ring stops on the residual ref minus (ours without the halo): 0.793 → 0.898 | the rest of the error is the background gradient and the vignette |
| Pill or bar revealed left to right | wrap the content in an `overflow: hidden` box whose width per frame is the right edge of the ref's visible dark pixels in that row band: 0.852 → 0.972, 0.898 → 0.973 | showing the text before the ref does costs more than any position error |
| Inner elements of a box slightly off | cluster the ref's dark pixels inside the measured box into per-element ink boxes; with the element's calibrated ink box (x0, scale) set `x = left − x0·sx`: 0.882 → 0.986, 0.866 → 0.955 | |
| Ghost of the previous card lingering | keep the outgoing element a few frames after we hid it, with decaying alpha (×0.7 per frame) and growing scale (+0.02 per frame): 0.882 → 0.917, 0.917 → 0.935 | phase-correlate per tile first: aligned tiles with a remaining error point to a missing layer, not geometry |
| Card in the wrong place for a few frames | before fitting position, size or colour per frame, check whether a neighbouring element leaves too early: delaying one `tl.to` by 5 frames fixed y, bottom edge and colour at once: 0.844 → 0.947, 0.894 → 0.947 | a per-frame fit would have hidden the timing bug |
| Pose fitted on content but outline off | NCC on a blurred ref can reach 0.98 with the outline 55-88 px off: check the render against the fit first (browser vs cv2 warp within 1 px), then constrain on edges | |
| Text line sliding with an unusual curve | track one word in the ref (dark mask `clip((130 − gray)/80)`, `matchTemplate` TM_CCORR_NORMED, parabola sub-pixel peak) and key x per frame instead of an ease: 0.771 → 0.870 with the swarm cards | a named ease (`power3.out`) never reproduces a hand-made curve |
| Colour wash sweeping over a product | read the wash front f(t) and its rear r(t) from the frames where the underlying colour appears; map with t = (m+1)/60: 0.899 → 0.943 | |
| A batch of track refits made a window worse | from the backup taken before the batch, restore each track's rows inside the bad time window only, measure 3 frames per track, then restore together every track that wins alone: 0.869 → 0.895, 0.912 → 0.941 | restoring a whole track undoes its gains elsewhere; check the whole window at step 3, not only the 3 sorting frames |
| Typed title looks doubled | it is typing timing, not letter offsets: read in the ref, per glyph, the frame it appears (green run) and the frame it turns black, and key those times: 0.922 → 0.951 | letter offsets fitted on a timing error never converge |
| Isolated bad frames inside a good table | scan each table column for spikes (value vs mean of its neighbours) and cross-check with dips in the dense score list; replace the outlier row by its neighbours or a local 3-point sweep: 0.904 → 0.951, 0.919 → 0.969 | a global shift of the table makes the good frames worse; check first which row drives which frame (row n often drives frame n − 1) |
| Page swiping in perspective | SIFT keypoints template ↔ full-resolution ref, homography by RANSAC (5 px): it finds the real perspective terms that NCC fits miss: 0.568 → 0.774, 0.793 → 0.833 | SIFT fails on heavily blurred frames (2 inliers) |
| Pose of a frame too blurred to match | extrapolate the previous step on the matrix log-map: `D = H_n · H_(n-1)^-1`, pose `exp(k · log D) · H_n`, scan k against the score: 0.431 → 0.739 at k = 2.4 | the score peaks sharply (k = 3.6 gives 0.066) |
| Element slightly too small at the end of a move | ratio of the dark-pixel boxes ref / ours (sqrt of the area ratio) per frame, then a per-frame multiplier on the size, ramped rather than constant: 0.911 → 0.992, 0.955 → 0.991 | the ratio carries a threshold bias early on: a constant factor hurts the first frames |
| One letter too big when it pops in | per-frame scale from the bottom pivot, grid on the score: 0.927 → 0.948, 0.878 → 0.948 | dx/dy never helped there; on blurred letters fit blur and weight before any offset |
| Template cut smaller than the ref's card | map the ref's card outline back through the content homography to get the card rectangle in template coordinates, then add a bordered div behind the image in the same plane: 0.802 → 0.831, 0.804 → 0.844 | a better content pose can score lower while the card frame is missing: the metric rewards the frame area a wrong pose happened to cover |
| Background that slowly pushes in | per-frame scale (1.005-1.013 about the frame centre) plus a translation of at most ±4 px on that layer, fitted on the score: 0.823 → 0.899, 0.900 → 0.950 | NNLS over stacked scales does not spread: it is a zoom, not a zoom blur |
| Edge slanted in the ref, straight in ours | measure the edge per row of the white region, then `clip-path: polygon()` for those frames and `none` after: 0.836 → 0.856 | when two keys share the same instant, the later line in the file wins: find the winning line before calibrating |
| Rain with streaks that change every frame | none found: random streaks with the ref's density and length statistics lowered the score (0.92 → 0.84-0.90) | the metric rewards exact positions, so matching statistics costs edges |
| Locate the error before tuning anything | split the residual energy into an 8×6 grid of cells and read the diff map: at one frame 88 % of it sat in a small cursor, not in the slanted box everyone suspected; refitting the cursor's x, y and scale per frame: 0.915 → 0.983, 0.904 → 0.970 | tuning the shape you assume is wrong (trapezoid, corner radius) moves nothing |
| Cards posed in 3D still off on screen | `findTransformECC` (MOTION_AFFINE) ours → ref in screen space, mask = card quad eroded 15 px minus the cards in front, then compose `M_new = A · M_old` into that frame's `matrix3d` row; two passes are enough: 0.928 → 0.942, 0.922 → 0.935 | a card nearly edge-on gives a tiny quad: that is legitimate, not a bug |
| One giant card on a single frame | compare each pose row's quad area with its neighbours; one outlier row (area ×1330) drew a giant card: deleting it took 0.505 → 0.873 | log-map extrapolation to keep a leaving card longer made it worse on stacked cards |
| Crossfade weights between two layers | render state A alone, state B alone and both off (C), then per frame NNLS of ref − C on (A − C, B − C): the weights are the opacities. One layer had been set 3-4× too strong: 0.840 → 0.855 | confirm by measurement which table row drives which frame, and keep a weight only where its frame improves |
| Is a pose row still improvable? | coordinate descent on its 8 homography parameters, scored with the real metric: when every step is worse, one homography is exhausted | then change the model (two planes on a hinge, free corners); more runs of the same model waste time |
| Missing lines in a node network | line segment detector (`cv2` LSD) on the positive residual ref − ours, segments ≥ 30 px, drawn as an additive canvas (width 4, gain 3): 0.916 → 0.927, 0.926 → 0.936 | gain or width too high drops below baseline; a global shift or scale of the network is far worse, so registration was already right |
| Card text too contrasty | a plate-coloured `::after` wash on the card, opacity per frame: 0.787 → 0.813, 0.879 → 0.901 | above about 0.6 it hurts the next frames: set it per frame |
| Wrong colour on a card cut from the ref | the template was cut during a colour sweep, so the sweep is baked in: re-cut it from frames after the sweep (inverse of the slot's matrix, rotation and skew included) and switch templates with a `tl.set` opacity at the sweep's end: +0.014 to +0.028 over 40 frames | check the median colour inside the card, ref versus ours, before tuning any fill or alpha |
| Card whose perspective drifts frame after frame | per-frame correction homography by `cv2.findTransformECC(MOTION_HOMOGRAPHY)` on band-pass images (DoG 3/9 px at 960×540), applied as a leading `matrix3d` before the card's own transform and iterated by composition: 0.813 → 0.893, 0.901 → 0.958, 0.929 → 0.977 | ECC on raw images diverges: band-pass first; it beats four measured corners because it fits the whole edge set at once |
| Wall with missing edge cards | for each missing card, cut a flat crop of its visible part on the best frame, then multi-scale `matchTemplate` against the ref padded with margins (for cards half off-screen), and track `[t, x, y, scale]` frame to frame from an anchor frame: 0.862 → 0.938, 0.836 → 0.904 | a coarse whole-pixel track is worse than existing sub-pixel rows; a stale pose prediction on rows two frames apart breaks the odd frames |
| Near-blank frame scoring low for no visible reason | measure the oracle first: put the ref's row medians into ours in numpy and re-score. Here the cause was Chrome's gradient dither (rows alternating 34/35); a hard-stop `linear-gradient` of solid bands from the ref's row medians, shown only on those frames: 0.837 → 0.913, neighbours +0.02 | a per-frame effect gated by a frame range inside a timed callback stays in its last state: end the callback on a frame outside the range, or it leaks onto every later frame (0.958 → 0.896 four seconds later) |
| Blurred giant letter with the wrong edge profile | none found: the ref edge is a linear ramp (box blur), CSS `blur()` is Gaussian; scale, blur and shift reach only +0.007 | a stacked or directional kernel is the next thing to try |
| One isolated frame far below its neighbours | look for a gap between two segments of the same element: the first segment's hide `tl.set` at `t1 + 1/60` lands before the second's `t0`, so the element vanishes for exactly one frame; add an interpolated pose row at the gap: 0.483 → 0.951 | a step-15 scan never sees it: only a dense scan of every frame finds one-frame holes |
| Part of a card hidden in its template | rectify a frame where that part is visible through the same plane's pose, keep only the missing band, alpha 0 outside the card with a 5 px soft edge, and re-clip the card in front so the back's new pixels don't show through: 0.637 → 0.949 over four frames | replacing a template file changes every pose row built on the old one: re-measure the whole range it covers, not only the frames you fixed |
| Word zooming in, wrong on its first frame | measure the bounding box of its coloured pixels (`G-R>40` for green) on the ref and on ours: the height ratio gives the scale (313/288 = 1.087), then grid the first row's width and centre: 0.827 → 0.919 | blur does not fix a wrong framing: any blur added before the framing is right makes it worse |
| Card entering from the edge, ECC diverges | coarse NCC grid (scale × translation, 10 px) on the visible mask outside foreground cards, then ECC `MOTION_HOMOGRAPHY` twice from that start: cc 0.90-0.93, 0.724 → 0.808 | under cc 0.6 an extrapolated pose beats the ECC result |
| Card that deforms like a liquid | dense optical flow (DIS) ref → ours, smoothed, sampled on 96 px cells; each cell is a clipped clone of the card with its own `matrix(a,b,c,d,e,f)`; hide the original with opacity at the first warped frame: 0.64 → 0.945 | the card mask is open at the top: use the convex hull of its contours or the grid has holes; `visibility` on the original broke earlier frames |
| Camera keeps panning after the last key | per-frame `tl.set` on x/y, offset from `cv2.phaseCorrelate` on the band that holds the layout: 0.661 → 0.932, 0.392 → 0.847 | text bands give different shifts from the layout: measure the layout band |
| Big flat radial gradient | fit a radial model (centre, radii, per-channel band thresholds) and render it as an image shown on those frames only; no crop: 0.000 → 0.982 | CSS radial gradients dither; polynomial fits gain about 0.008 |
| Perspective slab drifting | ECC on the metric's own edge layers (high-pass abs), `H' = W⁻¹·H`, one pass: 0.675 → 0.966 | a second pass made it worse |
| Swarm cards drawn too late at the edges | track each card backwards from its first measured row: `matchTemplate` grid ±40/±20 px, ±5 % width, step 10, then local refinement at 4, 2, 1, 0.5 px; add rows while NCC ≥ 0.7, replace an existing row only when NCC beats it by > 0.01: 0.787 → 0.926, 0.842 → 0.973 | template NCC is not the score: a better-tracked card dropped 1886-1890 by 0.08; always re-measure the render |
| Cartoon hand changing pose | one or two clean hand sprites reused across frames: threshold a white mask, IoU grid over flip × rotation (10° steps) × scale, centroids aligned, then `findTransformECC(MOTION_AFFINE)` on σ2-blurred masks; one `matrix(a,b,c,d,e,f)` per frame: 0.728 → 0.945, 0.830 → 0.957, the same as rotoscoped cut-outs | ECC returns target → sprite: invert it before applying; a hand cut by the frame edge falls to IoU ~0.6 |
| Block in perspective with a stronger blur | ECC `MOTION_HOMOGRAPHY` on the metric's edge layers, `matrix3d` on a wrapper with `transform-origin: 0 0`, one `tl.set` per frame: 0.813 → 0.941, 0.823 → 0.969 | any multiplier (blur ×2) or per-frame transform must ramp back and end on a frame outside its range, or it leaks (0.981 → 0.958 two frames later) |
| Is the pose the limit? | coordinate descent on the score itself, jointly over a run of frames (dx, dy, scale; 6 px / 6 px / 0.015, halved each round, accepted when the mean gains > 5e-4): when it gains under +0.005 (here +0.0026), the pose is not the limit, the content is: build the missing element instead | each evaluation is a render: give it a few parameters and a short run, not the whole card set |
| Typed text whose word gaps differ | 1-D correlation of the ink profile per word window, offsets relative to the first word; a relative `left` on each word `<span>`: 0.919 → 0.982, 0.914 → 0.937 | the gaps can change mid-shot: fixed offsets valid after one frame made earlier frames worse |
| Act entry seam | measure the text's left edge per frame on both sides (the ref slid in from the right over 5 frames, ours was fixed), per-frame `x` with `tl.set`: 0.587 → 0.989, 0.776 → 0.990 | `A(n/60 - 0.001)` is negative on frame 0 of an act and hid the text: clamp it with `Math.max(0, …)` |
| Element gone one frame too late | per-frame pixel max abs diff: ~240 means something is drawn on one side only; move its `tl.set(opacity 0)` to (m+1)/60 - 0.003: 0.07 → 0.98 | a low edges score on a near-flat frame can hide it |
| Carousel card that will not lock | rebuild the card exactly as it is drawn (here a 336×378 tile: 300×300 image at 18,18 on white, grey chip at 90 %), then ECC homography coarse to fine (blur 8, 4, 2), tracked forward and back with the previous pose as init, keep only NCC ≥ 0.93: 0.87 → 0.97, 0.91 → 0.99 | the bare image as template gives NCC ≈ 0 even on the right pose |
| One-frame ghost in a table replay | add the rows for the ghost frames and replace a fitted opacity ramp by an explicit end row; per-frame y offsets read from the ref, not interpolated: 0.897 → 0.941 | offsets are not additive across overlapping tables |
| Letters popping in one after another | one scale table per letter: the letter's height in its own fixed column window on each ref frame, divided by its settled height; interpolated with `u = t * 60 - first`: 0.81-0.93 → 0.95-0.98 | connected components merge neighbouring letters: use fixed column windows |
| Pivot of a growing letter | regress the centre-y error against -(scale - 1): the pivot sat 38-41 px below the glyph centre; add the container scale as a third term when the line also scales | the glyph centre is the wrong pivot |
| Offset of a measured table | test -1, 0 and +1 frame on each table (0.848 / 0.926 / 0.795 here) | do not apply the m+1 rule blindly to tables driven inside `onUpdate` |
| Row dragged to a new place | the ref shows the old order, then the drag: template-match the flat row crops on each frame for page scroll, row scale and offset, and replay with one `tl.set` per frame; hide the row while it passes under a sticky header: 0.74-0.89 → 0.97-0.99 | showing the final order directly costs the whole drag |
| Scene cut | put every reset of the scene (scroll, origin, visibility) on the same cut frame `n/60 - 0.001`: 0.76 → 0.99 | one reset left at a rounded time shows a mixed frame |
| Typed line that slides as it grows | lay the whole line out at opacity 0, drive its x from the reference ink's left edge on each frame, reveal each character when the ref's right ink front covers 30 % of it, with the ref's pop: 0.85-0.92 → 0.86-0.97 | a writer that re-centres the line on every new character makes the left edge jump |
| Element still while the ref already moves | measure the ref box top on the frames before the table starts and extend the table backwards: 0.60-0.74 → 0.94-0.98 | — |
| Hard cut one frame late | a key written as a rounded time (100.367) sits after frame 6022 (100.36667): subtract 4 ms from every such key: 0.02-0.29 → 0.97-0.99 | the label looks right; compute `n/60` instead of rounding |
| Fade-out frame scoring very low | find the layer with the most edges still at full opacity in ours while the ref has faded it, and fade it with the rest: 0.29 → 0.91 | a directional blur filter made it worse |
| Window position | sweep the score around the measured pose, do not trust the detected edge alone: 0.905 → 0.984 | moving to the detected top edge lowered the score |
| Gradient across a word split into letters | per letter `background-size: n × 100 %` and `background-position: i / (n-1) × 100 %` | without it every letter shows the start of the gradient |
**Measured on a 1920x1080 SaaS launch film (60 fps):**

| Element | Values |
|---|---|
| Narration line | 75 px, weight 500, -0.03em; key word 136-160 px weight 700, -0.045em, gradient + halo blurs 16 / 50 / 110 px |
| Beat entry | letter-spacing collapses while the left edge slides, ~0.3 s; swaps are hard cuts |
| Logo lockup | icon slides 1.63 s ease-out, scale 1 → 1.39; wordmark revealed by a green front then the ink front 0.5 s behind |
| Dashboard rise | from y 1060 to 641 in 0.6 s ease-out, scale 0.90 → 1.01 |
| Carousel | `perspective` 1300 px on the cards' direct parent; left cards ~60°, right ~20-25°, near cards 1.2x |
| Wall dolly-in | per-card scale about the centre: outer cards scale less than the centre one (1.12-1.33x vs 1.40x) |
| Chart line | revealed by a white block sliding right (`power1.out`), or `steps(20)` |
| Cursor | ~100 px with a 5 px white stroke; click rings 160-235 px; hover in two steps (half, then full colour) |
| Iris | disc diameter per frame 150 → 2400 px over 0.18 s; the button glow is its own element behind the disc |
| Directional blur | SVG `feGaussianBlur stdDeviation="24 0"` on the moving group, 4-7 strengths swapped per frame |

**Random-looking textures are not a limit.** Particle swarms, LED grids and node networks score low when
they are generated (seeded randomness lowers the score), and high once every dot is measured on every
reference frame and replayed from a table (see the LED grid and particle cloud rows above). What stays
hard: a saturated core where particles merge, and text-heavy frames where the reference's compression
grain caps the score near 0.90.

**Gotchas met.** `rotateY` stays flat without `perspective` on the direct parent, and a `clamp(d*4)` sign
expression rounds to 0°. A 700 weight loads lazily, so measuring text on first use fails. A blur on an
element with `clip-path` is clipped: put the blur on the parent. A line that re-centres while it types
needs `display:none` on untyped letters. `check` can flag rotated cards as overlap: add
`data-layout-allow-overlap` on their container.
