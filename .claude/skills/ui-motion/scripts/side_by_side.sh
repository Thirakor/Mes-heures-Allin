#!/usr/bin/env bash
# Two videos side by side at the same height and frame rate, for before/after or test/reference.
#   bash side_by_side.sh left.mp4 right.mp4 out.mp4 [height=720] [fps=60] [audio=none|left|right]
# The output lasts as long as the shorter input. Labels: put them in the file names, not the pixels.
# audio=left keeps the left video's sound (a copy against its reference: hear the cuts land on the beat).
set -euo pipefail
case "${1:-}" in -h|--help|"") sed -n '2,5p' "$0" | sed 's/^# \{0,1\}//'; exit 0;; esac
a=${1:?left}; b=${2:?right}; out=${3:?out.mp4}; h=${4:-720}; fps=${5:-60}; snd=${6:-none}
case "$snd" in none) amap=(-an);; left) amap=(-map 0:a:0 -c:a aac -b:a 192k);; right) amap=(-map 1:a:0 -c:a aac -b:a 192k);; *) echo "audio must be none, left or right" >&2; exit 2;; esac
ffmpeg -v error -y -i "$a" -i "$b" -filter_complex \
  "[0]fps=$fps,scale=-2:$h,setsar=1[l];[1]fps=$fps,scale=-2:$h,setsar=1[r];[l][r]hstack=inputs=2:shortest=1,pad=ceil(iw/2)*2:ceil(ih/2)*2[v]" \
  -map "[v]" "${amap[@]}" -shortest -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -movflags +faststart "$out"
ffprobe -v error -show_entries stream=width,height:format=duration -of csv=p=0 "$out" | tr '\n' ' '; echo "$out"
