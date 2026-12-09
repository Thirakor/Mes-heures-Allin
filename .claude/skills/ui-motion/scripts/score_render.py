"""Score a rendered copy against its reference, frame by frame, the way the eye sees the render.

Our frame n is compared with the reference's frame shown at the same time, every STEP frames: the
shift comes from the two files' start_time (a downloaded reference often starts at ~0.02 s, so its
frame n-1 pairs with our frame n; a HyperFrames render starts at 0, so frame n pairs with frame n).
Same edges metric as frame_match.py: 960x540 luma, minus a 12 px blur, abs x2, 2 px blur, correlation. >= 0.93 is the same frame to the eye.

    python3 scripts/score_render.py ours.mp4 ref.mp4 [STEP=15] [OUT=scores.txt] [--fps 60]
        [--acts "hook:0,problem:13.817,reveal:20.067"]

Prints the mean, the share >= 0.93 and the worst frame per act (or per 10 s window without --acts),
then for the whole film. OUT lists "time edges" per scored frame: sort it to find what to fix.
Near-blank frames score on mean luma error (see frame_match.py).
"""
import argparse
import subprocess

import numpy as np
from PIL import Image

from frame_match import edges_gray

ap = argparse.ArgumentParser()
ap.add_argument("ours"); ap.add_argument("ref")
ap.add_argument("step", nargs="?", type=int, default=15)
ap.add_argument("out", nargs="?", default="scores.txt")
ap.add_argument("--fps", type=float, default=60)
ap.add_argument("--acts", default="")
a = ap.parse_args()
W, H = 960, 540


def start_time(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "stream=start_time", "-of", "csv=p=0", path], capture_output=True, text=True).stdout
    try:
        return float(out.strip().splitlines()[0])
    except (ValueError, IndexError):
        return 0.0


def fps_of(path):
    out = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                          "stream=r_frame_rate", "-of", "csv=p=0", path], capture_output=True, text=True).stdout
    try:
        num, den = out.strip().splitlines()[0].split("/")
        return float(num) / float(den)
    except (ValueError, IndexError, ZeroDivisionError):
        return a.fps


def frames(path, first):
    # A reference at another rate (a brand spot at 23.976 against a 60 fps render) is mapped to --fps by
    # frame k -> source frame floor(k/fps * src_fps): the picture a player shows at k/fps. ffmpeg's fps
    # filter picks the nearest source frame instead (half a source frame early), which marked correct
    # renders as wrong on every frame change and pushed acts to switch early to please the score.
    vf = f"scale={W}:{H}:flags=lanczos,format=gray"
    src = fps_of(path)
    resample = abs(src - a.fps) > 0.01
    cmd = ["ffmpeg", "-v", "error", "-i", path, "-vf", vf,
           "-fps_mode", "passthrough", "-f", "rawvideo", "-"]
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE)
    try:
        if resample:
            native = []
            while True:
                b = p.stdout.read(W * H)
                if len(b) < W * H:
                    break
                native.append(np.frombuffer(b, np.uint8).reshape(H, W))
            k = 0
            while True:
                i = int(k / a.fps * src + 1e-6)
                if i >= len(native):
                    break
                if k >= first and not (k - first) % a.step:
                    yield native[i]
                k += 1
            return
        n = 0
        while True:
            b = p.stdout.read(W * H)
            if len(b) < W * H:
                break
            k, n = n, n + 1
            if k < first or (k - first) % a.step:
                continue
            yield np.frombuffer(b, np.uint8).reshape(H, W)
    finally:  # the shorter video ends the pairing: stop the other decoder quietly
        p.kill()
        p.wait()


shift = round((start_time(a.ref) - start_time(a.ours)) * a.fps)   # frames the reference starts after ours
if not 0 <= shift <= a.step:
    raise SystemExit(f"start_time gap of {shift} frames: trim one file so the reference starts 0 to {a.step} frames after ours")
res = []
# our frames STEP, 2*STEP... pair with the reference's STEP-shift, 2*STEP-shift...
for i, (x0, y0) in enumerate(zip(frames(a.ours, a.step), frames(a.ref, a.step - shift))):
    res.append(((i + 1) * a.step / a.fps, edges_gray(Image.fromarray(x0), Image.fromarray(y0))))
with open(a.out, "w") as f:
    for t, e in res:
        f.write(f"{t:.3f} {e:.4f}\n")

end = res[-1][0] + 1 if res else 0
if a.acts:
    marks = [(k, float(v)) for k, v in (p.split(":") for p in a.acts.split(","))]
else:
    marks = [(f"{s}s", float(s)) for s in range(0, int(end) + 1, 10)]
groups = [(k, s, marks[j + 1][1] if j + 1 < len(marks) else end) for j, (k, s) in enumerate(marks)]
for name, s, e in groups:
    v = [x for t, x in res if s <= t < e]
    if v:
        print(f"{name:8s} {s:7.3f}-{e:7.3f}  n={len(v):3d}  mean {np.mean(v):.3f}  "
              f">=.93 {sum(x >= .93 for x in v):3d}/{len(v)}  worst {min(v):.3f}")
v = [x for _, x in res]
if v:
    print(f"film     n={len(v)} mean {np.mean(v):.3f}  >=.93 {sum(x >= .93 for x in v)}/{len(v)}")
