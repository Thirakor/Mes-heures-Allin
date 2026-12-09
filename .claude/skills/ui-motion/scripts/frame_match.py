#!/usr/bin/env python3
"""Score a copy against its reference, frame by frame.

Usage:
  npx hyperframes snapshot . --at 9.5,33.7 --no-end --against ref.mp4 -o OUT
  python3 frame_match.py OUT [--min 0.93]

Reads every frame-NN-at-Ts.png / ref-NN-at-Ts.png pair that `snapshot --against`
wrote and prints two scores per pair, then the mean. Exit code 1 when any pair
is under --min, so a loop can stop on it.
Two numbers per pair:
- ssim: whole-frame SSIM. Lenient: a flat background shared by both frames keeps
  it above 0.9 even when the text and cards differ. Use it only to catch a
  wrong stage (dark vs light, empty vs full).
- edges: correlation of the two frames' detail layers (luma minus a 12 px blur,
  softened 2 px to forgive a 1-2 px offset). It only sees text, edges and cards,
  so it is the score that says "same frame". Calibrated on a 1920x1080
  launch film: the reference against itself one frame later scores 0.98-0.99;
  the same layout with other words and font scores 0.87; another layout 0.71.
  Read it as: >= 0.93 the eye sees the same frame; 0.80-0.93 same shot but the
  words, a size, a position or the timing is off; < 0.80 different content or
  a different moment. --min applies to edges.
  Near-blank frames (detail layer rms < 1.0 on both sides) have nothing to
  correlate, so they score on mean luma error instead: 1 - |a-b|/8; blank on one
  side only scores 0.
"""
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter


def ssim(a: Path, b: Path) -> float:
    out = subprocess.run(
        ["ffmpeg", "-v", "info", "-i", str(a), "-i", str(b), "-lavfi",
         "[0:v]scale=960:540,format=yuv420p[x];[1:v]scale=960:540,format=yuv420p[y];[x][y]ssim", "-f", "null", "-"],
        capture_output=True, text=True).stderr
    m = re.search(r"All:([0-9.]+)", out)
    if not m:
        raise SystemExit(f"ssim failed for {a.name}: {out[-400:]}")
    return float(m.group(1))


FLAT = 1.0  # rms of the detail layer: near-blank frames sit at 0.3-0.7, frames with any content at 1.5+


def edges_gray(ga: Image.Image, gb: Image.Image) -> float:
    """edges score of two 960x540 luma images."""
    def layer(g: Image.Image) -> np.ndarray:
        hp = np.asarray(g, np.float32) - np.asarray(g.filter(ImageFilter.GaussianBlur(12)), np.float32)
        hp = Image.fromarray(np.clip(np.abs(hp) * 2, 0, 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))
        x = np.asarray(hp, np.float32)
        return x - x.mean()
    x, y = layer(ga), layer(gb)
    fx, fy = x.std() < FLAT, y.std() < FLAT
    if fx or fy:  # no detail on one side: correlation is blind there (black vs white would score 1.0)
        if fx != fy:
            return 0.0
        d = float(np.abs(np.asarray(ga, np.float32) - np.asarray(gb, np.float32)).mean())
        return max(0.0, 1 - d / 8)  # mean luma error: 0.2 level -> 0.975, 2 levels -> 0.75, 8+ -> 0
    return float((x * y).sum() / np.sqrt((x * x).sum() * (y * y).sum()))


def edges(a: Path, b: Path) -> float:
    def gray(p: Path) -> Image.Image:
        return Image.open(p).convert("L").resize((960, 540), Image.LANCZOS)
    return edges_gray(gray(a), gray(b))


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    d = Path(sys.argv[1])
    floor = float(sys.argv[sys.argv.index("--min") + 1]) if "--min" in sys.argv else 0.93
    pairs = []
    for f in sorted(d.glob("frame-*-at-*s.png")):
        r = d / f.name.replace("frame-", "ref-", 1)
        if r.exists():
            t = float(re.search(r"-at-([0-9.]+)s\.png$", f.name).group(1))
            pairs.append((t, ssim(f, r), edges(f, r)))
    if not pairs:
        raise SystemExit(f"no frame/ref pairs in {d} (run snapshot with --against)")
    pairs.sort()
    for t, s, e in pairs:
        print(f"{t:8.3f} s  edges {e:.3f}  ssim {s:.3f}{'  <-- under ' + str(floor) if e < floor else ''}")
    mean = sum(e for *_, e in pairs) / len(pairs)
    print(f"edges mean {mean:.3f} over {len(pairs)} frames, worst {min(e for *_, e in pairs):.3f}")
    sys.exit(1 if any(e < floor for *_, e in pairs) else 0)


if __name__ == "__main__":
    main()
