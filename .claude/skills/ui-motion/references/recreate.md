# Recreate a brand film in motion, shown beside the original

Someone says "take this video (Apple, Google, a known brand) and redo it ourselves in motion, ours on
the left, theirs on the right, with the sound". The deliverable is one MP4: our rebuild left, the
original right, the original's soundtrack, a label under each half. This is a **study**: it carries
their name, words, logo and music, so it stays private (no public repo, no post as our own work). To
post it, it must say it is a recreation, and the music rights are the person's call. To make our own
film *in the style of* a reference instead, use `copying.md` §1-5.

## 1. Pick the film (when none is given)

- Official channel of the brand, 15-60 s, **pure interface / kinetic type / graphics**: no actors, no
  shot footage. Check before proposing: `yt-dlp --flat-playlist --print "%(duration)s | %(channel)s | %(title)s | %(id)s" "ytsearch6:<brand> <product> official"`,
  then a 360p download and a contact sheet of each candidate (`sheet.sh cand.mp4 cand.jpg <30/dur> 6 240`).
  Most famous-brand TV spots (Apple Pay, Apple Health, Spotify) are live action: rejected on sight.
- Propose 2-3 with what each shows and how feasible it is (count the distinct screens: ~20 different
  sites or photos is a week; one stage with type and a few UI parts is a day).

## 2. Fetch and measure

```bash
bash scripts/recreate.sh fetch copy-<name> "https://www.youtube.com/watch?v=<id>"
```

Takes the best ≤1080p video with the **original** audio track (YouTube often lists an
audio-description track beside it under a sibling format id; the script skips it), then writes
`SHOTLIST.md` (`cuts.py`), `measures/overview.jpg` (2 fps), `measures/t<N>.jpg` (6 fps, 5 s each) and
`measures/yavg.txt` (mean luma per frame). Note the source fps: brand spots are often 23.976.

Kinetic-type films on black have **no hard cuts**: `cuts.py` finds one shot, and luma cannot tell text
on black from black. Read every `t<N>.jpg` and write the beats by hand (time → what changes), then group
them into acts of 3-5 s, cut where the screen is simplest (one word on black), never mid-morph.

## 3. Scaffold

```bash
bash scripts/recreate.sh scaffold copy-<name> a1:0:3.30 a2:3.30:3.70 a3:7.00:3.75 ...
```

Copies the kit, extracts the original sound to `assets/audio/ref.m4a` (on the timeline as `#soundtrack`),
writes one stub per act and `index.html` with each act's fixed start and duration, and runs `check`.
Then set the font in `assets/film.css`: measure it on the frames (Apple = SF Pro: on macOS
`/System/Library/Fonts/SFNS.ttf` is the variable SF Pro, weights 1-1000; copy it into `assets/fonts/`
and keep it out of Git). The Apple logo glyph U+F8FF does not render from that file: crop or SVG.

Add to `.gitignore`: the folder's `ref.mp4`, `assets/ref/`, `assets/audio/`, `assets/fonts/`.

## 4. Write the brief, then rebuild act by act

Write `STUDY.md` in the folder (template below), then one agent per act, all in one message, each owning
only `compositions/<act>.html` and `assets/ref/<act>-*`. Each runs the scoring loop of `copying.md` §6
(`snapshot --against ref.mp4` + `frame_match.py`, edges ≥ 0.93) until it matches or 8 rounds.

Brief template (fill the brackets):

```markdown
# Study copy: rebuild ref.mp4 frame for frame ([brand], "[title]")
Private study. Goal: our render (left) beside ref.mp4 (right), with the reference soundtrack, reads as
the same film: same words, look, sizes, positions, timings, eases, colours and font.

## Sources
- ref.mp4: [w]x[h], [fps] fps, [dur] s, original soundtrack. Content [a]-[b] s.
- measures/t<N>.jpg: 6 fps sheets (cell k = N + k/6 s). Finer: sheet.sh ref.mp4 out.jpg 24 8 480 <start> <len>.

## Acts (fixed in index.html)
| Act | Start | Dur | What the reference shows (beats with times) |

Seams: each act owns its window; an idea straddling a seam belongs to the act holding most of it.
The source frames at each seam are listed here with their owner; the act that owns them runs past its
window and sits above the next act in z-order (set in index.html by the coordinator).

## Images
Crops from ref frames, one element each, flat and sharp; motion, blur, glow rebuilt live. Footage
inside a UI and real hands may be short cropped <video> clips (one element, muted). Text is always live.
Refused: a full-frame or half-frame clip, a crop per frame of a whole region (a flipbook): that is
their film pasted on our side, and the side-by-side then compares the original with itself.

## Look
Font [name, file, weights]; stage [colour]; sample colours from frames, measure sizes in px.

## Rules
Only your act file and your crops. HyperFrames contract: <template>, #root, one paused timeline in
window.__timelines[<act>], ids prefixed <act>-, local time 0 = act start, seeded randomness only,
no timers or CSS animations, framework-owned muted video clips.

## Loop
snapshot . --at <times> --no-end --against ref.mp4 -o <scratch>/<act>/rN ; frame_match.py <dir>
Times every ~0.25 s plus inside each transition, at the middle of a source frame ((n+0.5)/fps).
Fix content, then layout, size, timing, ease. Stop at edges ≥ 0.93 everywhere or 8 rounds.

## Report
Table (time, edges, what still differs); crops (file, time, box); 5-10 lines of what made shots match.
```

