#!/usr/bin/env bash
# Recreate a brand film in motion and show it beside the original (references/recreate.md).
#   bash recreate.sh fetch    <dir> <youtube-url|file.mp4>   ref.mp4 (original audio track) + measures
#   bash recreate.sh scaffold <dir> <act:start:dur> ...      HyperFrames project, one stub per act, ref sound
#   bash recreate.sh compare  <dir> [ours.mp4] [height=1080] [left-label] [right-label]
# compare: ours on the LEFT, the original on the RIGHT, the original's sound, labels under each half.
# END=<s> before compare cuts the result there (brand spots often end on seconds of black and silence).
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
HF=${HF:-hyperframes@0.8.212}
cmd=${1:-}; case "$cmd" in fetch|scaffold|compare) ;; *) sed -n '2,6p' "$0" | sed 's/^# \{0,1\}//'; exit 0;; esac
dir=${2:?project folder}; mkdir -p "$dir"; cd "$dir"

dur_of() { ffprobe -v error -show_entries format=duration -of csv=p=0 "$1"; }

if [ "$cmd" = fetch ]; then
  src=${3:?url or file}
  if [ -f "$src" ]; then [ "$src" -ef ref.mp4 ] || cp "$src" ref.mp4
  else
    # Best <=1080p H.264 video + the ORIGINAL audio track: YouTube often adds an audio-description track
    # ("descriptive") as a sibling format id; "-1" suffixes / language "original" pick the real mix.
    fmt=$(yt-dlp -q --no-warnings -F "$src" 2>/dev/null | awk '/audio only/ && /m4a/ && /original/ && !/descriptive/ {print $1}' | tail -1)
    yt-dlp -q --no-warnings -f "bv*[height<=1080][ext=mp4]+${fmt:-ba[ext=m4a]}" --merge-output-format mp4 -o ref.mp4 "$src"
  fi
  ffprobe -v error -show_entries stream=codec_type,width,height,r_frame_rate,start_time:format=duration -of csv=p=0 ref.mp4
  mkdir -p measures
  python3 "$here/cuts.py" ref.mp4 --sheets measures/cuts/ > SHOTLIST.md 2>/dev/null || true
  bash "$here/sheet.sh" ref.mp4 measures/overview.jpg 2 10 192 >/dev/null
  d=$(dur_of ref.mp4); s=0
  while python3 -c "import sys; sys.exit(0 if $s < $d - 0.5 else 1)"; do
    bash "$here/sheet.sh" ref.mp4 "measures/t$s.jpg" 6 6 320 "$s" 5 >/dev/null; s=$((s + 5))
  done
  # Mean luma per frame: long runs at ~16 are black (end card tail, real blackouts). Text on black also
  # reads near-black, so this never replaces the sheets for finding beats.
  ffmpeg -v error -i ref.mp4 -vf "scale=192:108,signalstats,metadata=print:key=lavfi.signalstats.YAVG:file=measures/yavg.txt" -f null -
  echo "ref.mp4 + SHOTLIST.md + measures/ (overview.jpg 2 fps, t<N>.jpg 6 fps per 5 s, yavg.txt)"
fi