## 5. Assemble, render, compare

```bash
npx hyperframes check && npx hyperframes render --fps 60 -o renders/copy.mp4
python3 scripts/score_render.py renders/copy.mp4 ref.mp4 15 scores.txt --acts "a1:0,a2:3.30,..."
bash scripts/recreate.sh compare copy-<name>          # renders/side-by-side.mp4
```

`compare` puts ours left and the original right at 1080 px high each, a label band under each half
("Ours" / "Original", change with args 5-6; drawn with Pillow since many ffmpeg builds lack
`drawtext`), the original's audio, trimmed to the original's length. Watch it with sound before showing
it: every beat must land on the same note on both sides. Then look at `score_render`'s worst frame per
act, fix, render, compare again.

Seams and timing are judged on the full MP4, never on snapshots alone: send each act agent back with
its window of `score_render` (step 1) and `frame_offset`. An act maps time to source frame with
`n = floor((T0 + t) / FR)`, the frame a player shows; no fractional bias tuned to please a scorer.
A run of low scores right after a cut usually means the reference's next shot starts a frame or two
before the act boundary: move the boundary in index.html.

Before showing: list the crops (`ffprobe` width/height of every `assets/ref/*.mp4`, count of PNGs per
act). A clip of 1920 px wide, or tens of near-identical region crops, is a paste: send it back.

## 6. What a first recreate taught (a 35 s brand spot, seven acts in parallel)

- **Step on the source frames.** Brand spots run at 23.976 fps and their type often steps at 12 fps
  (frames doubled). Frame n shows from `n × 1001/24000` s. The acts that matched best (0.97-0.99 mean)
  drive everything from one paused proxy tween whose setter calls `render(n)` with
  `n = floor(t × 23.976)`, and read per-frame tables measured on the reference (ink boxes by
  run-length segmentation, icon boxes by multi-scale template matching). No eases to tune.
- **Score against the right frame.** `snapshot --against` can lag the reference by 1-2 frames; take
  snapshots at the middle of a source frame `(n + 0.5)/fps` and re-extract the reference frame with
  `ffmpeg -ss t` before scoring. `16 × 23.976` is not an integer: compute times from frame numbers,
  never from "second + k/24".
- **Video inside a scene:** a framework-owned clip on a fast scale needs its `data-start` one source
  frame early (0.595 instead of 0.61), or every frame of the move is one late (edges 0.31 → 1.00).
- **Apple type:** SF Pro is variable (`wght` 1-1000, `wdth`); a word that morphs is a width and weight
  animation, fitted per frame by bisection on the ink area with Pillow's `set_variation_by_axes`.
  Lines on black are ~160 px, weight 480-600, tracking near 0; a word block is often not centred.
- **What stays hard:** 3D renders (flowers, water, crumpled paper, extruded brush strokes), a wall of
  tiles each with its own parallax, live video inside tiles. Rebuild the shape and timing, accept
  0.75-0.9 there, and say so; never paste the frames to reach the number.
- **Seams:** agents leave the seam frames black when the other side owns them. Assign every seam
  frame to one act in the brief from the start.
- **Lag only the full render shows.** An act scored 0.97 in its snapshots and 0.29-0.44 in the
  rendered film: the whole act was exactly one source frame (42 ms) late, which reads as "the list is
  one row behind". After each full render run
  `python3 scripts/frame_offset.py renders/copy.mp4 ref.mp4 <a-b> ...` over every act; a run of -1
  is fixed by starting that act one source frame earlier in `index.html` (`data-start` minus
  1001/24000, duration plus the same), under the previous act in z-order.
- **Read the material before naming it.** A title's background was briefed as stone → water → dust
  from the 6 fps sheets; frame by frame it is daisies → water → cracked clay over a dust haze. Name each
  material from single source frames before an agent rebuilds it.

## 7. Restyle: the same film for another brand

"Same video, our version": keep `index.html` (act starts, durations, overlaps, z-order) and copy each
act from the study copy, keeping every per-frame table, ease and camera move; swap only words,
pictures, logo, colours and font. Brief: the brand's true claims only (no price or feature that does
not exist), a line-by-line script mapped onto the original's beats, each new line's block width within
±10% of the line it replaces (longer translated lines get a smaller size), pictures from the brand's
own work, nothing from the original (no crop, no logo, no font, no footage; grep the acts for
`assets/ref/` and the brand name). The soundtrack stays the original's only for the private side-by-side; replace it before publishing.
Render with `recreate.sh compare <dir> renders/<name>.mp4 1080 "<Brand>" "Original"`.