if [ "$cmd" = scaffold ]; then
  shift 2; [ $# -gt 0 ] || { echo "give acts as id:start:duration" >&2; exit 2; }
  [ -f ref.mp4 ] || { echo "run fetch first" >&2; exit 2; }
  total=$(dur_of ref.mp4)
  mkdir -p compositions assets/ref assets/audio renders
  [ -d assets/kit ] || cp -R "$here/../kit" assets/kit
  ffmpeg -v error -y -i ref.mp4 -vn -c:a copy assets/audio/ref.m4a
  printf '{\n  "id": "%s",\n  "name": "%s"\n}\n' "$(basename "$PWD")" "$(basename "$PWD")" > meta.json
  [ -f assets/film.css ] || printf '%s\n' '/* Shared look of the copy: font faces, stage. Measure the font on the frames. */' \
    ':root { --k-font: system-ui, sans-serif; --k-ink: #fff; }' \
    '.f-stage { position: absolute; inset: 0; background: #000; color: #fff; font-family: var(--k-font); overflow: hidden; }' > assets/film.css
  i=1; divs=""
  for a in "$@"; do IFS=: read -r id st du <<<"$a"
    [ -f "compositions/$id.html" ] || cat > "compositions/$id.html" <<E
<template>
  <style>
    #root { position: absolute; inset: 0; }
  </style>
  <div id="root" class="f-stage" data-composition-id="$id" data-width="1920" data-height="1080"></div>
  <script>
    window.__timelines = window.__timelines || {};
    const tl = gsap.timeline({ paused: true });
    tl.set({}, {}, $du);
    window.__timelines["$id"] = tl;
  </script>
</template>
E
    divs+="      <div id=\"$id\" class=\"clip\" data-composition-id=\"$id\" data-composition-src=\"compositions/$id.html\" data-start=\"$st\" data-duration=\"$du\" data-track-index=\"$i\" data-track-kind=\"graphics\" data-width=\"1920\" data-height=\"1080\"></div>"$'\n'
    i=$((i + 1))
  done
  cat > index.html <<E
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.14.2/dist/gsap.min.js"></script>
    <link rel="stylesheet" href="assets/kit/kit.css" />
    <link rel="stylesheet" href="assets/film.css" />
    <script src="assets/kit/icons.js"></script>
    <script src="assets/kit/motion.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { width: 1920px; height: 1080px; overflow: hidden; background: #000; }
    </style>
  </head>
  <body>
    <!-- Private study copy of ref.mp4, act by act, with its own soundtrack. Never published as our work. -->
    <div id="main" data-composition-id="main" data-start="0" data-duration="$total" data-fps="60" data-width="1920" data-height="1080">
${divs}      <audio id="soundtrack" class="clip" data-start="0" data-duration="$total" data-track-index="20" src="assets/audio/ref.m4a"></audio>
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
E
  npx --yes "$HF" check 2>&1 | tail -2
fi

if [ "$cmd" = compare ]; then
  ours=${3:-renders/copy.mp4}; h=${4:-1080}; ll=${5:-Ours}; rl=${6:-Original}
  if [ ! -f "$ours" ]; then npx --yes "$HF" render --fps 60 -o "$ours"; fi
  lab=$(mktemp -d)
  # Labels as images (ffmpeg builds without drawtext are common): one band per half, under the picture.
  python3 - "$lab" "$h" "$ll" "$rl" <<'E'
import sys
from PIL import Image, ImageDraw, ImageFont
out, h, ll, rl = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]
w = round(h * 16 / 9) // 2 * 2; band = max(40, h // 14)
font = None
for p in ("/System/Library/Fonts/SFNS.ttf", "/System/Library/Fonts/Helvetica.ttc", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):
    try: font = ImageFont.truetype(p, band * 9 // 20); break
    except OSError: pass
for name, text in (("l", ll), ("r", rl)):
    im = Image.new("RGB", (w, band), (16, 16, 16)); d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = d.textbbox((0, 0), text, font=font)
    d.text(((w - (x1 - x0)) / 2 - x0, (band - (y1 - y0)) / 2 - y0), text, fill=(235, 235, 235), font=font)
    im.save(f"{out}/{name}.png")
E
  out=renders/side-by-side.mp4
  ffmpeg -v error -y -i "$ours" -i ref.mp4 -loop 1 -framerate 60 -i "$lab/l.png" -loop 1 -framerate 60 -i "$lab/r.png" -filter_complex \
    "[0]fps=60,scale=-2:$h,setsar=1[a];[1]fps=60,scale=-2:$h,setsar=1[b];[a][2]vstack=shortest=1[l];[b][3]vstack=shortest=1[r];[l][r]hstack=inputs=2:shortest=1,pad=ceil(iw/2)*2:ceil(ih/2)*2[v]" \
    -map "[v]" -map 1:a:0 -r 60 -fps_mode cfr -c:a aac -b:a 192k -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -movflags +faststart \
    -t "${END:-$(dur_of ref.mp4)}" "$out"
  rm -rf "$lab"
  ffprobe -v error -show_entries stream=codec_type,width,height:format=duration -of csv=p=0 "$out" | tr '\n' ' '; echo "$out"
fi
